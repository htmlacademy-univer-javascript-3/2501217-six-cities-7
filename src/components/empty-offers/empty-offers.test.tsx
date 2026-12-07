import { render, screen } from '@testing-library/react';

import { EmptyOffers } from './empty-offers';

it('explains that the selected city has no offers', () => {
  render(<EmptyOffers city="Hamburg" />);

  expect(screen.getByText('No places to stay available')).toBeInTheDocument();
  expect(screen.getByText(/available at the moment in Hamburg/)).toBeInTheDocument();
});
