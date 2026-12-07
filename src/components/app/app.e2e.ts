import { expect, test } from '@/utils/browser-test';

import { ApiRoute, AppRoute } from '@/const';
import { BROWSER_OFFERS, mockBrowserApi } from '@/utils/browser-mocks';
import { MOCK_AUTH, MOCK_USER } from '@/utils/mocks';

test('redirects guests, signs in with a valid password and logs out from Favorites', async ({ page }) => {
  const calls = await mockBrowserApi(page);

  await page.goto(AppRoute.Favorites);
  await expect(page).toHaveURL(AppRoute.Login);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', AppRoute.Login);

  await page.getByLabel('E-mail').fill(MOCK_USER.email);
  const password = page.getByLabel('Password');
  await password.fill('abc');
  await page.getByRole('button', { name: 'Sign in' }).click();
  expect(await password.evaluate((input) => (input as HTMLInputElement).validity.patternMismatch)).toBe(true);
  expect(calls).not.toContain(`POST ${ApiRoute.Login}`);

  await password.fill('я1');
  const favoritesRequest = page.waitForRequest((request) => (
    request.method() === 'GET' && request.url().endsWith(ApiRoute.Favorite)
  ));
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(AppRoute.Main);
  await expect(page.getByRole('heading', { name: BROWSER_OFFERS[0].title })).toBeVisible();
  expect((await favoritesRequest).headers()['x-token']).toBe(MOCK_AUTH.token);
  expect(await page.evaluate(() => localStorage.getItem('six-cities-token'))).toBe(MOCK_AUTH.token);
  expect(calls.filter((call) => call === `GET ${ApiRoute.Offers}`)).toHaveLength(1);

  await page.goto(AppRoute.Login);
  await expect(page).toHaveURL(AppRoute.Main);
  await page.getByRole('link', { name: MOCK_USER.email }).click();
  await expect(page).toHaveURL(AppRoute.Favorites);
  await expect(page.getByText('Nothing yet saved.')).toBeVisible();

  await page.getByRole('button', { name: 'Log Out' }).click();
  await expect(page).toHaveURL(AppRoute.Login);
  expect(await page.evaluate(() => localStorage.getItem('six-cities-token'))).toBeNull();
  expect(calls.filter((call) => call === `GET ${ApiRoute.Offers}`)).toHaveLength(2);
});

test('redirects unknown routes and missing offers to the 404 page', async ({ page }) => {
  await mockBrowserApi(page);
  for (const path of ['/wrong-address', '/offer/missing']) {
    await page.goto(path);
    await expect(page).toHaveURL(AppRoute.NotFound);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  }

  await page.getByRole('link', { name: 'Go to the main page' }).click();
  await expect(page).toHaveURL(AppRoute.Main);
});

test('keeps offer content and the review form inside a narrow viewport', async ({ page }) => {
  const viewport = { width: 390, height: 844 };
  await page.setViewportSize(viewport);
  await mockBrowserApi(page, { authorized: true });
  await page.goto(AppRoute.Main);

  await expect(page.getByRole('heading', { name: BROWSER_OFFERS[0].title })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
  await page.getByRole('heading', { name: BROWSER_OFFERS[0].title }).getByRole('link').click();
  await expect(page.getByRole('textbox', { name: 'Your review' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
});
