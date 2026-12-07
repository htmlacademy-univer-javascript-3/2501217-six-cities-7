import type { Page } from '@playwright/test';
import { StatusCodes } from 'http-status-codes';

import { ApiRoute, CITIES, FavoriteStatus } from '@/const';
import type { ReviewData } from '@/types/offer';
import { makeDetailedOffer, makeOffer, makeReview, MOCK_AUTH } from './mocks';

export const AUTH_TOKEN_KEY = 'six-cities-token';

export const BROWSER_OFFER = makeDetailedOffer({
  rating: 4.5,
  images: Array.from({ length: 7 }, (_, index) => `/img/apartment-0${index % 3 + 1}.jpg?photo=${index}`),
});

export const BROWSER_OFFERS = [
  makeOffer(),
  makeOffer({ id: 'paris-budget', title: 'Paris budget room', price: 65, rating: 3.1, isPremium: false }),
  makeOffer({ id: 'paris-loft', title: 'Paris loft', price: 160, rating: 4.1 }),
  makeOffer({
    id: 'cologne-flat',
    title: 'Cologne flat',
    city: { name: CITIES[1], location: { latitude: 50.94, longitude: 6.96, zoom: 12 } },
    location: { latitude: 50.94, longitude: 6.96, zoom: 12 },
  }),
];

export const BROWSER_NEIGHBORS = Array.from({ length: 4 }, (_, index) => makeOffer({
  id: `neighbor-${index + 1}`,
  title: `Nearby rental ${index + 1}`,
  location: { latitude: 48.8566 + (index + 1) * 0.006, longitude: 2.3522, zoom: 12 },
}));

interface BrowserMockOptions {
  authorized?: boolean;
  expiredSession?: boolean;
  favoriteIds?: string[];
  failFirstOffers?: boolean;
  failFirstOffer?: boolean;
  failFirstFavorites?: boolean;
  failFirstComments?: boolean;
  failFirstReview?: boolean;
  beforeOffersResponse?: () => Promise<void>;
  beforeReviewResponse?: () => Promise<void>;
}

export const mockBrowserApi = async (page: Page, {
  authorized = false,
  expiredSession = false,
  favoriteIds = [],
  failFirstOffers = false,
  failFirstOffer = false,
  failFirstFavorites = false,
  failFirstComments = false,
  failFirstReview = false,
  beforeOffersResponse,
  beforeReviewResponse,
}: BrowserMockOptions = {}) => {
  const calls: string[] = [];
  const favorites = new Set(favoriteIds);
  const reviews = [makeReview()];
  let isAuthorized = authorized;
  let offersRequests = 0;
  let offerRequests = 0;
  let favoritesRequests = 0;
  let commentsRequests = 0;
  let reviewRequests = 0;
  const offerPath = `${ApiRoute.Offers}/${BROWSER_OFFER.id}`;
  const commentsPath = `${ApiRoute.Comments}/${BROWSER_OFFER.id}`;

  if (authorized || expiredSession) {
    await page.addInitScript(({ tokenKey, token, flagKey }) => {
      if (!sessionStorage.getItem(flagKey)) {
        localStorage.setItem(tokenKey, token);
        sessionStorage.setItem(flagKey, 'true');
      }
    }, { tokenKey: AUTH_TOKEN_KEY, token: MOCK_AUTH.token, flagKey: 'browser-test-session-seeded' });
  }

  await page.route(/https:\/\/[^/]+\.tile\.openstreetmap\.org\//, (route) => route.fulfill({ status: StatusCodes.NO_CONTENT }));
  await page.route('**/six-cities/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/six-cities', '');
    const method = request.method();
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
      'access-control-allow-headers': 'Content-Type, X-Token',
    };
    const respond = (status: number, json?: unknown) => route.fulfill({ status, headers, json });

    if (method === 'OPTIONS') {
      return respond(StatusCodes.NO_CONTENT);
    }

    calls.push(`${method} ${path}`);
    const hasSession = isAuthorized && request.headers()['x-token'] === MOCK_AUTH.token;

    if (path === ApiRoute.Login) {
      if (method === 'POST') {
        isAuthorized = true;
        return respond(StatusCodes.OK, MOCK_AUTH);
      }
      return hasSession ? respond(StatusCodes.OK, MOCK_AUTH) : respond(StatusCodes.UNAUTHORIZED, {});
    }

    if (path === ApiRoute.Logout && method === 'DELETE') {
      if (!hasSession) {
        return respond(StatusCodes.UNAUTHORIZED, {});
      }

      isAuthorized = false;
      return respond(StatusCodes.NO_CONTENT);
    }

    if (path === ApiRoute.Offers) {
      offersRequests++;
      await beforeOffersResponse?.();
      return failFirstOffers && offersRequests === 1
        ? respond(StatusCodes.SERVICE_UNAVAILABLE, {})
        : respond(StatusCodes.OK, BROWSER_OFFERS);
    }

    if (path === ApiRoute.Favorite) {
      if (!hasSession) {
        return respond(StatusCodes.UNAUTHORIZED, {});
      }

      favoritesRequests++;
      if (failFirstFavorites && favoritesRequests === 1) {
        return respond(StatusCodes.SERVICE_UNAVAILABLE, {});
      }

      return respond(StatusCodes.OK, BROWSER_OFFERS
        .filter(({ id }) => favorites.has(id))
        .map((offer) => ({ ...offer, isFavorite: true })));
    }

    if (path.startsWith(`${ApiRoute.Favorite}/`) && method === 'POST') {
      if (!hasSession) {
        return respond(StatusCodes.UNAUTHORIZED, {});
      }

      const [, , id, status] = path.split('/');
      const offer = BROWSER_OFFERS.find((item) => item.id === id);
      if (!offer) {
        return respond(StatusCodes.NOT_FOUND, {});
      }

      const isFavorite = status === String(FavoriteStatus.Add);
      if (isFavorite) {
        favorites.add(id);
      } else {
        favorites.delete(id);
      }

      return respond(StatusCodes.OK, { ...offer, isFavorite });
    }

    if (path === offerPath) {
      offerRequests++;
      if (failFirstOffer && offerRequests === 1) {
        return respond(StatusCodes.SERVICE_UNAVAILABLE, {});
      }

      return respond(StatusCodes.OK, BROWSER_OFFER);
    }

    if (path === `${offerPath}/${ApiRoute.Nearby}`) {
      return respond(StatusCodes.OK, BROWSER_NEIGHBORS);
    }

    if (path === commentsPath) {
      if (method === 'GET') {
        commentsRequests++;
        if (failFirstComments && commentsRequests === 1) {
          return respond(StatusCodes.SERVICE_UNAVAILABLE, {});
        }

        return respond(StatusCodes.OK, reviews);
      }

      if (!hasSession) {
        return respond(StatusCodes.UNAUTHORIZED, {});
      }

      reviewRequests++;
      await beforeReviewResponse?.();
      if (failFirstReview && reviewRequests === 1) {
        return respond(StatusCodes.SERVICE_UNAVAILABLE, {});
      }

      const data = request.postDataJSON() as Pick<ReviewData, 'comment' | 'rating'>;
      const review = makeReview({
        ...data,
        id: `browser-review-${reviewRequests}`,
        date: new Date().toISOString(),
      });
      reviews.push(review);
      return respond(StatusCodes.CREATED, review);
    }

    return respond(StatusCodes.NOT_FOUND, {});
  });

  return calls;
};
