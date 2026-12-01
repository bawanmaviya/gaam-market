import { expect, test } from "@playwright/test";

test("account management rejects unauthenticated writes and invalid role selection", async ({request,baseURL})=>{
  const headers={Origin:baseURL!};
  expect((await request.post("/api/actions/verification",{headers,data:{}})).status()).toBe(401);
  expect((await request.post("/api/actions/register",{headers,data:{email:"invalid-role@example.test",role:"admin"}})).status()).toBe(400);
  expect((await request.post("/api/actions/profile",{headers:{Origin:"https://example.invalid"},data:{}})).status()).toBe(403);
});

test("public entries, language switch and desktop layout", async ({page},info)=>{
  for (const path of ["/shops","/services","/how-it-works","/become/rider","/become/shop","/become/provider","/login"]) {
    expect((await page.goto(path))?.ok()).toBe(true);
    await expect(page.getByRole("heading",{level:1})).toBeVisible();
  }
  await page.goto("/");
  await page.screenshot({path:info.outputPath("home-desktop.png"),fullPage:true});
  await page.getByLabel("Language").selectOption("gu");
  await expect(page.locator("html")).toHaveAttribute("lang","gu");
  await expect(page.locator("h1")).toContainText("ગામ");
  await page.setViewportSize({width:768,height:1024});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
});
