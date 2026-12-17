import { OfferRequestStatus } from '@/const';
import { makeDetailedOffer, makeReview } from '@/utils/mocks';
import { clearOffer } from './action';
import { fetchOfferAction } from './api-actions';
import { reducer } from './reducer';

it('updates offer and review state together without changing independent slices', () => {
  const offer = makeDetailedOffer();
  const comments = [makeReview()];
  const requestId = 'offer-request';
  const pendingState = reducer(undefined, fetchOfferAction.pending(requestId, offer.id));
  const loadedState = reducer(pendingState, fetchOfferAction.fulfilled({ offer, comments, nearbyOffers: [] }, requestId, offer.id));
  const cleared = reducer(loadedState, clearOffer());

  expect(loadedState.offer.status).toBe(OfferRequestStatus.Success);
  expect(loadedState.reviews.comments).toEqual(comments);
  expect(cleared.offer.status).toBe(OfferRequestStatus.Idle);
  expect(cleared.reviews).toMatchObject({ comments: [], hasLoadError: false, submitRequestId: null });
  expect(cleared.offers).toBe(pendingState.offers);
  expect(cleared.user).toBe(pendingState.user);
});
