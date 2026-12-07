import { StatusCodes } from 'http-status-codes';

import { ApiRoute, AuthorizationStatus, ErrorMessage, FavoriteStatus, RequestStatus } from '@/const';
import { dropToken, saveToken } from '@/services/token';
import { makeOfferPageState, makeTestStore, makeUserState } from '@/utils/mock-component';
import { makeDetailedOffer, makeOffer, makeReview, MOCK_AUTH, MOCK_USER } from '@/utils/mocks';
import { separateFavoriteStatus } from '@/utils/separate-favorite-status';
import { invalidateSession } from './action';
import {
  checkAuthAction, fetchFavoritesAction, fetchOfferAction, fetchOffersAction, loginAction, logoutAction,
  postReviewAction, toggleFavoriteAction, updateFavoriteAction,
} from './api-actions';
import { getFavoriteUpdateError, getIsFavorite } from './selectors';

vi.mock('@/services/token', () => ({ saveToken: vi.fn(), dropToken: vi.fn() }));

const CREDENTIALS = { email: MOCK_USER.email, password: 'a1' };

beforeEach(() => vi.clearAllMocks());

describe('offers requests', () => {
  it('fetches offers and rejects a response with invalid entries', async () => {
    const { store, apiMock } = makeTestStore();
    const offer = makeOffer();
    apiMock.onGet(ApiRoute.Offers).replyOnce(StatusCodes.OK, [offer])
      .onGet(ApiRoute.Offers).reply(StatusCodes.OK, [null]);

    const offers = await store.dispatch(fetchOffersAction()).unwrap();
    expect(offers).toEqual([separateFavoriteStatus(offer).offer]);
    expect(offers[0]).not.toHaveProperty('isFavorite');
    await expect(store.dispatch(fetchOffersAction()).unwrap()).rejects.toMatchObject({ message: 'Invalid offers response' });
    expect(store.getState().offers.offersStatus).toBe(RequestStatus.Error);
  });

  it('loads the offer, its neighbors and comments using the offer ID', async () => {
    const { store, apiMock } = makeTestStore();
    const offer = makeDetailedOffer();
    const nearbyOffers = [makeOffer({ id: 'next-door' })];
    const comments = [makeReview()];
    const offerPath = `${ApiRoute.Offers}/${offer.id}`;
    apiMock.onGet(offerPath).reply(StatusCodes.OK, offer);
    apiMock.onGet(`${offerPath}/${ApiRoute.Nearby}`).reply(StatusCodes.OK, nearbyOffers);
    apiMock.onGet(`${ApiRoute.Comments}/${offer.id}`).reply(StatusCodes.OK, comments);

    await expect(store.dispatch(fetchOfferAction(offer.id)).unwrap()).resolves.toEqual({
      offer: separateFavoriteStatus(offer).offer,
      nearbyOffers: nearbyOffers.map((nearbyOffer) => separateFavoriteStatus(nearbyOffer).offer),
      comments,
    });
  });

  it('distinguishes a missing offer from a network failure', async () => {
    const { store, apiMock } = makeTestStore();
    apiMock.onGet(`${ApiRoute.Offers}/missing`).reply(StatusCodes.NOT_FOUND);
    apiMock.onGet(`${ApiRoute.Offers}/offline`).networkError();

    await expect(store.dispatch(fetchOfferAction('missing')).unwrap()).rejects.toBe(StatusCodes.NOT_FOUND);
    await expect(store.dispatch(fetchOfferAction('offline')).unwrap()).rejects.toMatchObject({ message: 'Network Error' });
  });

  it('preserves the main offer if a secondary endpoint fails', async () => {
    const { store, apiMock } = makeTestStore();
    const offer = makeDetailedOffer();
    const comments = [makeReview()];
    const offerPath = `${ApiRoute.Offers}/${offer.id}`;
    apiMock.onGet(offerPath).reply(StatusCodes.OK, offer);
    apiMock.onGet(`${offerPath}/${ApiRoute.Nearby}`).networkError();
    apiMock.onGet(`${ApiRoute.Comments}/${offer.id}`).reply(StatusCodes.OK, comments);

    await expect(store.dispatch(fetchOfferAction(offer.id)).unwrap()).resolves.toEqual({
      offer: separateFavoriteStatus(offer).offer, nearbyOffers: null, comments,
    });
  });

  it('rejects invalid details and reports a malformed comments response separately', async () => {
    const { store, apiMock } = makeTestStore();
    const offer = makeDetailedOffer();
    const offerPath = `${ApiRoute.Offers}/${offer.id}`;
    apiMock.onGet(offerPath).replyOnce(StatusCodes.OK, { ...offer, images: null })
      .onGet(offerPath).reply(StatusCodes.OK, offer);
    apiMock.onGet(`${offerPath}/${ApiRoute.Nearby}`).reply(StatusCodes.OK, []);
    apiMock.onGet(`${ApiRoute.Comments}/${offer.id}`).reply(StatusCodes.OK, [null]);

    await expect(store.dispatch(fetchOfferAction(offer.id)).unwrap()).rejects.toMatchObject({ message: 'Invalid offer response' });
    await expect(store.dispatch(fetchOfferAction(offer.id)).unwrap()).resolves.toEqual({
      offer: separateFavoriteStatus(offer).offer, nearbyOffers: [], comments: null,
    });
  });
});

