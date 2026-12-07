import { configureStore } from '@reduxjs/toolkit';
import { render } from '@testing-library/react';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import type { PropsWithChildren, ReactElement } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';

import { AppRoute, AuthorizationStatus } from '@/const';
import { fetchOfferAction } from '@/store/api-actions';
import type { State } from '@/store/store';
import { reducer } from '@/store/reducer';
import type { AuthorizationState } from '@/types/auth';
import type { OfferPageData } from '@/types/offer';
import { MOCK_USER } from './mocks';

export const makeTestStore = (preloadedState?: Partial<State>) => {
  const api = axios.create();
  const apiMock = new MockAdapter(api);
  const store = configureStore({
    reducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware({
      thunk: { extraArgument: api },
    }),
  });

  return { store, apiMock };
};

export const makeUserState = (authorizationStatus: AuthorizationState = AuthorizationStatus.NoAuth): State['user'] => ({
  ...reducer(undefined, { type: 'test/initialize' }).user,
  authorizationStatus,
  user: authorizationStatus === AuthorizationStatus.Auth ? MOCK_USER : null,
});

export const makeOfferPageState = (data: OfferPageData) => {
  const requestId = 'offer-request';
  const { id } = data.offer;
  const pendingState = reducer(undefined, fetchOfferAction.pending(requestId, id));
  const { offer, reviews } = reducer(pendingState, fetchOfferAction.fulfilled(data, requestId, id));

  return { offer, reviews };
};

interface RenderOptions {
  store?: ReturnType<typeof makeTestStore>['store'];
  route?: string;
}

export const renderWithProviders = (component: ReactElement, {
  store = makeTestStore({ user: makeUserState() }).store,
  route = AppRoute.Main,
}: RenderOptions = {}) => {
  const Wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
    </Provider>
  );

  return { ...render(component, { wrapper: Wrapper }), store };
};
