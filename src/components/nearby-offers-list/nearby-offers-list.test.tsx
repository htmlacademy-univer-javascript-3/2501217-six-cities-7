import { screen } from '@testing-library/react';

import { renderWithProviders } from '@/utils/mock-component';
import { makeOffer } from '@/utils/mocks';
import { NearbyOffersList } from './nearby-offers-list';

it('renders the neighborhood title and a card with the nearby layout', () => {
  const offer = makeOffer();
  renderWithProviders(<NearbyOffersList offers={[offer]} />);

  expect(screen.getByRole('heading', { name: 'Other places in the neighbourhood' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: offer.title })).toBeInTheDocument();
  expect(screen.getByRole('article')).toHaveClass('near-places__card');
});
