import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

type PublicRole = "customer" | "shop" | "rider" | "provider";

export function identity(role: PublicRole) {
  return {
    email: `${role}-${randomUUID()}@example.test`,
    password: `Demo!${randomUUID()}`,
    name: `Demo ${role}`,
  };
}

// Use an offered option for enumerated profile fields; fixtures cannot invent
// a location, route or catalogue category that the form doesn't offer.
async function field(page: Page, name: string, value: string) {
  const control = page.locator(`form [name="${name}"]`).first();
  if (await control.evaluate((element) => element.tagName === "SELECT")) {
    const options = await control
      .locator("option")
      .evaluateAll((elements) =>
        elements
          .map((element) => (element as HTMLOptionElement).value)
          .filter(Boolean),
      );
    await control.selectOption(options.includes(value) ? value : options[0]);
  } else {
    await control.fill(value);
  }
}

const profileFields: Record<PublicRole, Record<string, string>> = {
  customer: { address: "Demonstration street near the village hall" },
  shop: {
    shopName: "QA demo shop",
    category: "Hardware",
    description: "Synthetic shop for the foundation suite.",
  },
  rider: {
    route: "Himatnagar to Gadha",
    vehicle: "Bicycle",
    availability: "Evenings",
  },
  provider: {
    skills: "Basic carpentry",
    category: "Carpentry",
    experience: "2",
    pricing: "Hourly",
  },
};

export async function register(page: Page, role: PublicRole) {
  const details = identity(role);
  await page.goto(`/signup/${role}`);
  for (const [name, value] of Object.entries(details))
    await field(page, name, value);
  await field(page, "location", "Gadha");
  for (const [name, value] of Object.entries(profileFields[role]))
    await field(page, name, value);
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(new RegExp(`/${role}/dashboard$`));
  return details;
}

for (const role of ["customer", "shop", "rider", "provider"] as const) {
  test(`${role} registration, role dashboard and editable profile`, async ({
    page,
  }) => {
    const details = await register(page, role);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (role !== "customer")
      await expect(page.getByText(/pending/i).first()).toBeVisible();
    await page.goto(`/${role}/profile`);
    await expect(page.locator('[name="name"]')).toHaveValue(details.name);
    await field(page, "name", "Updated demo name");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.locator('[name="name"]')).toHaveValue(
      "Updated demo name",
    );
    await page.reload();
    await expect(page.locator('[name="name"]')).toHaveValue(
      "Updated demo name",
    );
  });
}

test("customer session closes on logout and correct credentials restore access", async ({
  page,
}) => {
  const account = await register(page, "customer");
  await page.getByRole("button", { name: /log out|sign out/i }).click();
  await expect(page).toHaveURL(new URL("/", page.url()).href);
  await page.goto("/customer/dashboard");
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  await field(page, "email", account.email);
  await field(page, "password", account.password);
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/\/customer\/dashboard$/);
  await page.goto("/admin/dashboard");
  await expect(
    page.getByRole("heading", { name: /admin dashboard/i }),
  ).toHaveCount(0);
  await expect(page).not.toHaveURL(/\/admin\/dashboard$/);
});

test("registration form rejects an empty submission", async ({ page }) => {
  await page.goto("/signup/customer");
  await page.locator('form button[type="submit"]').click();
  await expect(page.locator("form :invalid").first()).toBeVisible();
  await expect(page).toHaveURL(/\/signup\/customer$/);
});
