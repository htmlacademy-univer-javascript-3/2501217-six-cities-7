import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { Route, Routes } from 'react-router-dom';

import { ApiRoute, AppRoute, AuthorizationStatus, BookmarkVariant, FavoriteStatus } from '@/const';
import { fetchFavoritesAction } from '@/store/api-actions';
import { makeTestStore, makeUserState, renderWithProviders } from '@/utils/mock-component';
import { makeOffer } from '@/utils/mocks';
import { BookmarkButton } from './bookmark-button';

describe('BookmarkButton', () => {
  it('routes a guest to login when the bookmark is clicked', async () => {
    renderWithProviders(
      <Routes>
        <Route path={AppRoute.Main} element={<BookmarkButton offerId="sample" variant={BookmarkVariant.Offer} />} />
        <Route path={AppRoute.Login} element={<h1>Login screen</h1>} />
      </Routes>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Add to bookmarks' }));
    expect(await screen.findByRole('heading', { name: 'Login screen' })).toBeInTheDocument();
  });

  it('toggles the bookmark and reflects the result in its accessible state', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
    const offer = makeOffer();
    apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, []);
    apiMock.onPost(`${ApiRoute.Favorite}/${offer.id}/${FavoriteStatus.Add}`).reply(StatusCodes.OK, { ...offer, isFavorite: true });
    apiMock.onPost(`${ApiRoute.Favorite}/${offer.id}/${FavoriteStatus.Remove}`).reply(StatusCodes.OK, offer);
    await store.dispatch(fetchFavoritesAction());

    renderWithProviders(<BookmarkButton offerId={offer.id} variant={BookmarkVariant.Card} />, { store });

    await userEvent.click(screen.getByRole('button', { name: 'Add to bookmarks' }));
    const savedBookmarkButton = await screen.findByRole('button', { name: 'Remove from bookmarks' });
    expect(savedBookmarkButton).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(savedBookmarkButton);
    expect(await screen.findByRole('button', { name: 'Add to bookmarks' })).toHaveAttribute('aria-pressed', 'false');
  });
});
