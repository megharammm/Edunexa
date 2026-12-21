import { expect, test } from "@playwright/test";
import { gotoFirstScene, openLesson, playVisual, signIn } from "./helpers";

/**
 * The first-minute promise: a brand-new student writes and runs real Python
 * before meeting any installation steps.
 */
test.describe("First-time student experience", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("runs their first Python program in Lesson 1", async ({ page }) => {
    await openLesson(page, "understanding-programming-and-algorithms");
    await gotoFirstScene(page);

    const editor = page.locator(".python-editor-input");
    await expect(editor).toBeVisible();

    await editor.fill('print("Hello, Python!")');
    await page.getByRole("button", { name: "Run code" }).click();

    // Real sandbox output, not a canned answer.
    await expect(page.locator(".lv-console-out")).toContainText("Hello, Python!");
    await expect(page.locator(".lv-code-feedback")).toContainText("first working Python program");
    await expect(page.locator(".lv-code-passed")).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeEnabled();
  });

  test("installation is an optional appendix, not a prerequisite", async ({ page }) => {
    await openLesson(page, "installing-and-running-python");
    await gotoFirstScene(page);
    // Walk the lesson body until the appendix appears; it is collapsed and
    // does not gate Continue.
    const appendix = page.locator(".lv-appendix");
    const continueBtn = page.getByRole("button", { name: "Continue", exact: true });
    for (let step = 0; step < 4 && !(await appendix.isVisible().catch(() => false)); step += 1) {
      await playVisual(page);
      await continueBtn.click();
    }
    await expect(appendix).toBeVisible();
    await expect(appendix.locator("summary")).toContainText("Optional");
    await expect(appendix).not.toHaveAttribute("open", "");
  });
});
