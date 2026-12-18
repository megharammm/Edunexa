import { expect, test } from "@playwright/test";
import { COURSE, signIn } from "./helpers";

test.describe("Course navigation", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("lists all three modules and opens a lesson in each", async ({ page }) => {
    for (const module of [1, 2, 3]) {
      await page.goto(COURSE);
      const section = page.locator(`#module-${module}`);
      await expect(section).toBeVisible();
      await section.locator(".lv-home-lesson").first().click();
      await expect(page).toHaveURL(/\/courses\/python-programming-basic\/.+/);
      await expect(page.locator(".lv-header-lesson")).not.toBeEmpty();
      await expect(page.locator(".lv-dots button").first()).toBeVisible();
    }
  });
});