describe('session requests', () => {
  it('checks a session and returns user data without the token', async () => {
    const { store, apiMock } = makeTestStore();
    apiMock.onGet(ApiRoute.Login).replyOnce(StatusCodes.OK, MOCK_AUTH)
      .onGet(ApiRoute.Login).reply(StatusCodes.UNAUTHORIZED);

    await expect(store.dispatch(checkAuthAction()).unwrap()).resolves.toEqual(MOCK_USER);
    expect(saveToken).toHaveBeenCalledWith(MOCK_AUTH.token);
    expect(checkAuthAction.rejected.match(await store.dispatch(checkAuthAction()))).toBe(true);
    expect(saveToken).toHaveBeenCalledTimes(1);
  });

  it('sends credentials, saves the token on success and reports invalid credentials', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState() });
    apiMock.onPost(ApiRoute.Login, CREDENTIALS).replyOnce(StatusCodes.BAD_REQUEST)
      .onPost(ApiRoute.Login, CREDENTIALS).reply(StatusCodes.OK, MOCK_AUTH);

    await expect(store.dispatch(loginAction(CREDENTIALS)).unwrap()).rejects.toMatch(/valid email/);
    await expect(store.dispatch(loginAction(CREDENTIALS)).unwrap()).resolves.toMatchObject({ email: CREDENTIALS.email });
    expect(saveToken).toHaveBeenCalledWith(MOCK_AUTH.token);
    expect(saveToken).toHaveBeenCalledTimes(1);
  });

  it('clears the token and private data when the logout request fails', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
    apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, [makeOffer({ isFavorite: true })]);
    apiMock.onDelete(ApiRoute.Logout).networkError();
    await store.dispatch(fetchFavoritesAction());

    await expect(store.dispatch(logoutAction()).unwrap()).rejects.toBe(ErrorMessage.SignOut);
    expect(dropToken).toHaveBeenCalledTimes(1);
    expect(store.getState().user).toMatchObject({
      authorizationStatus: AuthorizationStatus.NoAuth, user: null, sessionError: ErrorMessage.SignOut,
    });
    expect(store.getState().favorites.items).toEqual([]);
  });

  it('waits for logout before starting another session after the token is rejected', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
    apiMock.onDelete(ApiRoute.Logout).reply(StatusCodes.NO_CONTENT);
    apiMock.onPost(ApiRoute.Login, CREDENTIALS).reply(StatusCodes.OK, MOCK_AUTH);

    const logoutRequest = store.dispatch(logoutAction());
    store.dispatch(invalidateSession());

    await expect(store.dispatch(loginAction(CREDENTIALS)).unwrap()).rejects.toMatchObject({ name: 'ConditionError' });
    expect(apiMock.history.post).toHaveLength(0);
    await expect(logoutRequest.unwrap()).resolves.toBeUndefined();
    expect(dropToken).toHaveBeenCalledTimes(1);
    await expect(store.dispatch(loginAction(CREDENTIALS)).unwrap()).resolves.toEqual(MOCK_USER);
  });
});

