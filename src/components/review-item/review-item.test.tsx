import { render, screen } from '@testing-library/react';

import { makeReview } from '@/utils/mocks';
import { ReviewItem } from './review-item';

it('renders the author, review, formatted date and rounded stars', () => {
  const review = makeReview({ date: '2019-04-01T00:00:00.000Z' });
  const { container } = render(<ul><ReviewItem review={review} /></ul>);

  expect(screen.getByRole('img', { name: review.user.name })).toHaveAttribute('src', review.user.avatarUrl);
  expect(screen.getByText(review.user.name)).toBeInTheDocument();
  expect(screen.getByText(review.comment)).toBeInTheDocument();
  expect(screen.getByText('April 2019')).toHaveAttribute('datetime', review.date);
  expect(container.querySelector('.rating__stars span')).toHaveStyle({ width: '100%' });
});
