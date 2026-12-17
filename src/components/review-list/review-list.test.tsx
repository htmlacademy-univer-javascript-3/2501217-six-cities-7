import { render, screen } from '@testing-library/react';

import { MAX_REVIEWS_COUNT } from '@/const';
import { makeReview } from '@/utils/mocks';
import { ReviewList } from './review-list';

it('shows the total and renders only the newest reviews in descending order', () => {
  const reviews = Array.from({ length: MAX_REVIEWS_COUNT + 1 }, (_, index) => makeReview({
    id: String(index),
    comment: `Review ${index}`,
    date: new Date(Date.UTC(2020, index, 15)).toISOString(),
  }));

  render(<ReviewList reviews={reviews} />);

  expect(screen.getByRole('heading', { name: /Reviews · 11/ })).toBeInTheDocument();
  const entries = screen.getAllByRole('listitem');
  expect(entries).toHaveLength(MAX_REVIEWS_COUNT);
  expect(entries[0]).toHaveTextContent(reviews[MAX_REVIEWS_COUNT].comment);
  expect(entries[MAX_REVIEWS_COUNT - 1]).toHaveTextContent(reviews[1].comment);
  expect(screen.queryByText(reviews[0].comment)).not.toBeInTheDocument();
});
