import MockAdapter from 'axios-mock-adapter';
import { StatusCodes } from 'http-status-codes';

import { ApiRoute } from '@/const';
import { createAPI, setUnauthorizedHandler } from './api';
import { dropToken, getToken, saveToken } from './token';

vi.mock('./token', () => {
  let token = '';

  return {
    getToken: () => token,
    saveToken: (value: string) => {
      token = value;
    },
    dropToken: () => {
      token = '';
    },
  };
});

const OLD_TOKEN = 'old-session';
const CURRENT_TOKEN = 'current-session';

afterEach(dropToken);

it('ends the session only when the rejected request carries the current token', async () => {
  const api = createAPI();
  const apiMock = new MockAdapter(api);
  const onUnauthorized = vi.fn();
  setUnauthorizedHandler(api, onUnauthorized);
  saveToken(OLD_TOKEN);

  apiMock.onGet(ApiRoute.Favorite).replyOnce(() => {
    saveToken(CURRENT_TOKEN);
    return [StatusCodes.UNAUTHORIZED];
  }).onGet(ApiRoute.Favorite).reply(StatusCodes.UNAUTHORIZED);

  await expect(api.get(ApiRoute.Favorite)).rejects.toMatchObject({ response: { status: StatusCodes.UNAUTHORIZED } });
  expect(onUnauthorized).not.toHaveBeenCalled();
  expect(getToken()).toBe(CURRENT_TOKEN);

  await expect(api.get(ApiRoute.Favorite)).rejects.toMatchObject({ response: { status: StatusCodes.UNAUTHORIZED } });
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
  expect(getToken()).toBe('');
});
