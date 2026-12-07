import { OfferRequestStatus } from '@/const';
import { makeDetailedOffer, makeReview } from '@/utils/mocks';
import { clearOffer } from './action';
import { fetchOfferAction } from './api-actions';
import { reducer } from './reducer';

it('updates offer and review state together without changing independent slices', () => {
  const offer = makeDetailedOffer();
  const comments = [makeReview()];
  const requestId = 'offer-request';
  const pending = reducer(undefined, fetchOfferAction.pending(requestId, offer.id));
  const loaded = reducer(pending, fetchOfferAction.fulfilled({ offer, comments, nearbyOffers: [] }, requestId, offer.id));
  const cleared = reducer(loaded, clearOffer());

  expect(loaded.offer.status).toBe(OfferRequestStatus.Success);
  expect(loaded.reviews.comments).toEqual(comments);
  expect(cleared.offer.status).toBe(OfferRequestStatus.Idle);
  expect(cleared.reviews).toMatchObject({ comments: [], hasLoadError: false, submitRequestId: null });
  expect(cleared.offers).toBe(pending.offers);
  expect(cleared.user).toBe(pending.user);
});
