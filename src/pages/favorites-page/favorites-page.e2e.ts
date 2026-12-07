import { expect, test } from '@/utils/browser-test';

import { AppRoute, CITIES } from '@/const';
import { BROWSER_OFFERS, mockBrowserApi } from '@/utils/browser-mocks';
import { MOCK_USER } from '@/utils/mocks';

test('groups server bookmarks by city and updates the list and counter after adding and removing', async ({ page }) => {
  const [paris, budget,, cologne] = BROWSER_OFFERS;
  await mockBrowserApi(page, { authorized: true, favoriteIds: [paris.id, cologne.id] });
  await page.goto(AppRoute.Main);

  const profile = page.getByRole('link', { name: MOCK_USER.email });
  await expect(profile.getByText('2', { exact: true })).toBeVisible();
  const budgetCard = page.getByRole('article').filter({ has: page.getByRole('heading', { name: budget.title }) });
  await budgetCard.getByRole('button', { name: 'Add to bookmarks' }).click();
  await expect(profile.getByText('3', { exact: true })).toBeVisible();
  await expect(budgetCard.getByRole('button', { name: 'Remove from bookmarks' })).toHaveAttribute('aria-pressed', 'true');

  await profile.click();
  await expect(page).toHaveURL(AppRoute.Favorites);
  const parisGroup = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: CITIES[0], exact: true }) });
  const cologneGroup = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: CITIES[1], exact: true }) });
  await expect(parisGroup.getByRole('article')).toHaveCount(2);
  await expect(cologneGroup.getByRole('heading', { name: cologne.title })).toBeVisible();

  await budgetCard.getByRole('button', { name: 'Remove from bookmarks' }).click();
  await expect(budgetCard).toHaveCount(0);
  await expect(parisGroup.getByRole('article')).toHaveCount(1);
  await expect(profile.getByText('2', { exact: true })).toBeVisible();

  await cologneGroup.getByRole('link', { name: CITIES[1], exact: true }).click();
  await expect(page).toHaveURL(AppRoute.Main);
  await expect(page.getByRole('button', { name: CITIES[1], exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('allows an authorized user to retry loading bookmarks before changing them', async ({ page }) => {
  await mockBrowserApi(page, { authorized: true, failFirstFavorites: true, favoriteIds: [BROWSER_OFFERS[0].id] });
  await page.goto(AppRoute.Main);

  await expect(page.getByRole('alert')).toContainText('Could not load your bookmarks.');
  const firstCard = page.getByRole('article').first();
  await expect(firstCard.getByRole('button', { name: 'Add to bookmarks' })).toBeDisabled();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(firstCard.getByRole('button', { name: 'Remove from bookmarks' })).toBeEnabled();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
