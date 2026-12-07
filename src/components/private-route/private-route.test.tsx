import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';

import { AppRoute, AuthorizationStatus } from '@/const';
import type { AuthorizationState } from '@/types/auth';
import { makeTestStore, makeUserState, renderWithProviders } from '@/utils/mock-component';
import { PrivateRoute } from './private-route';

const renderPrivateRoute = (authorizationStatus: AuthorizationState) => {
  const { store } = makeTestStore({ user: makeUserState(authorizationStatus) });
  return renderWithProviders(
    <Routes>
      <Route path={AppRoute.Login} element={<h1>Login screen</h1>} />
      <Route path={AppRoute.Favorites} element={<PrivateRoute><h1>Private content</h1></PrivateRoute>} />
    </Routes>,
    { store, route: AppRoute.Favorites }
  );
};

describe('PrivateRoute', () => {
  it('waits for the session check', () => {
    renderPrivateRoute(AuthorizationStatus.Unknown);
    expect(screen.getByRole('status')).toHaveTextContent('Checking authorization...');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('redirects guests to login', async () => {
    renderPrivateRoute(AuthorizationStatus.NoAuth);
    expect(await screen.findByRole('heading', { name: 'Login screen' })).toBeInTheDocument();
    expect(screen.queryByText('Private content')).not.toBeInTheDocument();
  });

  it('shows private content for an authenticated user', () => {
    renderPrivateRoute(AuthorizationStatus.Auth);
    expect(screen.getByRole('heading', { name: 'Private content' })).toBeInTheDocument();
  });
});
