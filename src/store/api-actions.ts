import { createAsyncThunk, isAnyOf } from '@reduxjs/toolkit';
import axios from 'axios';
import type { AxiosInstance } from 'axios';
import { StatusCodes } from 'http-status-codes';

import { ApiRoute, AuthorizationStatus, ErrorMessage, FavoriteStatus, RequestStatus } from '@/const';
import { dropToken, saveToken } from '@/services/token';
import type { AppDispatch, State } from '@/store/store';
import type { AuthData, UserData } from '@/types/auth';
import type { Offer, OfferPageData, OfferResponse, Review, ReviewData } from '@/types/offer';
import { isAuthInfo } from '@/utils/is-auth-info';
import { separateFavoriteStatus } from '@/utils/separate-favorite-status';
import { isDetailedOffer, isOffer, isOfferList, isReview, isReviewList } from '@/utils/validate-offer-data';
import {
  getAuthorizationStatus, getCanPostReview, getFavoritesStatus, getFavoriteUpdateRequestId,
  getIsFavorite, getIsLoginLoading, getIsLogoutLoading, getOffersStatus,
} from './selectors';

interface ThunkConfig {
  extra: AxiosInstance;
  rejectValue: string;
}

type StoreThunkConfig = ThunkConfig & { state: State };
type OfferThunkConfig = { extra: AxiosInstance; rejectValue: StatusCodes.NOT_FOUND };

interface FavoriteUpdate {
  offerId: Offer['id'];
  isFavorite: boolean;
}

interface FavoritesRequest {
  refresh: boolean;
}

export const fetchFavoritesAction = createAsyncThunk<Offer[], FavoritesRequest | undefined, StoreThunkConfig>(
  'favorites/fetchFavorites',
  async (_argument, { extra: api }) => {
    const { data } = await api.get<unknown>(ApiRoute.Favorite);

    if (!isOfferList(data)) {
      throw new Error('Invalid favorites response');
    }

    return data.map((offer) => separateFavoriteStatus(offer).offer);
  },
  {
    condition: (request, { getState }) => {
      const state = getState();
      return getAuthorizationStatus(state) === AuthorizationStatus.Auth &&
        (request?.refresh || getFavoritesStatus(state) !== RequestStatus.Loading);
    },
  }
);

export const updateFavoriteAction = createAsyncThunk<OfferResponse, FavoriteUpdate, StoreThunkConfig>(
  'favorites/updateFavorite',
  async ({ offerId, isFavorite }, { dispatch, extra: api, getState, rejectWithValue, requestId }) => {
    try {
      const status = isFavorite ? FavoriteStatus.Add : FavoriteStatus.Remove;
      const { data } = await api.post<unknown>(`${ApiRoute.Favorite}/${encodeURIComponent(offerId)}/${status}`);

      if (!isOffer(data) || data.id !== offerId || data.isFavorite !== isFavorite) {
        throw new Error('Invalid favorite response');
      }

      return data;
    } catch {
      if (getFavoriteUpdateRequestId(getState(), offerId) === requestId) {
        await dispatch(fetchFavoritesAction({ refresh: true }));
      }
      return rejectWithValue(ErrorMessage.Bookmark);
    }
  },
  {
    condition: ({ offerId }, { getState }) => {
      const state = getState();
      return getAuthorizationStatus(state) === AuthorizationStatus.Auth &&
        getFavoritesStatus(state) === RequestStatus.Success && !getFavoriteUpdateRequestId(state, offerId);
    },
  }
);

export const toggleFavoriteAction = (offerId: Offer['id']) => (dispatch: AppDispatch, getState: () => State) => {
  const isFavorite = getIsFavorite(getState(), offerId);
  return dispatch(updateFavoriteAction({ offerId, isFavorite: !isFavorite }));
};

export const fetchOffersAction = createAsyncThunk<Offer[], undefined, StoreThunkConfig>(
  'offers/fetchOffers',
  async (_argument, { extra: api }) => {
    const { data } = await api.get<unknown>(ApiRoute.Offers);

    if (!isOfferList(data)) {
      throw new Error('Invalid offers response');
    }

    return data.map((offer) => separateFavoriteStatus(offer).offer);
  },
  { condition: (_argument, { getState }) => getOffersStatus(getState()) !== RequestStatus.Loading }
);

