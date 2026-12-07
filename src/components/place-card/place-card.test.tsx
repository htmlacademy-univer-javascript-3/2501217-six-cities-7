import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '@/utils/mock-component';
import { makeOffer } from '@/utils/mocks';
import { PlaceCard } from './place-card';

describe('PlaceCard', () => {
  it.each([[3.1, '60%'], [4.5, '100%']])('renders the listing and rounds a rating of %s', (rating, width) => {
    const offer = makeOffer({ rating });
    const { container } = renderWithProviders(<PlaceCard offer={offer} />);

    expect(screen.getByRole('img', { name: offer.title })).toHaveAttribute('src', offer.previewImage);
    expect(within(screen.getByRole('heading', { name: offer.title })).getByRole('link')).toHaveAttribute('href', `/offer/${offer.id}`);
    expect(screen.getByText('Premium')).toBeInTheDocument();
    expect(screen.getByText(`€${offer.price}`)).toBeInTheDocument();
    expect(screen.getByText(offer.type)).toBeInTheDocument();
    expect(container.querySelector('.rating__stars span')).toHaveStyle({ width });
  });

  it('reports pointer entry and exit', async () => {
    const offer = makeOffer({ isPremium: false });
    const onActiveOfferChange = vi.fn();
    renderWithProviders(<PlaceCard offer={offer} onActiveOfferChange={onActiveOfferChange} />);

    expect(screen.queryByText('Premium')).not.toBeInTheDocument();
    await userEvent.hover(screen.getByRole('article'));
    expect(onActiveOfferChange).toHaveBeenLastCalledWith(offer.id);
    await userEvent.unhover(screen.getByRole('article'));
    expect(onActiveOfferChange).toHaveBeenLastCalledWith(null);
  });
});
