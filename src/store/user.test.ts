import { AuthorizationStatus, ErrorMessage, RequestStatus } from '@/const';
import { MOCK_USER } from '@/utils/mocks';
import { invalidateSession } from './action';
import { checkAuthAction, loginAction, logoutAction } from './api-actions';
import { user } from './user';

const REQUEST_ID = 'auth-request';
const CREDENTIALS = { email: MOCK_USER.email, password: 'a1' };

describe('user reducer', () => {
  it('starts with unknown authorization and handles a successful session check', () => {
    const initial = user(undefined, { type: 'test/initialize' });
    expect(initial).toMatchObject({ authorizationStatus: AuthorizationStatus.Unknown, user: null });
    expect(user(initial, checkAuthAction.fulfilled(MOCK_USER, REQUEST_ID, undefined))).toMatchObject({
      authorizationStatus: AuthorizationStatus.Auth, user: MOCK_USER,
    });
    expect(user(initial, checkAuthAction.rejected(new Error('Unauthorized'), REQUEST_ID, undefined))).toMatchObject({
      authorizationStatus: AuthorizationStatus.NoAuth, user: null,
    });
  });

  it('tracks login progress and reports a failed attempt', () => {
    const pendingState = user(undefined, loginAction.pending(REQUEST_ID, CREDENTIALS));
    const message = 'Invalid credentials';

    expect(pendingState).toMatchObject({ loginStatus: RequestStatus.Loading, error: null });
    expect(user(pendingState, loginAction.rejected(null, REQUEST_ID, CREDENTIALS, message))).toMatchObject({
      loginStatus: RequestStatus.Error, error: message,
    });
    expect(user(pendingState, loginAction.fulfilled(MOCK_USER, REQUEST_ID, CREDENTIALS))).toMatchObject({
      authorizationStatus: AuthorizationStatus.Auth, user: MOCK_USER, loginStatus: RequestStatus.Success,
    });
  });

  it('tracks logout and clears the user on logout or session invalidation', () => {
    const authorizedState = user(undefined, checkAuthAction.fulfilled(MOCK_USER, REQUEST_ID, undefined));
    const pendingState = user(authorizedState, logoutAction.pending(REQUEST_ID, undefined));

    expect(pendingState.logoutStatus).toBe(RequestStatus.Loading);
    expect(user(pendingState, logoutAction.rejected(null, REQUEST_ID, undefined, 'Offline'))).toMatchObject({
      authorizationStatus: AuthorizationStatus.NoAuth, user: null, logoutStatus: RequestStatus.Error, sessionError: 'Offline',
    });
    expect(user(pendingState, logoutAction.fulfilled(undefined, REQUEST_ID, undefined))).toMatchObject({
      authorizationStatus: AuthorizationStatus.NoAuth, user: null, logoutStatus: RequestStatus.Success,
    });
    expect(user(authorizedState, invalidateSession())).toMatchObject({
      authorizationStatus: AuthorizationStatus.NoAuth, user: null, sessionError: ErrorMessage.SessionInvalid,
    });
  });
});
