import { createReducer } from '@reduxjs/toolkit';

import { AuthorizationStatus, ErrorMessage } from '@/const';
import type { Offer, Review } from '@/types/offer';
import { clearOffer, requireAuthorization } from './action';
import { fetchOfferAction, logoutAction, postReviewAction } from './api-actions';

interface ReviewsState {
  offerId: Offer['id'] | null;
  offerRequestId: string | null;
  comments: Review[] | null;
  submitRequestId: string | null;
  submitError: string | null;
}

const INITIAL_STATE: ReviewsState = {
  offerId: null,
  offerRequestId: null,
  comments: null,
  submitRequestId: null,
  submitError: null,
};

export const reviews = createReducer(INITIAL_STATE, (builder) => {
  builder
    .addCase(clearOffer, () => INITIAL_STATE)
    .addCase(requireAuthorization, (state, action) => {
      if (action.payload !== AuthorizationStatus.Auth) {
        state.submitRequestId = null;
        state.submitError = null;
      }
    })
    .addCase(logoutAction.fulfilled, (state) => {
      state.submitRequestId = null;
      state.submitError = null;
    })
    .addCase(fetchOfferAction.pending, (_state, action) => ({
      ...INITIAL_STATE,
      offerRequestId: action.meta.requestId,
    }))
    .addCase(fetchOfferAction.fulfilled, (state, action) => {
      if (state.offerRequestId === action.meta.requestId) {
        state.offerId = action.payload.offer.id;
        state.comments = action.payload.comments;
        state.offerRequestId = null;
      }
    })
    .addCase(fetchOfferAction.rejected, (state, action) => {
      if (state.offerRequestId === action.meta.requestId) {
        state.offerRequestId = null;
      }
    })
    .addCase(postReviewAction.pending, (state, action) => {
      if (state.offerId === action.meta.arg.offerId) {
        state.submitRequestId = action.meta.requestId;
        state.submitError = null;
      }
    })
    .addCase(postReviewAction.fulfilled, (state, action) => {
      if (state.submitRequestId === action.meta.requestId) {
        state.comments?.unshift(action.payload);
        state.submitRequestId = null;
      }
    })
    .addCase(postReviewAction.rejected, (state, action) => {
      if (state.submitRequestId === action.meta.requestId) {
        state.submitRequestId = null;
        state.submitError = action.payload ?? ErrorMessage.Review;
      }
    });
});
