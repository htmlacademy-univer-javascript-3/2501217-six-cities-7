import { screen } from '@testing-library/react';

import { AuthorizationStatus } from '@/const';
import { makeTestStore, makeUserState, renderWithProviders } from '@/utils/mock-component';
import { makeOffer, makeReview } from '@/utils/mocks';
import { OfferReviews } from './offer-reviews';

describe('OfferReviews', () => {
  it('renders public reviews and hides the form from guests', () => {
    const { id } = makeOffer();
    const comment = makeReview();
    const { store } = makeTestStore({
      user: makeUserState(),
      reviews: { comments: [comment], hasLoadError: false, offerRequestId: null, submitRequestId: null, submitError: null },
    });

    renderWithProviders(<OfferReviews offerId={id} />, { store });

    expect(screen.getByText(comment.comment)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Your review' })).not.toBeInTheDocument();
  });

  it('renders the form for an authorized user and displays a submission error', () => {
    const { id } = makeOffer();
    const { store } = makeTestStore({
      user: makeUserState(AuthorizationStatus.Auth),
      reviews: { comments: [], hasLoadError: false, offerRequestId: null, submitRequestId: null, submitError: 'Review failed' },
    });

    renderWithProviders(<OfferReviews offerId={id} />, { store });

    expect(screen.getByRole('textbox', { name: 'Your review' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Review failed');
  });
});
