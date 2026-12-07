import { memo } from 'react';

import { ReviewItem } from '@/components/review-item/review-item';
import { MAX_REVIEWS_COUNT } from '@/const';
import type { Review } from '@/types/offer';

interface ReviewListProps {
  reviews: Review[];
  hasTotal?: boolean;
}

const ReviewListView = ({ reviews, hasTotal = true }: ReviewListProps) => {
  const visibleReviews = [...reviews]
    .sort((firstReview, secondReview) => Date.parse(secondReview.date) - Date.parse(firstReview.date))
    .slice(0, MAX_REVIEWS_COUNT);

  return (
    <>
      <h2 className="reviews__title">
        Reviews{hasTotal && <> &middot; <span className="reviews__amount">{reviews.length}</span></>}
      </h2>
      <ul className="reviews__list">
        {visibleReviews.map((review) => (
          <ReviewItem key={review.id} review={review} />
        ))}
      </ul>
    </>
  );
};

export const ReviewList = memo(ReviewListView);
