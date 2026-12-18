import { expect, test } from "@playwright/test";
import { gotoFirstScene, openLesson, signIn, walkLesson } from "./helpers";

/**
 * The practice half of a lesson: guided coding, debugging, independent work
 * and the knowledge check, all inside the V2 player. Runs serially because
 * each walk continues the student's saved position.
 */
test.describe.configure({ mode: "serial" });

test.describe("Coding practice inside lessons", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("guided coding and debugging in Lesson 1.2", async ({ page }) => {
    await openLesson(page, "introduction-to-python-and-its-applications");
    await gotoFirstScene(page);
    const practiced = await walkLesson(page, {
      guided: 'print("Python is readable")',
      debug: 'print("Python is readable")',
    });
    expect(practiced).toContain("guided");
    expect(practiced).toContain("debug");
    await expect(page.locator(".lv-complete")).toBeVisible();
    // The completion screen previews the next lesson and links onward.
    await expect(page.locator(".lv-next")).toBeVisible();
    await expect(page.getByRole("link", { name: "Continue learning" })).toHaveAttribute("href", /\/courses\/python-programming-basic\//);
  });

  test("independent practice in Lesson 1.4", async ({ page }) => {
    await openLesson(page, "print-comments-and-clean-output");
    await gotoFirstScene(page);
    const practiced = await walkLesson(page, {
      guided: 'print("A", "B", "C", sep=":")',
      debug: 'print("A", "B", "C", sep="-")',
      independent:
        '# Display the profile heading\nprint("MY PROFILE")\n# Show the learner name\nprint("Name: Ravi")\n# State the learning goal\nprint("Goal: Learn Python")',
    });
    expect(practiced).toContain("independent");
    await expect(page.locator(".lv-complete")).toBeVisible();
  });
});
