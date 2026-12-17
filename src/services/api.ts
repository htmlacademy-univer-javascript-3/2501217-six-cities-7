import axios from 'axios';
import type { AxiosInstance } from 'axios';
import { StatusCodes } from 'http-status-codes';

import { dropToken, getToken } from './token';

const BACKEND_URL = 'https://14.design.htmlacademy.pro/six-cities';
const REQUEST_TIMEOUT = 5000;
const TOKEN_HEADER = 'X-Token';

export const createApi = (): AxiosInstance => {
  const api = axios.create({
    baseURL: BACKEND_URL,
    timeout: REQUEST_TIMEOUT,
  });

  api.interceptors.request.use((config) => {
    const token = getToken();

    if (token) {
      config.headers.set(TOKEN_HEADER, token);
    }

    return config;
  });

  return api;
};

export const setUnauthorizedHandler = (api: AxiosInstance, onUnauthorized: () => void): void => {
  api.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === StatusCodes.UNAUTHORIZED) {
        const requestToken: unknown = error.config?.headers[TOKEN_HEADER];

        if (requestToken && requestToken === getToken()) {
          dropToken();
          onUnauthorized();
        }
      }

      return Promise.reject(error);
    }
  );
};
