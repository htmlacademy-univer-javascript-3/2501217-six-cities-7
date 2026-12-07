import { createReducer } from '@reduxjs/toolkit';

import { ErrorMessage } from '@/const';
import type { Review } from '@/types/offer';
import { clearOffer, invalidateSession } from './action';
import { fetchOfferAction, isLogoutComplete, postReviewAction } from './api-actions';

interface ReviewsState {
  offerRequestId: string | null;
  comments: Review[];
  hasLoadError: boolean;
  submitRequestId: string | null;
  submitError: string | null;
}

const INITIAL_STATE: ReviewsState = {
  offerRequestId: null,
  comments: [],
  hasLoadError: false,
  submitRequestId: null,
  submitError: null,
};

export const reviews = createReducer(INITIAL_STATE, (builder) => {
  builder
    .addCase(clearOffer, () => INITIAL_STATE)
    .addCase(invalidateSession, (state) => {
      state.submitRequestId = null;
      state.submitError = null;
    })
    .addCase(fetchOfferAction.pending, (_state, action) => ({
      ...INITIAL_STATE,
      offerRequestId: action.meta.requestId,
    }))
    .addCase(fetchOfferAction.fulfilled, (state, action) => {
      if (state.offerRequestId === action.meta.requestId) {
        const { comments } = action.payload;
        state.comments = comments ?? [];
        state.hasLoadError = comments === null;
        state.offerRequestId = null;
      }
    })
    .addCase(fetchOfferAction.rejected, (state, action) => {
      if (state.offerRequestId === action.meta.requestId) {
        state.offerRequestId = null;
      }
    })
    .addCase(postReviewAction.pending, (state, action) => {
      state.submitRequestId = action.meta.requestId;
      state.submitError = null;
    })
    .addCase(postReviewAction.fulfilled, (state, action) => {
      if (state.submitRequestId === action.meta.requestId) {
        state.comments.unshift(action.payload);
        state.submitRequestId = null;
      }
    })
    .addCase(postReviewAction.rejected, (state, action) => {
      if (state.submitRequestId === action.meta.requestId) {
        state.submitRequestId = null;
        state.submitError = action.payload ?? ErrorMessage.Review;
      }
    })
    .addMatcher(isLogoutComplete, (state) => {
      state.submitRequestId = null;
      state.submitError = null;
    });
});
