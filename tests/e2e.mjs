// Real-browser checks against an isolated MongoDB replica set and production builds.
import { chromium, expect } from '@playwright/test';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
await mkdir('test-results', { recursive: true });
let db, browser;
const children = [],
  logs = [];
const results = [],
  errors = [];
function launch(args, env = {}) {
  const child = spawn(process.execPath, args, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  children.push(child);
  child.stdout.on('data', (data) => logs.push(data.toString()));
  child.stderr.on('data', (data) => logs.push(data.toString()));
  return child;
}
async function ready(url) {
  for (let i = 0; i < 160; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Service did not become ready: ${url}\n${logs.join('').slice(-5000)}`);
}
function passed(label) {
  results.push(label);
  console.log(`PASS ${label}`);
}
try {
  db = await MongoMemoryReplSet.create({
    binary: { version: '7.0.24' },
    instanceOpts: [{ args: process.platform === 'win32' ? [] : ['--nounixsocket'] }],
    replSet: { count: 1, storageEngine: 'wiredTiger', ip: '127.0.0.1' },
  });
  launch(['apps/api/dist/apps/api/src/server.js'], {
    NODE_ENV: 'test',
    JWT_SECRET: randomBytes(48).toString('hex'),
    MONGO_URI: db.getUri('campuscart_browser_test'),
    CLIENT_ORIGIN: 'http://localhost:3100',
    PORT: '4100',
    COOKIE_SECURE: 'false',
    SEED_DEMO: 'true',
    DATA_DIR: '.data/browser-tests',
  });
  launch(
    [
      'node_modules/next/dist/bin/next',
      'start',
      'apps/web',
      '--port',
      '3100',
      '--hostname',
      '127.0.0.1',
    ],
    { NEXT_TELEMETRY_DISABLED: '1' },
  );
  await ready('http://localhost:4100/api/health');
  await ready('http://localhost:3100');
  browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {}),
    args: (process.env.PLAYWRIGHT_CHROMIUM_ARGS
      ? JSON.parse(process.env.PLAYWRIGHT_CHROMIUM_ARGS)
      : ['--no-sandbox']
    ).filter(
      (arg) => !['--disable-web-security', '--allow-running-insecure-content'].includes(arg),
    ),
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('http://localhost:3100');
  await expect(page.locator('.product-card')).toHaveCount(12);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Good finds');
  await page.screenshot({ path: 'test-results/marketplace-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Books', exact: true }).click();
  await expect(page.locator('.product-card')).toHaveCount(2);
  await page.getByRole('button', { name: /All finds/ }).click();
  await page.getByRole('searchbox', { name: 'Search products' }).fill('wireless headphones');
  await expect(page.locator('.product-card')).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Search products' }).fill('');
  await page.getByLabel('Sort products').selectOption('price-asc');
  await expect(page.locator('.product-card').first()).toContainText('Lecture notes');
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByLabel('Maximum price', { exact: true }).fill('1000');
  await expect(page.locator('.product-card')).toHaveCount(4);
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.locator('.product-card')).toHaveCount(12);
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  passed('Desktop catalog, filters, search, sorting and persistent theme');
  await page.goto('http://localhost:3100');
  await page.getByRole('button', { name: 'Add Studio wireless headphones to cart' }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByText('Try a demo account').click();
  await page.getByRole('button', { name: 'Fill student account' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/products\//);
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('added to your cart');
  await page.goto('http://localhost:3100/cart');
  await expect(page.locator('.cart-item')).toHaveCount(1);
  await page
    .getByRole('button', { name: 'Increase quantity of Studio wireless headphones' })
    .click();
  await expect(page.locator('.quantity-control')).toContainText('2');
  await page.getByLabel('Campus pickup', { exact: true }).selectOption('Library · Ground floor');
  await page.getByRole('button', { name: 'Place pickup order' }).click();
  await expect(page).toHaveURL(/\/orders/);
  await expect(page.locator('.order-card')).toHaveCount(1);
  await expect(page.locator('.order-card')).toContainText('9,000');
  passed('Student login, add to cart, quantity update and pickup checkout');
  await page.goto('http://localhost:3100/notes');
  await page.getByRole('button', { name: 'New note', exact: true }).click();
  await page.getByLabel('Title', { exact: true }).fill('Browser test idea');
  await page
    .getByLabel('Your note', { exact: true })
    .fill('A real note created through the browser.');
  await page.getByRole('button', { name: 'Save note' }).click();
  await expect(page.locator('.note-card').filter({ hasText: 'Browser test idea' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Browser test idea' }).click();
  await page.getByLabel('Title', { exact: true }).fill('Browser test revised');
  await page.getByRole('button', { name: 'Save note' }).click();
  await page.getByRole('button', { name: 'Mark Browser test revised completed' }).click();
  await expect(page.locator('.note-card').filter({ hasText: 'Browser test revised' })).toHaveClass(
    /note-done/,
  );
  await page.getByRole('button', { name: 'Delete Browser test revised' }).click();
  await page.getByRole('button', { name: 'Delete note', exact: true }).click();
  await expect(page.locator('.note-card').filter({ hasText: 'Browser test revised' })).toHaveCount(
    0,
  );
  await page.goto('http://localhost:3100/dashboard');
  await expect(page.locator('.stat-card')).toHaveCount(4);
  await page.goto('http://localhost:3100/admin');
  await expect(page.locator('.error-state')).toContainText('administrators');
  passed('Notes create, edit, complete, delete; dashboard and student role restrictions');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
  await page.goto('http://localhost:3100/login');
  await page.getByText('Try a demo account').click();
  await page.getByRole('button', { name: 'Fill admin account' }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('http://localhost:3100/');
  await page.getByRole('link', { name: 'Manage inventory' }).click();
  await page.getByRole('button', { name: 'Add product', exact: true }).click();
  await page.getByLabel('Product name', { exact: true }).fill('Browser campus find');
  await page
    .getByLabel('Description', { exact: true })
    .fill('A product created in a real browser test.');
  await page.getByLabel('Price (PKR)', { exact: true }).fill('725');
  await page.getByLabel('Stock quantity', { exact: true }).fill('4');
  await page.getByRole('button', { name: 'Save product', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit Browser campus find' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Browser campus find' }).click();
  await page.getByLabel('Stock quantity', { exact: true }).fill('0');
  await page.getByRole('button', { name: 'Save product', exact: true }).click();
  await expect(page.locator('tr').filter({ hasText: 'Browser campus find' })).toContainText(
    'Sold out',
  );
  await page.getByRole('button', { name: 'Remove Browser campus find' }).click();
  await page.getByRole('button', { name: 'Remove product', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit Browser campus find' })).toHaveCount(0);
  await page.goto('http://localhost:3100/orders');
  await page.getByRole('button', { name: 'Mark ready' }).click();
  await expect(page.locator('.order-card')).toContainText('Ready for pickup');
  await page.getByRole('button', { name: 'Complete pickup' }).click();
  await expect(page.locator('.order-card')).toContainText('Completed');
  passed('Admin login, inventory create/edit/remove and order fulfillment');
  await page.goto('http://localhost:3100/angular-lab/index.html');
  await expect(page.locator('campus-product')).toHaveCount(12);
  await page.getByLabel('Search Angular catalog').fill('Mechanical keyboard');
  await expect(page.locator('campus-product')).toHaveCount(1);
  await page.getByRole('button', { name: 'Add +', exact: true }).click();
  await page.getByRole('button', { name: 'Add +', exact: true }).click();
  await expect(page.locator('campus-cart .line')).toContainText('Qty 2');
  await expect(page.locator('campus-cart .total')).toContainText('13,600');
  await page.getByRole('button', { name: 'Take a break' }).click();
  await expect(page.getByText(/Last seen/)).toBeVisible();
  await page.getByRole('button', { name: 'Clear learning cart' }).click();
  await expect(page.locator('campus-cart .line')).toHaveCount(0);
  passed('Real Angular catalog, ngModel search, Input/Output cart, DI and status directives');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://localhost:3100');
  await expect(page.locator('.product-card')).toHaveCount(12);
  {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    if (overflow) throw new Error('Mobile marketplace overflows horizontally');
  }
  await page.screenshot({ path: 'test-results/marketplace-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Lab concepts' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('One project');
  await expect(page.locator('.lab-card')).toHaveCount(13);
  passed('390px mobile layout, navigation and complete 13-lab guide');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
  await page.goto('http://localhost:3100/register');
  await page.getByLabel('Full name', { exact: true }).fill('Browser New Student');
  await page.getByLabel('Email address', { exact: true }).fill('browser-new@example.test');
  await page.getByLabel('Password', { exact: true }).fill('BrowserStudent!2026');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page).toHaveURL('http://localhost:3100/');
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  passed('New student registration and automatic sign-in');
  if (errors.length) throw new Error(`Browser runtime errors: ${errors.join('; ')}`);
  await writeFile(
    'test-results/browser-checks.json',
    JSON.stringify({ result: 'PASS', checks: results, runtimeErrors: errors }, null, 2),
  );
  console.log(`ALL ${results.length} BROWSER WORKFLOWS PASSED`);
} catch (error) {
  await writeFile('test-results/browser-failure.txt', String(error) + '\n' + logs.join(''));
  throw error;
} finally {
  if (browser) await browser.close();
  for (const child of children) child.kill('SIGTERM');
  await Promise.all(
    children.map(
      (child) =>
        new Promise((resolve) => {
          if (child.exitCode !== null) return resolve();
          child.once('exit', resolve);
          setTimeout(resolve, 5000);
        }),
    ),
  );
  if (db) await db.stop();
  await writeFile('test-results/browser-server.log', logs.join(''));
}
