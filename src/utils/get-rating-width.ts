import { RATING_PERCENTAGE_SCALE, ReviewRating } from '@/const';

const MIN_FILLED_STARS = 0;

export const getRatingWidth = (rating: number): string => {
  const stars = Math.min(ReviewRating.Perfect, Math.max(MIN_FILLED_STARS, Math.round(rating)));
  return `${(stars / ReviewRating.Perfect) * RATING_PERCENTAGE_SCALE}%`;
};
