import { expect, Page, test } from "@playwright/test";

/** The Python Beginner course. */
export const COURSE = "/courses/python-programming-basic";

export interface Credentials {
  email: string;
  password: string;
}

/**
 * Test-account credentials come from the environment only - never from the
 * repository, so no real account or password is ever committed.
 */
export function credentials(): Credentials | null {
  const email = process.env.EDUNEXA_E2E_EMAIL;
  const password = process.env.EDUNEXA_E2E_PASSWORD;
  return email && password ? { email, password } : null;
}

export async function signIn(page: Page): Promise<void> {
  const creds = credentials();
  test.skip(!creds, "Set EDUNEXA_E2E_EMAIL and EDUNEXA_E2E_PASSWORD to run the browser suite.");
  await page.goto("/login");
  await page.getByLabel("Email address").fill(creds!.email);
  await page.locator("#password").fill(creds!.password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/dashboard/);
  await ensureEnrolled(page);
}

/** A fresh test account is not enrolled yet; enroll it in the Python course. */
export async function ensureEnrolled(page: Page): Promise<void> {
  await page.goto(COURSE);
  const enroll = page.getByRole("button", { name: "Enroll in this course" });
  if (await enroll.isVisible().catch(() => false)) {
    await enroll.click();
    await page.waitForURL(/\/courses(\/|$)/);
  }
}

/** Opens a lesson and leaves the completion screen if the lesson is done. */
export async function openLesson(page: Page, slug: string): Promise<void> {
  await page.goto(`${COURSE}/${slug}`);
  const review = page.getByRole("button", { name: "Review lesson" });
  if (await review.isVisible().catch(() => false)) {
    await review.click();
  }
}

export async function continueButton(page: Page) {
  return page.getByRole("button", { name: "Continue", exact: true });
}

/** Solves a knowledge check by trying options until the explanation shows. */
export async function solveQuiz(page: Page): Promise<void> {
  const options = page.locator(".lv-quiz button.lv-option");
  const explanation = page.locator(".lv-quiz-explain");
  if (await explanation.isVisible().catch(() => false)) {
    return; // already answered correctly in an earlier visit
  }
  for (let index = 0; index < (await options.count()); index += 1) {
    if (!(await options.nth(index).isEnabled())) {
      continue;
    }
    await options.nth(index).click();
    if (await explanation.isVisible().catch(() => false)) {
      return;
    }
  }
  throw new Error("quiz: no option was accepted");
}

/** Moves to the first scene so a walk always starts from the beginning. */
export async function gotoFirstScene(page: Page): Promise<void> {
  const dot = page.getByRole("button", { name: "Scene 1", exact: true });
  if (await dot.isEnabled().catch(() => false)) {
    await dot.click();
  }
}

/** Presses every action button of an animated visual (once each). */
export async function playVisual(page: Page): Promise<void> {
  const actions = page.locator(".lv-visual-actions button");
  for (let index = 0; index < (await actions.count()); index += 1) {
    const button = actions.nth(index);
    if (await button.isEnabled()) {
      await button.click();
    }
  }
}

export interface LessonSolutions {
  /** Code that passes the guided exercise. */
  guided: string;
  /** Code that passes the debug exercise. */
  debug: string;
  /** Code that passes the independent exercise, when the lesson has one. */
  independent?: string;
}

/**
 * Walks the current lesson until the completion screen appears.
 * Code exercises are checked with a wrong answer first (guided/debug), then
 * with the known solution. Returns the practice kinds that were exercised.
 */
export async function walkLesson(page: Page, solutions: LessonSolutions): Promise<string[]> {
  const practiced: string[] = [];
  const complete = page.locator(".lv-complete");
  for (let step = 0; step < 25; step += 1) {
    if (await complete.isVisible().catch(() => false)) {
      return practiced;
    }
    if (await page.locator(".lv-quiz button.lv-option").count()) {
      const explanation = page.locator(".lv-quiz-explain");
      const cont = await continueButton(page);
      if (!(await explanation.isVisible().catch(() => false))) {
        await page.locator(".lv-quiz button.lv-option").first().click();
        if (!(await explanation.isVisible().catch(() => false))) {
          // A wrong answer must explain itself and must not unlock Continue.
          await expect(page.locator(".lv-quiz .lv-option-feedback")).toBeVisible();
          await expect(cont).toBeDisabled();
        }
      }
      await solveQuiz(page);
    } else if (await page.locator(".lv-code-task").count()) {
      const heading = await page.locator(".lv-title").innerText();
      const editor = page.locator(".python-editor-input");
      const check = page.getByRole("button", { name: "Check answer" });
      if (/guided/i.test(heading)) {
        practiced.push("guided");
        await editor.fill('print("not the expected output")');
        await check.click();
        await expect(page.locator(".lv-code-feedback")).not.toBeEmpty();
        await expect(page.locator(".lv-code-passed")).toHaveCount(0);
        await editor.fill(solutions.guided);
        await check.click();
      } else if (/debug/i.test(heading)) {
        practiced.push("debug");
        await check.click();
        await expect(page.locator(".lv-code-feedback")).not.toBeEmpty();
        await editor.fill(solutions.debug);
        await check.click();
      } else if (/independent/i.test(heading)) {
        practiced.push("independent");
        await editor.fill(solutions.independent ?? solutions.guided);
        await check.click();
      }
      await expect(page.locator(".lv-code-passed")).toBeVisible({ timeout: 30_000 });
    } else {
      await playVisual(page);
    }
    await (await continueButton(page)).click();
  }
  throw new Error("walkLesson: the completion screen never appeared");
}
