import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCodes } from 'http-status-codes';
import { useLocation } from 'react-router-dom';

import { ApiRoute, AppRoute, AuthorizationStatus, ErrorMessage } from '@/const';
import type { AuthorizationState } from '@/types/auth';
import { makeTestStore, makeUserState, renderWithProviders } from '@/utils/mock-component';
import { makeDetailedOffer, MOCK_AUTH } from '@/utils/mocks';
import { App } from './app';

const Location = () => <output aria-label="Current path">{useLocation().pathname}</output>;

const renderRoute = (route: string, authorizationStatus: AuthorizationState) => {
  const { store, apiMock } = makeTestStore({ user: makeUserState(authorizationStatus) });
  const offer = makeDetailedOffer();

  apiMock.onGet(ApiRoute.Login).reply(
    authorizationStatus === AuthorizationStatus.Auth ? StatusCodes.OK : StatusCodes.UNAUTHORIZED,
    MOCK_AUTH
  );
  apiMock.onGet(ApiRoute.Offers).reply(StatusCodes.OK, []);
  apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, []);
  apiMock.onGet(`${ApiRoute.Offers}/${offer.id}`).reply(StatusCodes.OK, offer);
  apiMock.onGet(`${ApiRoute.Offers}/${offer.id}/nearby`).reply(StatusCodes.OK, []);
  apiMock.onGet(`${ApiRoute.Comments}/${offer.id}`).reply(StatusCodes.OK, []);
  apiMock.onGet(`${ApiRoute.Offers}/missing`).reply(StatusCodes.NOT_FOUND);
  renderWithProviders(<><Location /><App /></>, { store, route });
};

vi.mock('@/components/map/map', () => ({ OffersMap: () => <div /> }));
vi.mock('@/services/token', () => ({ saveToken: vi.fn(), dropToken: vi.fn() }));

describe('App routing', () => {
  it('waits for the session check before redirecting a guest from Favorites', async () => {
    const { store, apiMock } = makeTestStore();
    apiMock.onGet(ApiRoute.Login).reply(StatusCodes.UNAUTHORIZED);
    renderWithProviders(<App />, { store, route: AppRoute.Favorites });

    expect(screen.getByRole('status')).toHaveTextContent('Checking authorization...');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it.each([
    [AppRoute.Main, AuthorizationStatus.NoAuth, 'Cities', AppRoute.Main],
    [AppRoute.Login, AuthorizationStatus.NoAuth, 'Sign in', AppRoute.Login],
    [AppRoute.Favorites, AuthorizationStatus.NoAuth, 'Sign in', AppRoute.Login],
    [AppRoute.Favorites, AuthorizationStatus.Auth, 'Favorites (empty)', AppRoute.Favorites],
    [AppRoute.Login, AuthorizationStatus.Auth, 'Cities', AppRoute.Main],
    ['/unknown-route', AuthorizationStatus.NoAuth, 'Page not found', AppRoute.NotFound],
    ['/offer/missing', AuthorizationStatus.NoAuth, 'Page not found', AppRoute.NotFound],
    ['/offer/paris-studio', AuthorizationStatus.NoAuth, 'Paris studio', '/offer/paris-studio'],
  ])('handles %s for %s', async (route, authorizationStatus, heading, expectedPath) => {
    renderRoute(route, authorizationStatus);

    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Current path').textContent).toBe(expectedPath));
  });

  it('redirects from Favorites and explains a failed server sign-out', async () => {
    const { store, apiMock } = makeTestStore();
    apiMock.onGet(ApiRoute.Login).reply(StatusCodes.OK, MOCK_AUTH);
    apiMock.onGet(ApiRoute.Favorite).reply(StatusCodes.OK, []);
    apiMock.onDelete(ApiRoute.Logout).networkError();
    renderWithProviders(<><Location /><App /></>, { store, route: AppRoute.Favorites });

    await userEvent.click(await screen.findByRole('button', { name: 'Log Out' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Current path')).toHaveTextContent(AppRoute.Login);
    expect(screen.getByRole('alert')).toHaveTextContent(ErrorMessage.SignOut);
  });
});
