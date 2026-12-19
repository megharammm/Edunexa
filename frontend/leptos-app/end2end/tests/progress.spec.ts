import { expect, test } from "@playwright/test";
import { COURSE, gotoFirstScene, openLesson, signIn } from "./helpers";

/**
 * Refresh and re-entry: what the student typed and passed must come back.
 * The account copy is the durable record; localStorage is the offline cache.
 */
test.describe("Progress restoration", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("restores the coding draft and completed scenes after refresh", async ({ page }) => {
    await openLesson(page, "understanding-programming-and-algorithms");
    await gotoFirstScene(page);

    const editor = page.locator(".python-editor-input");
    await editor.fill('print("Hello, Python!")');
    await page.getByRole("button", { name: "Run code" }).click();
    await expect(page.locator(".lv-code-passed")).toBeVisible();

    await page.reload();
    await expect(page.locator(".python-editor-input")).toHaveValue('print("Hello, Python!")');
    await expect(page.locator(".lv-code-passed")).toBeVisible();
  });

  test("keeps the student's place in the module trail", async ({ page }) => {
    await page.goto(COURSE);
    const next = page.locator(".lv-home-lesson-next").first();
    const label = (await next.innerText()).split("\n").map((part) => part.trim());
    await next.click();
    await expect(page.locator(".lv-header-lesson")).toContainText(label[1] ?? "");
  });
});
