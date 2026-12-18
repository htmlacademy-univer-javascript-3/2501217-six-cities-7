import { expect, test } from '@/utils/browser-test';

import { AppRoute, CITIES, SortType } from '@/const';
import { BROWSER_OFFERS, mockBrowserApi } from '@/utils/browser-mocks';

test('shows loading before the offers and allows retry after a failed request', async ({ page }) => {
  let releaseOffers: () => void = () => {
    throw new Error('Offers request did not start');
  };
  const offersGate = new Promise<void>((resolve) => {
    releaseOffers = resolve;
  });
  await mockBrowserApi(page, { failFirstOffers: true, beforeOffersResponse: () => offersGate });

  await page.goto(AppRoute.Main);
  await expect(page.getByRole('status')).toContainText('Loading offers...');
  await expect(page.getByText('No places to stay available')).toHaveCount(0);

  releaseOffers();
  await expect(page.getByRole('alert')).toContainText('Could not load offers.');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('3 places to stay in Paris')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(3);
});

test('sorts all Paris offers and updates the list and map when the city changes', async ({ page }) => {
  await mockBrowserApi(page);
  await page.goto(AppRoute.Main);

  const headings = page.getByRole('article').getByRole('heading');
  const offers = BROWSER_OFFERS.slice(0, 3);

  await expect(page.getByRole('button', { name: CITIES[0] })).toHaveAttribute('aria-pressed', 'true');
  await expect(headings).toHaveText(offers.map(({ title }) => title));

  for (const [current, next, expectedOrder] of [
    [SortType.Popular, SortType.PriceLowToHigh, [1, 0, 2]],
    [SortType.PriceLowToHigh, SortType.PriceHighToLow, [2, 0, 1]],
    [SortType.PriceHighToLow, SortType.TopRatedFirst, [0, 2, 1]],
    [SortType.TopRatedFirst, SortType.Popular, [0, 1, 2]],
  ] as const) {
    await page.getByRole('button', { name: current, exact: true }).click();
    await page.getByRole('button', { name: next, exact: true }).click();
    await expect(headings).toHaveText(expectedOrder.map((index) => offers[index].title));
    await expect(page.getByRole('button', { name: next, exact: true })).toHaveAttribute('aria-expanded', 'false');
  }

  await page.getByRole('button', { name: CITIES[1] }).click();
  await expect(page.getByText('1 place to stay in Cologne')).toBeVisible();
  await expect(headings).toHaveText([BROWSER_OFFERS[3].title]);
  await expect(page.getByRole('region', { name: 'Map of rental offers' }).getByTitle(BROWSER_OFFERS[3].title)).toBeVisible();
  await expect(page.getByTitle(BROWSER_OFFERS[0].title)).toHaveCount(0);

  await page.getByRole('button', { name: CITIES[2] }).click();
  await expect(page.getByText('No places to stay available')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Map of rental offers' })).toHaveCount(0);
  await expect(page.locator('.cities__right-section')).toHaveCSS('background-image', /no-places/);
});
