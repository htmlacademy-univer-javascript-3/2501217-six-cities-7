import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';

import { AppRoute, ApiRoute, AuthorizationStatus } from '@/const';
import { fetchFavoritesAction } from '@/store/api-actions';
import { makeTestStore, makeUserState, renderWithProviders } from '@/utils/mock-component';
import { makeOffer, MOCK_USER } from '@/utils/mocks';
import { Header } from './header';

vi.mock('@/services/token', () => ({ dropToken: vi.fn() }));

describe('Header', () => {
  it('links guests to login and the main page', () => {
    renderWithProviders(<Header />);

    expect(screen.getByRole('link', { name: '6 cities logo' })).toHaveAttribute('href', AppRoute.Main);
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', AppRoute.Login);
  });

  it('shows the saved count and ends the session from the logout button', async () => {
    const { store, apiMock } = makeTestStore({ user: makeUserState(AuthorizationStatus.Auth) });
    const offer = makeOffer({ isFavorite: true });
    const profileName = new RegExp(MOCK_USER.email.replace('.', '\\.'));

    apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, [offer]);
    apiMock.onDelete(ApiRoute.Logout).reply(StatusCodes.NO_CONTENT);
    await store.dispatch(fetchFavoritesAction());
    renderWithProviders(<Header />, { store });

    expect(screen.getByRole('link', { name: profileName })).toHaveTextContent('1');
    expect(screen.getByRole('link', { name: profileName })).toHaveAttribute('href', AppRoute.Favorites);
    await userEvent.click(screen.getByRole('button', { name: 'Log Out' }));

    await waitFor(() => expect(store.getState().user.authorizationStatus).toBe(AuthorizationStatus.NoAuth));
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
  });
});
