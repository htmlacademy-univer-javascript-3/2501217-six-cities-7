import { render, screen } from '@testing-library/react';

import { Spinner } from './spinner';

it('announces the default and custom loading messages', () => {
  const { rerender } = render(<Spinner />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading offers...');

  rerender(<Spinner message="Checking authorization..." />);
  expect(screen.getByRole('status')).toHaveTextContent('Checking authorization...');
});
