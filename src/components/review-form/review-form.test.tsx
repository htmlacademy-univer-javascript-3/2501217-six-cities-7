import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';

import { ApiRoute, AuthorizationStatus, ReviewLength, ReviewRating } from '@/const';
import { makeOfferPageState, makeTestStore, makeUserState, renderWithProviders } from '@/utils/mock-component';
import { makeDetailedOffer, makeReview } from '@/utils/mocks';
import { ReviewForm } from './review-form';

const OFFER_ID = 'paris-studio';

describe('ReviewForm', () => {
  it('requires a valid length and rating, disables controls while sending and resets on success', async () => {
    const { store, apiMock } = makeTestStore({
      user: makeUserState(AuthorizationStatus.Auth),
      ...makeOfferPageState({ offer: makeDetailedOffer({ id: OFFER_ID }), nearbyOffers: [], comments: [] }),
    });
    const review = makeReview({ rating: ReviewRating.Perfect, comment: `${'a'.repeat(ReviewLength.Min - 1)} ` });
    let finishRequest: () => void = () => {
      throw new Error('Review request did not start');
    };
    apiMock.onPost(`${ApiRoute.Comments}/${OFFER_ID}`, { comment: review.comment, rating: review.rating }).reply(() => new Promise<[number, typeof review]>((resolve) => {
      finishRequest = () => resolve([StatusCodes.CREATED, review]);
    }));
    renderWithProviders(<ReviewForm offerId={OFFER_ID} />, { store });
    const textarea = screen.getByRole('textbox', { name: 'Your review' });
    const submit = screen.getByRole('button', { name: 'Submit' });
    const rating = screen.getByRole('radio', { name: '5 stars' });

    expect(submit).toBeDisabled();
    await userEvent.click(rating);
    await userEvent.type(textarea, 'a'.repeat(ReviewLength.Min - 1));
    expect(submit).toBeDisabled();
    await userEvent.clear(textarea);
    await userEvent.type(textarea, review.comment);
    expect(submit).toBeEnabled();

    await userEvent.click(submit);
    expect(submit).toBeDisabled();
    expect(textarea).toBeDisabled();
    expect(rating).toBeDisabled();
    finishRequest();

    await waitFor(() => expect(textarea).toHaveValue(''));
    expect(rating).not.toBeChecked();
    expect(submit).toBeDisabled();
    expect(apiMock.history.post).toHaveLength(1);
  });
});
