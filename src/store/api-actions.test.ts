import { StatusCodes } from 'http-status-codes';

import { ApiRoute, AuthorizationStatus, FavoriteStatus, RequestStatus } from '@/const';
import { dropToken, saveToken } from '@/services/token';
import { makeOfferPageState, makeTestStore, makeUserState } from '@/utils/mock-component';
import { makeDetailedOffer, makeOffer, makeReview, MOCK_AUTH, MOCK_USER } from '@/utils/mocks';
import { invalidateSession } from './action';
import {
  checkAuthAction, fetchFavoritesAction, fetchOfferAction, fetchOffersAction, loginAction, logoutAction,
  postReviewAction, updateFavoriteAction,
} from './api-actions';

vi.mock('@/services/token', () => ({ saveToken: vi.fn(), dropToken: vi.fn() }));

const CREDENTIALS = { email: MOCK_USER.email, password: 'a1' };

beforeEach(() => vi.clearAllMocks());

describe('offers requests', () => {
  it('fetches offers and rejects a response with invalid entries', async () => {
    const { store, apiMock } = makeTestStore();
    const offer = makeOffer();
    apiMock.onGet(ApiRoute.Offers).replyOnce(StatusCodes.OK, [offer])
      .onGet(ApiRoute.Offers).reply(StatusCodes.OK, [null]);

    await expect(store.dispatch(fetchOffersAction()).unwrap()).resolves.toEqual([offer]);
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

    await expect(store.dispatch(fetchOfferAction(offer.id)).unwrap()).resolves.toEqual({ offer, nearbyOffers, comments });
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
      offer, nearbyOffers: null, comments,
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
      offer, nearbyOffers: [], comments: null,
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

  it('keeps the session on network failure and clears it on a successful logout', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
    apiMock.onDelete(ApiRoute.Logout).networkErrorOnce()
      .onDelete(ApiRoute.Logout).reply(StatusCodes.NO_CONTENT);

    await expect(store.dispatch(logoutAction()).unwrap()).rejects.toMatch(/Could not sign out/);
    expect(dropToken).not.toHaveBeenCalled();
    await expect(store.dispatch(logoutAction()).unwrap()).resolves.toBeUndefined();
    expect(dropToken).toHaveBeenCalledTimes(1);
  });

  it('waits for logout before starting another session after the token is rejected', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
    apiMock.onDelete(ApiRoute.Logout).reply(StatusCodes.NO_CONTENT);
    apiMock.onPost(ApiRoute.Login, CREDENTIALS).reply(StatusCodes.OK, MOCK_AUTH);

    const logoutRequest = store.dispatch(logoutAction());
    store.dispatch(invalidateSession());

    await expect(store.dispatch(loginAction(CREDENTIALS)).unwrap()).rejects.toMatchObject({ name: 'ConditionError' });
    expect(apiMock.history.post).toHaveLength(0);
    await logoutRequest;
    await expect(store.dispatch(loginAction(CREDENTIALS)).unwrap()).resolves.toEqual(MOCK_USER);
  });
});

describe('favorites and reviews requests', () => {
  it('loads favorites for an authorized user and skips the request for a guest', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
    const offer = makeOffer({ isFavorite: true });
    apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, [offer]);

    await expect(store.dispatch(fetchFavoritesAction()).unwrap()).resolves.toEqual([offer]);
    const guest = makeTestStore({ user: makeUserState() });
    expect(fetchFavoritesAction.rejected.match(await guest.store.dispatch(fetchFavoritesAction()))).toBe(true);
    expect(guest.apiMock.history.get).toHaveLength(0);
  });

  it.each([[true, FavoriteStatus.Add], [false, FavoriteStatus.Remove]])(
    'updates the bookmark to %s using the corresponding API status',
    async (isFavorite, status) => {
      const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
      const offer = makeOffer({ isFavorite });
      apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, []);
      await store.dispatch(fetchFavoritesAction());
      apiMock.onPost(`${ApiRoute.Favorite}/${offer.id}/${status}`).reply(StatusCodes.OK, offer);

      await expect(store.dispatch(updateFavoriteAction({ offerId: offer.id, isFavorite })).unwrap()).resolves.toEqual(offer);
    }
  );

  it('reloads bookmarks when the server cannot confirm an update', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
    const offer = makeOffer();
    apiMock.onPost(`${ApiRoute.Favorite}/${offer.id}/${FavoriteStatus.Add}`).networkError();
    apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, []);
    await store.dispatch(fetchFavoritesAction());

    await expect(store.dispatch(updateFavoriteAction({ offerId: offer.id, isFavorite: true })).unwrap()).rejects.toMatch(/Could not update/);
    expect(apiMock.history.get).toHaveLength(2);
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
