import { test, expect } from "@playwright/test";

test("test", async ({ request }) => {
  //   await page.goto('https://practicetestautomation.com/practice-test-exceptions/');
  //   await expect(page.getByRole('heading', { name: 'Test Exceptions' })).toBeVisible();
  //   await page.getByRole('button', { name: 'Add' }).click();
  // await expect(row2).toBeVisible();

  const response = await request.get("https://reqres.in/api/users");
  expect(reponse.status()).toBe(200);

  const data = await response.json();
  console.log(data);
  expect(data).toBeDefined();
});
