import { expect, test as baseTest } from '@playwright/test';

interface BrowserFixtures {
  pageErrors: Error[];
}

export const test = baseTest.extend<BrowserFixtures>({
  pageErrors: [async ({ page }, use) => {
    const errors: Error[] = [];
    const handlePageError = (error: Error) => errors.push(error);

    page.on('pageerror', handlePageError);
    try {
      await use(errors);
    } finally {
      page.off('pageerror', handlePageError);
    }
  }, { auto: true }],
});

test.afterEach(({ pageErrors }) => {
  expect(pageErrors).toEqual([]);
});

export { expect };
