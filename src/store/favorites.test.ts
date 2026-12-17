import { RequestStatus } from '@/const';
import { makeOffer } from '@/utils/mocks';
import { separateFavoriteStatus } from '@/utils/separate-favorite-status';
import { invalidateSession } from './action';
import { fetchFavoritesAction, updateFavoriteAction } from './api-actions';
import { favorites } from './favorites';

const REQUEST_ID = 'favorites-request';

describe('favorites reducer', () => {
  it('loads the list and clears it when the session ends', () => {
    const savedOffer = makeOffer({ isFavorite: true });
    const pendingState = favorites(undefined, fetchFavoritesAction.pending(REQUEST_ID, undefined));
    const loadedState = favorites(pendingState, fetchFavoritesAction.fulfilled([savedOffer], REQUEST_ID, undefined));

    expect(pendingState.status).toBe(RequestStatus.Loading);
    expect(loadedState).toMatchObject({ status: RequestStatus.Success, items: [savedOffer], requestId: null });
    expect(favorites(loadedState, invalidateSession())).toMatchObject({
      status: RequestStatus.Idle, items: [],
    });
  });

  it('keeps a confirmed bookmark change when a concurrent list request returns old data', () => {
    const savedOffer = makeOffer({ isFavorite: true });
    const remove = { offerId: savedOffer.id, isFavorite: false };
    const pendingState = favorites(undefined, fetchFavoritesAction.pending(REQUEST_ID, undefined));
    const updatingState = favorites(pendingState, updateFavoriteAction.pending('remove', remove));
    const updatedState = favorites(updatingState, updateFavoriteAction.fulfilled({ ...savedOffer, isFavorite: false }, 'remove', remove));

    expect(updatingState.pendingById[savedOffer.id]).toBe('remove');
    expect(updatedState.pendingById[savedOffer.id]).toBeUndefined();
    expect(favorites(updatedState, fetchFavoritesAction.fulfilled([savedOffer], REQUEST_ID, undefined)).items).toEqual([]);
  });

  it('adds a confirmed bookmark and reports an error on a rejected update', () => {
    const savedOffer = makeOffer({ isFavorite: true });
    const add = { offerId: savedOffer.id, isFavorite: true };
    const pendingState = favorites(undefined, updateFavoriteAction.pending(REQUEST_ID, add));

    expect(favorites(pendingState, updateFavoriteAction.fulfilled(savedOffer, REQUEST_ID, add)).items).toEqual([
      separateFavoriteStatus(savedOffer).offer,
    ]);
    expect(favorites(pendingState, updateFavoriteAction.rejected(null, REQUEST_ID, add, 'Offline'))).toMatchObject({
      updateError: { ...add, message: 'Offline' }, pendingById: {}, items: [],
    });
  });

  it('ignores stale requests and exits loading when the active request fails', () => {
    const pendingState = favorites(undefined, fetchFavoritesAction.pending(REQUEST_ID, undefined));
    expect(favorites(pendingState, fetchFavoritesAction.rejected(new Error('Offline'), 'stale', undefined))).toBe(pendingState);
    expect(favorites(pendingState, fetchFavoritesAction.rejected(new Error('Offline'), REQUEST_ID, undefined))).toMatchObject({
      status: RequestStatus.Error, requestId: null,
    });
  });
});
