import { expect, test } from "@playwright/test";

test("mobile home and role selection fit a narrow screen", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ["/", "/signup"]) {
    const response = await page.goto(path);
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
    await page.screenshot({
      path: info.outputPath(
        path === "/" ? "home-mobile.png" : "signup-mobile.png",
      ),
    });
  }
  for (const role of ["customer", "shop", "rider", "provider"]) {
    await expect(
      page.locator(`a[href="/signup/${role}"]`).first(),
    ).toBeVisible();
  }
  await expect(page.locator('a[href="/signup/admin"]')).toHaveCount(0);
});

test("anonymous visitors are redirected from every role dashboard", async ({
  page,
}) => {
  for (const role of ["customer", "shop", "rider", "provider", "admin"]) {
    await page.goto(`/${role}/dashboard`);
    await expect(page).toHaveURL(/\/login(?:\?|$)/);
  }
});
