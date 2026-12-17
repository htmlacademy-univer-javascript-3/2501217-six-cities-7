import { ReviewRating } from '@/const';
import type { Review } from '@/types/offer';
import { getRatingWidth } from '@/utils/get-rating-width';

interface ReviewItemProps {
  review: Review;
}

const REVIEW_DATE_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const ReviewItem = ({ review }: ReviewItemProps) => {
  const formattedDate = REVIEW_DATE_FORMAT.format(new Date(review.date));

  return (
    <li className="reviews__item">
      <div className="reviews__user user">
        <div className="reviews__avatar-wrapper user__avatar-wrapper">
          <img className="reviews__avatar user__avatar" src={review.user.avatarUrl} width="54" height="54" alt={review.user.name} />
        </div>
        <span className="reviews__user-name">
          {review.user.name}
        </span>
      </div>
      <div className="reviews__info">
        <div className="reviews__rating rating">
          <div className="reviews__stars rating__stars">
            <span style={{ width: getRatingWidth(review.rating) }} />
            <span className="visually-hidden">
              Rating {review.rating} out of {ReviewRating.Perfect}
            </span>
          </div>
        </div>
        <p className="reviews__text">
          {review.comment}
        </p>
        <time className="reviews__time" dateTime={review.date}>
          {formattedDate}
        </time>
      </div>
    </li>
  );
};