describe('favorites and reviews requests', () => {
  it('loads favorites for an authorized user and skips the request for a guest', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
    const offer = makeOffer({ isFavorite: true });
    apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, [offer]);

    await expect(store.dispatch(fetchFavoritesAction()).unwrap()).resolves.toEqual([separateFavoriteStatus(offer).offer]);
    const guest = makeTestStore({ user: makeUserState() });
    expect(fetchFavoritesAction.rejected.match(await guest.store.dispatch(fetchFavoritesAction()))).toBe(true);
    expect(guest.apiMock.history.get).toHaveLength(0);
  });

  it.each([[true, FavoriteStatus.Add], [false, FavoriteStatus.Remove]])(
    'toggles the bookmark to %s based on its current status in the store',
    async (isFavorite, status) => {
      const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
      const offer = makeOffer({ isFavorite });
      apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, isFavorite ? [] : [{ ...offer, isFavorite: true }]);
      await store.dispatch(fetchFavoritesAction());
      apiMock.onPost(`${ApiRoute.Favorite}/${offer.id}/${status}`).reply(StatusCodes.OK, offer);

      await expect(store.dispatch(toggleFavoriteAction(offer.id)).unwrap()).resolves.toEqual(offer);
    }
  );

  it.each([[true, FavoriteStatus.Add], [false, FavoriteStatus.Remove]])(
    'keeps the confirmed bookmark status %s without an error when the update response is lost',
    async (isFavorite, status) => {
      const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
      const savedOffer = makeOffer({ isFavorite: true });
      apiMock.onGet(ApiRoute.Favorite).replyOnce(StatusCodes.OK, isFavorite ? [] : [savedOffer])
        .onGet(ApiRoute.Favorite).reply(StatusCodes.OK, isFavorite ? [savedOffer] : []);
      apiMock.onPost(`${ApiRoute.Favorite}/${savedOffer.id}/${status}`).networkError();
      await store.dispatch(fetchFavoritesAction());

      await store.dispatch(updateFavoriteAction({ offerId: savedOffer.id, isFavorite }));

      expect(getIsFavorite(store.getState(), savedOffer.id)).toBe(isFavorite);
      expect(getFavoriteUpdateError(store.getState())).toBeNull();
    }
  );

  it('reports an unconfirmed update until reloading confirms it', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
    const offer = makeOffer({ isFavorite: true });
    apiMock.onPost(`${ApiRoute.Favorite}/${offer.id}/${FavoriteStatus.Add}`).networkError();
    apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, []);
    await store.dispatch(fetchFavoritesAction());

    await expect(store.dispatch(updateFavoriteAction({ offerId: offer.id, isFavorite: true })).unwrap()).rejects.toBe(ErrorMessage.Bookmark);
    expect(apiMock.history.get).toHaveLength(2);
    expect(getFavoriteUpdateError(store.getState())).toBe(ErrorMessage.Bookmark);

    apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, [offer]);
    await store.dispatch(fetchFavoritesAction());

    expect(getIsFavorite(store.getState(), offer.id)).toBe(true);
    expect(getFavoriteUpdateError(store.getState())).toBeNull();
  });

  it('sends a review without the offer ID in its body and reports errors', async () => {
    const offer = makeDetailedOffer();
    const { id } = offer;
    const { store, apiMock } = makeTestStore({
      user: makeUserState(AuthorizationStatus.Auth),
      ...makeOfferPageState({ offer, nearbyOffers: [], comments: [] }),
    });
    const review = makeReview();
    const data = { rating: review.rating, comment: review.comment };
    apiMock.onPost(`${ApiRoute.Comments}/${id}`, data).replyOnce(StatusCodes.CREATED, review)
      .onPost(`${ApiRoute.Comments}/${id}`, data).networkError();

    await expect(store.dispatch(postReviewAction({ offerId: id, ...data })).unwrap()).resolves.toEqual(review);
    await expect(store.dispatch(postReviewAction({ offerId: id, ...data })).unwrap()).rejects.toMatch(/Could not submit/);
  });
});
