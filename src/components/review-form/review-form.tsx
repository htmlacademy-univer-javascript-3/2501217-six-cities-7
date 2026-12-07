import { Fragment, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import { ReviewLength, ReviewRating } from '@/const';
import { useAppDispatch, useAppSelector } from '@/hooks/use-store';
import { postReviewAction } from '@/store/api-actions';
import { getIsReviewSubmitting } from '@/store/selectors';
import type { Offer } from '@/types/offer';
import './review-form.css';

interface ReviewFormProps {
  offerId: Offer['id'];
}

const RATING_OPTIONS = [
  { rating: ReviewRating.Perfect, label: 'perfect' },
  { rating: ReviewRating.Good, label: 'good' },
  { rating: ReviewRating.NotBad, label: 'not bad' },
  { rating: ReviewRating.Badly, label: 'badly' },
  { rating: ReviewRating.Terribly, label: 'terribly' },
] as const;

const EMPTY_REVIEW = { comment: '', rating: '' };
const REVIEW_HELP_ID = 'review-help';

export const ReviewForm = ({ offerId }: ReviewFormProps) => {
  const dispatch = useAppDispatch();
  const isSubmitting = useAppSelector(getIsReviewSubmitting);
  const [review, setReview] = useState(EMPTY_REVIEW);
  const isMountedRef = useRef(false);
  const selectedRating = Number(review.rating);
  const isRatingInRange = selectedRating >= ReviewRating.Terribly && selectedRating <= ReviewRating.Perfect;
  const comment = review.comment.trim();
  const isValid = comment.length >= ReviewLength.Min && comment.length <= ReviewLength.Max && isRatingInRange;

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleRatingChange = (evt: ChangeEvent<HTMLInputElement>) => {
    const { value } = evt.currentTarget;
    setReview((current) => ({ ...current, rating: value }));
  };

  const handleCommentChange = (evt: ChangeEvent<HTMLTextAreaElement>) => {
    const { value } = evt.currentTarget;
    setReview((current) => ({ ...current, comment: value }));
  };

  const handleFormSubmit = (evt: FormEvent<HTMLFormElement>) => {
    evt.preventDefault();

    if (!isValid || isSubmitting) {
      return;
    }

    dispatch(postReviewAction({ offerId, comment, rating: selectedRating })).then((action) => {
      if (isMountedRef.current && postReviewAction.fulfilled.match(action)) {
        setReview(EMPTY_REVIEW);
      }
    });
  };

  return (
    <form className="reviews__form form" onSubmit={handleFormSubmit} aria-busy={isSubmitting}>
      <label className="reviews__label form__label" htmlFor="review">
        Your review
      </label>
      <div className="reviews__rating-form form__rating">
        {RATING_OPTIONS.map(({ rating, label }) => (
          <Fragment key={rating}>
            <input
              className="form__rating-input visually-hidden"
              name="rating"
              value={rating}
              id={`${rating}-stars`}
              type="radio"
              aria-label={`${rating} ${rating === ReviewRating.Terribly ? 'star' : 'stars'}`}
              checked={review.rating === String(rating)}
              onChange={handleRatingChange}
              disabled={isSubmitting}
            />
            <label htmlFor={`${rating}-stars`} className="reviews__rating-label form__rating-label" title={label}>
              <svg className="form__star-image" width="37" height="33" aria-hidden="true">
                <use href="#icon-star" />
              </svg>
            </label>
          </Fragment>
        ))}
      </div>
      <textarea
        className="reviews__textarea form__textarea"
        id="review"
        name="review"
        aria-describedby={REVIEW_HELP_ID}
        placeholder="Tell how was your stay"
        value={review.comment}
        onChange={handleCommentChange}
        minLength={ReviewLength.Min}
        maxLength={ReviewLength.Max}
        disabled={isSubmitting}
        required
      />
      <div className="reviews__button-wrapper">
        <p className="reviews__help" id={REVIEW_HELP_ID}>
          To submit review please make sure to set <span className="reviews__star">rating</span> and describe your stay with at least <b className="reviews__text-amount">{ReviewLength.Min} characters</b>.
        </p>
        <button className="reviews__submit form__submit button" type="submit" disabled={!isValid || isSubmitting}>
          Submit
        </button>
      </div>
    </form>
  );
};
