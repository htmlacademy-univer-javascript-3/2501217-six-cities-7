import { expect, test } from '@/utils/browser-test';

import { ApiRoute, MAX_OFFER_IMAGES_COUNT, NEARBY_OFFERS_COUNT } from '@/const';
import { BROWSER_NEIGHBORS, BROWSER_OFFER, mockBrowserApi } from '@/utils/browser-mocks';
import { makeReview } from '@/utils/mocks';

const OFFER_PATH = `/offer/${BROWSER_OFFER.id}`;
const REVIEW_TEXT = 'The apartment was comfortable and very close to the city center.';
const NEXT_REVIEW_TEXT = 'The host was helpful and gave us excellent local recommendations.';

test('renders offer details, limits the gallery and nearby listings, and hides the review form for guests', async ({ page }) => {
  const calls = await mockBrowserApi(page);
  await page.goto(OFFER_PATH);

  const offer = page.locator('.offer');
  await expect(offer.getByRole('heading', { name: BROWSER_OFFER.title })).toBeVisible();
  await expect(offer.locator('.offer__gallery img')).toHaveCount(MAX_OFFER_IMAGES_COUNT);
  await expect(offer.getByText(BROWSER_OFFER.description)).toBeVisible();
  await expect(offer.getByText('1 Bedroom')).toBeVisible();
  await expect(offer.getByText('Max 2 adults')).toBeVisible();
  await expect(offer.getByText('Wifi')).toBeVisible();
  await expect(offer.getByText('Pro', { exact: true })).toBeVisible();
  await expect(offer.locator('.offer__rating-value')).toHaveText('4.5');
  await expect(offer.locator('.offer__stars span').first()).toHaveCSS('width', '147px');
  await expect(offer.getByRole('heading', { name: 'Reviews · 1' })).toBeVisible();
  await expect(offer.getByText(makeReview().comment)).toBeVisible();
  await expect(offer.getByRole('textbox', { name: 'Your review' })).toHaveCount(0);
  await expect(page.getByRole('article').getByRole('heading')).toHaveText(
    BROWSER_NEIGHBORS.slice(0, NEARBY_OFFERS_COUNT).map(({ title }) => title)
  );
  expect(calls).not.toContain(`GET ${ApiRoute.Offers}`);
});

test('keeps all gallery photos inside the gallery on tablet and mobile', async ({ page }) => {
  await mockBrowserApi(page);
  await page.goto(OFFER_PATH);

  const gallery = page.locator('.offer__gallery');
  await expect(gallery.locator('img')).toHaveCount(MAX_OFFER_IMAGES_COUNT);

  for (const width of [820, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const arePhotosWithinGallery = await gallery.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return Array.from(element.children).every((photo) => {
        const photoBounds = photo.getBoundingClientRect();
        return photoBounds.height > 0 && photoBounds.bottom <= bounds.bottom;
      });
    });
    expect(arePhotosWithinGallery).toBe(true);
  }
});

test('locks the form during submission, preserves input on failure and resets after success', async ({ page }) => {
  let releaseReview: () => void = () => {
    throw new Error('Review request did not start');
  };
  const reviewGate = new Promise<void>((resolve) => {
    releaseReview = resolve;
  });
  await mockBrowserApi(page, {
    authorized: true,
    failFirstReview: true,
    beforeReviewResponse: () => reviewGate,
  });
  await page.goto(OFFER_PATH);

  const textbox = page.getByRole('textbox', { name: 'Your review' });
  const stars = page.getByRole('radio', { name: '5 stars' });
  const submit = page.getByRole('button', { name: 'Submit' });
  await expect(submit).toBeDisabled();
  await textbox.fill(REVIEW_TEXT);
  await expect(submit).toBeDisabled();
  await page.getByTitle('perfect', { exact: true }).click();
  await expect(stars).toBeChecked();
  await expect(submit).toBeEnabled();

  await submit.click();
  await expect(textbox).toBeDisabled();
  await expect(stars).toBeDisabled();
  await expect(submit).toBeDisabled();
  releaseReview();

  await expect(page.getByRole('alert')).toContainText('Could not submit your review');
  await expect(textbox).toHaveValue(REVIEW_TEXT);
  await expect(submit).toBeEnabled();

  await submit.click();
  await expect(page.getByRole('listitem').filter({ hasText: REVIEW_TEXT })).toBeVisible();
  await expect(textbox).toHaveValue('');
  await expect(stars).not.toBeChecked();

  await textbox.fill(NEXT_REVIEW_TEXT);
  await page.getByTitle('perfect', { exact: true }).click();
  await submit.click();
  await expect(page.getByRole('listitem').filter({ hasText: NEXT_REVIEW_TEXT })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Reviews · 3' })).toBeVisible();
});

test('keeps displaying the offer when reviews fail and retries the unavailable section', async ({ page }) => {
  await mockBrowserApi(page, { authorized: true, failFirstComments: true });
  await page.goto(OFFER_PATH);

  await expect(page.getByRole('heading', { name: BROWSER_OFFER.title })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Could not load reviews.');
  await expect(page.getByRole('textbox', { name: 'Your review' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Retry loading offer details' }).click();
  await expect(page.getByRole('heading', { name: 'Reviews · 1' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Your review' })).toBeVisible();
});