export const checkAuthAction = createAsyncThunk<UserData, undefined, ThunkConfig>(
  'user/checkAuth',
  async (_argument, { extra: api, rejectWithValue }) => {
    try {
      const { data } = await api.get<unknown>(ApiRoute.Login);

      if (!isAuthInfo(data)) {
        throw new Error('Invalid authorization response');
      }

      const { token, ...user } = data;
      saveToken(token);

      return user;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === StatusCodes.UNAUTHORIZED) {
        throw error;
      }

      return rejectWithValue(ErrorMessage.Session);
    }
  }
);

export const loginAction = createAsyncThunk<UserData, AuthData, StoreThunkConfig>(
  'user/login',
  async (authData, { extra: api, rejectWithValue }) => {
    try {
      const { data } = await api.post<unknown>(ApiRoute.Login, authData);

      if (!isAuthInfo(data)) {
        throw new Error('Invalid authorization response');
      }

      const { token, ...user } = data;
      saveToken(token);

      return user;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === StatusCodes.BAD_REQUEST) {
        return rejectWithValue(ErrorMessage.Credentials);
      }

      return rejectWithValue(ErrorMessage.SignIn);
    }
  },
  {
    condition: (_argument, { getState }) => {
      const state = getState();
      return getAuthorizationStatus(state) === AuthorizationStatus.NoAuth && !getIsLoginLoading(state) && !getIsLogoutLoading(state);
    },
  }
);

export const logoutAction = createAsyncThunk<void, undefined, StoreThunkConfig>(
  'user/logout',
  async (_argument, { extra: api, rejectWithValue }) => {
    try {
      await api.delete(ApiRoute.Logout);
    } catch (error) {
      if (!axios.isAxiosError(error) || error.response?.status !== StatusCodes.UNAUTHORIZED) {
        return rejectWithValue(ErrorMessage.SignOut);
      }
    } finally {
      dropToken();
    }
  },
  {
    condition: (_argument, { getState }) => {
      const state = getState();
      return getAuthorizationStatus(state) === AuthorizationStatus.Auth && !getIsLogoutLoading(state);
    },
  }
);

export const isLogoutComplete = isAnyOf(logoutAction.fulfilled, logoutAction.rejected);

export const fetchOfferAction = createAsyncThunk<OfferPageData, Offer['id'], OfferThunkConfig>(
  'offer/fetchOffer',
  async (offerId, { extra: api, rejectWithValue, signal }) => {
    try {
      const encodedOfferId = encodeURIComponent(offerId);
      const offerPath = `${ApiRoute.Offers}/${encodedOfferId}`;
      const { data: offer } = await api.get<unknown>(offerPath, { signal });

      if (!isDetailedOffer(offer) || offer.id !== offerId) {
        throw new Error('Invalid offer response');
      }

      const [nearbyOffersResult, commentsResult] = await Promise.allSettled([
        api.get<unknown>(`${offerPath}/${ApiRoute.Nearby}`, { signal }),
        api.get<unknown>(`${ApiRoute.Comments}/${encodedOfferId}`, { signal }),
      ]);
      const nearbyOffers = nearbyOffersResult.status === 'fulfilled' ? nearbyOffersResult.value.data : null;
      const comments = commentsResult.status === 'fulfilled' ? commentsResult.value.data : null;

      return {
        offer: separateFavoriteStatus(offer).offer,
        nearbyOffers: isOfferList(nearbyOffers) ? nearbyOffers.map((nearbyOffer) => separateFavoriteStatus(nearbyOffer).offer) : null,
        comments: isReviewList(comments) ? comments : null,
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === StatusCodes.NOT_FOUND) {
        return rejectWithValue(StatusCodes.NOT_FOUND);
      }

      throw error;
    }
  }
);

export const postReviewAction = createAsyncThunk<Review, ReviewData, StoreThunkConfig>(
  'reviews/postReview',
  async ({ offerId, comment, rating }, { extra: api, rejectWithValue }) => {
    try {
      const { data } = await api.post<unknown>(`${ApiRoute.Comments}/${encodeURIComponent(offerId)}`, { comment, rating });

      if (!isReview(data)) {
        throw new Error('Invalid review response');
      }

      return data;
    } catch {
      return rejectWithValue(ErrorMessage.Review);
    }
  },
  { condition: ({ offerId }, { getState }) => getCanPostReview(getState(), offerId) }
);
