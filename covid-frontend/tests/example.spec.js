
import { test,expect} from '@playwright/test'

test('My COVID dashboard should open', async ({ page }) => {

    await page.goto('http://localhost:5173');

    await expect(page.locator('body')).toBeVisible();

});
