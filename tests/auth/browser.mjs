import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
export async function validateBrowser(apiOrigin, email, password, inbox) {
  const origin = 'http://127.0.0.1:3001';
  const child = spawn(
    process.execPath,
    ['../../node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '3001'],
    {
      cwd: 'apps/web',
      env: { ...process.env, CC_API_ORIGIN: apiOrigin, NODE_ENV: 'production' },
      stdio: 'ignore',
    },
  );
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      try {
        if ((await fetch(origin + '/auth/login')).ok) {
          ready = true;
          break;
        }
      } catch {
        /* startup */
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    assert(ready, 'Browser test Next server must start');
    browser = await chromium.launch({
      headless: true,
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
      args: ['--no-sandbox'],
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const response = await page.goto(origin + '/account');
    assert.equal(response.status(), 200);
    await page.waitForURL('**/auth/login');
    const csp = await page.goto(origin + '/auth/login');
    assert(csp.headers()['content-security-policy']?.includes('nonce-'));
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Show' }).click();
    assert.equal(await page.locator('input[name=password]').getAttribute('type'), 'text');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.waitForURL('**/account');
    await page.getByRole('heading', { name: 'Account security' }).waitFor();
    await page.getByRole('button', { name: 'Load sessions' }).click();
    await page.getByRole('button', { name: 'Revoke', exact: true }).first().waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await page.waitForURL('**/auth/login');
    await page.goto(origin + '/account');
    await page.waitForURL('**/auth/login');
    await page.goto(origin + '/auth/forgot');
    await page.getByLabel('Email').fill(email);
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByText('If eligible, check your inbox for the next step.').waitFor();
    for (let i = 0; i < 50 && !inbox.some((x) => x.to === email && x.purpose === 'RESET'); i++)
      await new Promise((r) => setTimeout(r, 100));
    assert(inbox.some((x) => x.to === email && x.purpose === 'RESET'));
    console.log(
      'F07_BROWSER_PASS: mobile login, real API, password visibility, session management, logout, route protection, CSP and recovery request',
    );
  } finally {
    await browser?.close();
    child.kill('SIGTERM');
  }
}
