import { createReducer } from '@reduxjs/toolkit';

import { AuthorizationStatus, ErrorMessage, RequestStatus } from '@/const';
import type { AuthorizationState, UserData } from '@/types/auth';
import type { RequestState } from '@/types/request-status';
import { invalidateSession } from './action';
import { checkAuthAction, loginAction, logoutAction } from './api-actions';

interface UserState {
  authorizationStatus: AuthorizationState;
  user: UserData | null;
  loginStatus: RequestState;
  logoutStatus: RequestState;
  error: string | null;
  sessionError: string | null;
}

const INITIAL_STATE: UserState = {
  authorizationStatus: AuthorizationStatus.Unknown,
  user: null,
  loginStatus: RequestStatus.Idle,
  logoutStatus: RequestStatus.Idle,
  error: null,
  sessionError: null,
};

export const user = createReducer(INITIAL_STATE, (builder) => {
  builder
    .addCase(invalidateSession, (state) => {
      state.authorizationStatus = AuthorizationStatus.NoAuth;
      state.user = null;
      state.error = null;
      state.sessionError = ErrorMessage.SessionInvalid;
    })
    .addCase(checkAuthAction.fulfilled, (state, action) => {
      state.authorizationStatus = AuthorizationStatus.Auth;
      state.user = action.payload;
    })
    .addCase(checkAuthAction.pending, (state) => {
      state.sessionError = null;
    })
    .addCase(checkAuthAction.rejected, (state, action) => {
      state.authorizationStatus = AuthorizationStatus.NoAuth;
      state.user = null;
      state.error = null;
      state.sessionError = action.payload ?? state.sessionError;
    })
    .addCase(loginAction.pending, (state) => {
      state.loginStatus = RequestStatus.Loading;
      state.error = null;
    })
    .addCase(loginAction.fulfilled, (state, action) => {
      state.authorizationStatus = AuthorizationStatus.Auth;
      state.user = action.payload;
      state.loginStatus = RequestStatus.Success;
      state.sessionError = null;
    })
    .addCase(loginAction.rejected, (state, action) => {
      state.loginStatus = RequestStatus.Error;
      state.error = action.payload ?? ErrorMessage.SignIn;
    })
    .addCase(logoutAction.pending, (state) => {
      state.logoutStatus = RequestStatus.Loading;
      state.error = null;
    })
    .addCase(logoutAction.fulfilled, (state) => {
      state.authorizationStatus = AuthorizationStatus.NoAuth;
      state.user = null;
      state.logoutStatus = RequestStatus.Success;
      state.sessionError = null;
    })
    .addCase(logoutAction.rejected, (state, action) => {
      state.logoutStatus = RequestStatus.Error;
      if (state.authorizationStatus === AuthorizationStatus.Auth) {
        state.error = action.payload ?? ErrorMessage.SignOut;
      }
    });
});
