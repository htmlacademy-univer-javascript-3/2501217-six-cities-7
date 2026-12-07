import { screen } from '@testing-library/react';

import { renderWithProviders } from '@/utils/mock-component';
import { makeOffer } from '@/utils/mocks';
import { OfferList } from './offer-list';

it('renders one card per offer in the supplied order', () => {
  const offers = [makeOffer(), makeOffer({ id: 'canal-room', title: 'Canal room' })];
  renderWithProviders(<OfferList offers={offers} className="places__list" />);

  expect(screen.getAllByRole('article')).toHaveLength(offers.length);
  expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual(offers.map(({ title }) => title));
});
