import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { totp } from "../scripts/totp";
test("operator verifies a pending rider and manages a demo location", async ({
  browser,
  baseURL,
}) => {
  const member = await browser.newContext({ baseURL }),
    operator = await browser.newContext({ baseURL });
  const page = await member.newPage(),
    admin = await operator.newPage();
  const email = "pilot-" + randomUUID() + "@example.test",
    password = "Test!" + randomUUID();
  await page.goto("/signup/rider");
  for (const [key, value] of Object.entries({
    name: "Pilot rider",
    email,
    password,
    route: "Gadha",
    vehicle: "Cycle",
    availability: "Evenings",
  }))
    await page.locator('[name="' + key + '"]').fill(value);
  await page.locator('[name="location"]').selectOption({ index: 1 });
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/rider\/dashboard$/);
  await expect(
    page.getByText("Commercial actions require approval."),
  ).toBeVisible();
  const denial = await page.request.post("/api/actions/location", {
    headers: { Origin: baseURL! },
    data: {},
  });
  expect(denial.status()).toBe(403);
  const creds = JSON.parse(readFileSync(".local/admin-test.json", "utf8"));
  await admin.goto("/login");
  await admin.locator("[name=email]").fill(creds.email);
  await admin.locator("[name=password]").fill(creds.password);
  await admin.locator("summary").click();
  await admin.locator("[name=code]").fill(totp(creds.totpSecret));
  await admin.locator("form button[type=submit]").click();
  await expect(admin).toHaveURL(/admin\/dashboard$/);
  await admin.goto("/admin/verification");
  const row = admin.locator('article[data-email="' + email + '"]');
  await row.locator("[name=status]").selectOption("approved");
  await row.locator("[name=reason]").fill("Synthetic approval check");
  await row.getByRole("button", { name: "Save decision" }).click();
  await expect(admin).toHaveURL(/saved=1/);
  await page.reload();
  await expect(page.locator(".pill")).toHaveText("approved");
  await page.goto("/rider/notifications");
  await expect(page.getByText(/Synthetic approval check/)).toBeVisible();
  await admin.goto("/admin/locations");
  const add = admin
    .locator("form")
    .filter({
      has: admin.getByRole("button", { name: "Add location", exact: true }),
    });
  const name = "QA " + randomUUID().slice(0, 8);
  for (const [k, v] of Object.entries({
    state: "Gujarat",
    district: "Demo district",
    taluka: "Demo taluka",
    pin: "383001",
    name,
  }))
    await add.locator("[name=" + k + "]").fill(v);
  await add.getByRole("button").click();
  await expect(admin).toHaveURL(/saved=1/);
  const detail = admin
    .locator("details")
    .filter({ has: admin.locator("summary").filter({ hasText: name }) });
  await detail.locator("summary").click();
  await detail.locator("[name=active]").selectOption("false");
  await detail.getByRole("button", { name: "Save location" }).click();
  await expect(detail.locator("summary")).toContainText("Inactive");
  await admin.goto("/admin/settings");
  await expect(admin.locator('[name="codLimitPaise"]')).toHaveValue("2000");
  await admin.getByRole("button", {name:"Save settings"}).click();
  await expect(admin).toHaveURL(/saved=1/);
  await admin.goto("/admin/verification");
  await row.locator('[name=status]').selectOption("suspended");
  await row.locator('[name=reason]').fill("Synthetic suspension check");
  await row.getByRole("button", {name:"Save decision"}).click();
  await expect(admin).toHaveURL(/saved=1/);
  await page.goto("/rider/dashboard");
  await expect(page.locator(".pill")).toHaveText("suspended");
  await expect(page.getByText("Commercial actions require approval.")).toBeVisible();
  await member.close();
  await operator.close();
});
