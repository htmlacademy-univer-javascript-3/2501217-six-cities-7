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
  const pending = reviews(undefined, fetchOfferAction.pending(REQUEST_ID, OFFER.id));
  return reviews(pending, fetchOfferAction.fulfilled({
    offer: OFFER, nearbyOffers: [], comments: [REVIEW],
  }, REQUEST_ID, OFFER.id));
};

describe('reviews reducer', () => {
  it('loads the comments for the selected offer and clears them when leaving', () => {
    const loaded = loadReviews();
    expect(loaded).toMatchObject({ comments: [REVIEW], submitRequestId: null });
    expect(reviews(loaded, clearOffer())).toMatchObject({ comments: [], hasLoadError: false, submitError: null });
  });

  it('tracks the form submission and prepends the saved review', () => {
    const nextReview = makeReview({ id: 'review-two' });
    const pending = reviews(loadReviews(), postReviewAction.pending(REQUEST_ID, REVIEW_REQUEST));

    expect(pending.submitRequestId).toBe(REQUEST_ID);
    expect(reviews(pending, postReviewAction.fulfilled(nextReview, REQUEST_ID, REVIEW_REQUEST))).toMatchObject({
      comments: [nextReview, REVIEW], submitRequestId: null,
    });
    expect(reviews(pending, postReviewAction.rejected(null, REQUEST_ID, REVIEW_REQUEST, 'Offline'))).toMatchObject({
      comments: [REVIEW], submitRequestId: null, submitError: 'Offline',
    });
  });

  it('ignores a review response for a different offer', () => {
    const loaded = loadReviews();
    const previousRequest = { ...REVIEW_REQUEST, offerId: 'old-offer' };

    expect(reviews(loaded, postReviewAction.fulfilled(REVIEW, REQUEST_ID, previousRequest))).toBe(loaded);
  });

  it('ignores a late submission after returning to the same offer', () => {
    const pending = reviews(loadReviews(), postReviewAction.pending(REQUEST_ID, REVIEW_REQUEST));
    const reopened = loadReviews();

    expect(reviews(pending, clearOffer()).submitRequestId).toBeNull();
    expect(reviews(reopened, postReviewAction.fulfilled(REVIEW, REQUEST_ID, REVIEW_REQUEST))).toBe(reopened);
  });
});
