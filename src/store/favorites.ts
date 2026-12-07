import { createReducer } from '@reduxjs/toolkit';

import { ErrorMessage, RequestStatus } from '@/const';
import type { Offer, OfferResponse } from '@/types/offer';
import type { RequestState } from '@/types/request-status';
import { separateFavoriteStatus } from '@/utils/separate-favorite-status';
import { invalidateSession } from './action';
import { checkAuthAction, fetchFavoritesAction, isLogoutComplete, loginAction, updateFavoriteAction } from './api-actions';

interface FavoriteUpdateError {
  offerId: Offer['id'];
  isFavorite: boolean;
  message: string;
}

interface FavoritesState {
  items: Offer[];
  status: RequestState;
  requestId: string | null;
  pendingById: Partial<Record<Offer['id'], string>>;
  changesDuringLoad: Record<Offer['id'], OfferResponse>;
  updateError: FavoriteUpdateError | null;
}

const INITIAL_STATE: FavoritesState = {
  items: [],
  status: RequestStatus.Idle,
  requestId: null,
  pendingById: {},
  changesDuringLoad: {},
  updateError: null,
};

const matchesFavoriteStatus = (offers: Offer[], offerId: Offer['id'], isFavorite: boolean) => (
  offers.some((offer) => offer.id === offerId) === isFavorite
);

const applyFavoriteUpdate = (items: Offer[], response: OfferResponse) => {
  const { offer, isFavorite } = separateFavoriteStatus(response);
  const index = items.findIndex((item) => item.id === offer.id);

  if (isFavorite) {
    if (index === -1) {
      items.push(offer);
    } else {
      items[index] = offer;
    }
  } else if (index !== -1) {
    items.splice(index, 1);
  }
};

export const favorites = createReducer(INITIAL_STATE, (builder) => {
  builder
    .addCase(invalidateSession, () => INITIAL_STATE)
    .addCase(checkAuthAction.rejected, () => INITIAL_STATE)
    .addCase(loginAction.fulfilled, () => INITIAL_STATE)
    .addCase(fetchFavoritesAction.pending, (state, action) => {
      state.requestId = action.meta.requestId;
      state.status = RequestStatus.Loading;
      state.changesDuringLoad = {};
    })
    .addCase(fetchFavoritesAction.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) {
        return;
      }

      const items = [...action.payload];
      for (const offer of Object.values(state.changesDuringLoad)) {
        applyFavoriteUpdate(items, offer);
      }
      const { updateError } = state;
      if (updateError && matchesFavoriteStatus(items, updateError.offerId, updateError.isFavorite)) {
        state.updateError = null;
      }
      state.items = items;
      state.status = RequestStatus.Success;
      state.requestId = null;
      state.changesDuringLoad = {};
    })
    .addCase(fetchFavoritesAction.rejected, (state, action) => {
      if (state.requestId === action.meta.requestId) {
        state.status = RequestStatus.Error;
        state.requestId = null;
        state.changesDuringLoad = {};
      }
    })
    .addCase(updateFavoriteAction.pending, (state, action) => {
      state.pendingById[action.meta.arg.offerId] = action.meta.requestId;
      state.updateError = null;
    })
    .addCase(updateFavoriteAction.fulfilled, (state, action) => {
      const { offerId } = action.meta.arg;
      if (state.pendingById[offerId] !== action.meta.requestId) {
        return;
      }

      delete state.pendingById[offerId];
      applyFavoriteUpdate(state.items, action.payload);
      if (state.requestId) {
        state.changesDuringLoad[offerId] = action.payload;
      }
    })
    .addCase(updateFavoriteAction.rejected, (state, action) => {
      const { offerId, isFavorite } = action.meta.arg;
      if (state.pendingById[offerId] === action.meta.requestId) {
        delete state.pendingById[offerId];
        if (state.status !== RequestStatus.Success || !matchesFavoriteStatus(state.items, offerId, isFavorite)) {
          state.updateError = { offerId, isFavorite, message: action.payload ?? ErrorMessage.Bookmark };
        }
      }
    })
    .addMatcher(isLogoutComplete, () => INITIAL_STATE);
});
