import { expect, test } from '@/utils/browser-test';

import { AppRoute, CITIES } from '@/const';
import { BROWSER_OFFER, mockBrowserApi } from '@/utils/browser-mocks';

test('redirects a guest from an offer bookmark and applies the login shortcut city', async ({ page }) => {
  await mockBrowserApi(page);
  await page.goto(`/offer/${BROWSER_OFFER.id}`);
  await page.locator('.offer').getByRole('button', { name: 'Add to bookmarks' }).click();
  await expect(page).toHaveURL(AppRoute.Login);

  const cityLink = page.getByRole('link', { name: new RegExp(`^(${CITIES.join('|')})$`) });
  const city = await cityLink.innerText();
  await cityLink.click();

  await expect(page).toHaveURL(AppRoute.Main);
  await expect(page.getByRole('button', { name: city, exact: true })).toHaveAttribute('aria-pressed', 'true');
});
