
import { test, expect } from '@playwright/test';

import speakeasy from 'speakeasy';
import path from 'path';

import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(process.cwd(), 'covid-frontend', '.env')});
const envPath = path.resolve(process.cwd(), '.env');

const result = dotenv.config({ path: envPath });

console.log('EMAIL LOADED:', Boolean(process.env.TEST_EMAIL));
console.log('PASSWORD LOADED:', Boolean(process.env.TEST_PASSWORD));
console.log('TOTP SECRET LOADED:', Boolean(process.env.TOTP_SECRET));
test('Admin login with Google Authenticator', async ({ page }) => {

  await page.goto('http://localhost:5173/login');

  await page.getByRole('textbox', { name: 'Email address' })
    .fill(process.env.TEST_EMAIL);

  await page.getByRole('textbox', { name: 'Password' })
    .fill(process.env.TEST_PASSWORD);

  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByText('Enter the code from Google')).toBeVisible();

  // Generate current 6-digit TOTP dynamically
  const totpCode = speakeasy.totp({
    secret: process.env.TOTP_SECRET,
    encoding: 'base32'
  });

  await page.getByRole('textbox', { name: 'Authenticator code' })
    .fill(totpCode);

  await page.getByRole('button', { name: 'Verify and sign in' }).click();

  await expect(
    page.getByRole('heading', { name: '🦠 COVID-19 Analytics' })
  ).toBeVisible();

  await expect(page.getByText('Aditya Kumar')).toBeVisible();
  await expect(page.getByText('ADMIN', { exact: true })).toBeVisible();

});