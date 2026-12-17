import { ReviewRating } from '@/const';
import { makeDetailedOffer, makeReview } from '@/utils/mocks';
import { clearOffer } from './action';
import { fetchOfferAction, postReviewAction } from './api-actions';
import { reviews } from './reviews';

const OFFER = makeDetailedOffer();
const REVIEW = makeReview();
const REQUEST_ID = 'offer-request';
const REVIEW_REQUEST = { offerId: OFFER.id, comment: REVIEW.comment, rating: ReviewRating.Perfect };

const loadReviews = () => {
  const pendingState = reviews(undefined, fetchOfferAction.pending(REQUEST_ID, OFFER.id));
  return reviews(pendingState, fetchOfferAction.fulfilled({
    offer: OFFER, nearbyOffers: [], comments: [REVIEW],
  }, REQUEST_ID, OFFER.id));
};

describe('reviews reducer', () => {
  it('loads the comments for the selected offer and clears them when leaving', () => {
    const loadedState = loadReviews();
    expect(loadedState).toMatchObject({ comments: [REVIEW], submitRequestId: null });
    expect(reviews(loadedState, clearOffer())).toMatchObject({ comments: [], hasLoadError: false, submitError: null });
  });

  it('tracks the form submission and prepends the saved review', () => {
    const nextReview = makeReview({ id: 'review-two' });
    const pendingState = reviews(loadReviews(), postReviewAction.pending(REQUEST_ID, REVIEW_REQUEST));

    expect(pendingState.submitRequestId).toBe(REQUEST_ID);
    expect(reviews(pendingState, postReviewAction.fulfilled(nextReview, REQUEST_ID, REVIEW_REQUEST))).toMatchObject({
      comments: [nextReview, REVIEW], submitRequestId: null,
    });
    expect(reviews(pendingState, postReviewAction.rejected(null, REQUEST_ID, REVIEW_REQUEST, 'Offline'))).toMatchObject({
      comments: [REVIEW], submitRequestId: null, submitError: 'Offline',
    });
  });

  it('ignores a review response for a different offer', () => {
    const loadedState = loadReviews();
    const previousRequest = { ...REVIEW_REQUEST, offerId: 'old-offer' };

    expect(reviews(loadedState, postReviewAction.fulfilled(REVIEW, REQUEST_ID, previousRequest))).toBe(loadedState);
  });

  it('ignores a late submission after returning to the same offer', () => {
    const pendingState = reviews(loadReviews(), postReviewAction.pending(REQUEST_ID, REVIEW_REQUEST));
    const reopenedState = loadReviews();

    expect(reviews(pendingState, clearOffer()).submitRequestId).toBeNull();
    expect(reviews(reopenedState, postReviewAction.fulfilled(REVIEW, REQUEST_ID, REVIEW_REQUEST))).toBe(reopenedState);
  });
});
