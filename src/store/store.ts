import { configureStore } from '@reduxjs/toolkit';

import { createApi, setUnauthorizedHandler } from '@/services/api';
import { invalidateSession } from './action';
import { reducer } from './reducer';

const api = createApi();

export const store = configureStore({
  reducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({
    thunk: {
      extraArgument: api,
    },
  }),
});

setUnauthorizedHandler(api, () => {
  store.dispatch(invalidateSession());
});

export type State = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
