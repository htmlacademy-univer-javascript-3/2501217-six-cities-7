import { expect, test } from '@/utils/browser-test';

import { AppRoute } from '@/const';
import { BROWSER_NEIGHBORS, BROWSER_OFFER, BROWSER_OFFERS, mockBrowserApi } from '@/utils/browser-mocks';

test('highlights a hovered card marker on the main page and only the current offer on the detail map', async ({ page }) => {
  await mockBrowserApi(page);
  await page.goto(AppRoute.Main);

  const map = page.getByRole('region', { name: 'Map of rental offers' });
  const primaryMarker = map.getByTitle(BROWSER_OFFER.title);
  const overlappingMarker = map.getByTitle(BROWSER_OFFERS[1].title);
  const primaryCard = page.getByRole('article').filter({ has: page.getByRole('heading', { name: BROWSER_OFFER.title }) });

  await expect(primaryMarker).toHaveAttribute('src', '/img/pin.svg');
  await primaryCard.hover();
  await expect(primaryMarker).toHaveAttribute('src', '/img/pin-active.svg');
  const overlappingZIndex = await overlappingMarker.evaluate((element) => getComputedStyle(element).zIndex);
  const activeZIndex = await primaryMarker.evaluate((element) => getComputedStyle(element).zIndex);
  expect(Number(activeZIndex)).toBeGreaterThan(Number(overlappingZIndex));
  await page.getByRole('button', { name: 'Paris' }).hover();
  await expect(primaryMarker).toHaveAttribute('src', '/img/pin.svg');
  await expect(primaryMarker).toHaveCSS('z-index', overlappingZIndex);

  await primaryCard.getByRole('heading').getByRole('link').click();
  await expect(page).toHaveURL(`/offer/${BROWSER_OFFER.id}`);
  await expect(map.locator('.leaflet-marker-icon')).toHaveCount(4);
  await expect(primaryMarker).toHaveAttribute('src', '/img/pin-active.svg');
  const neighbor = BROWSER_NEIGHBORS[0];
  const neighborMarker = map.getByTitle(neighbor.title);

  await expect(neighborMarker).toHaveAttribute('src', '/img/pin.svg');
  await page.getByRole('article').filter({ has: page.getByRole('heading', { name: neighbor.title }) }).hover();
  await expect(neighborMarker).toHaveAttribute('src', '/img/pin.svg');
  await expect(primaryMarker).toHaveAttribute('src', '/img/pin-active.svg');
});
