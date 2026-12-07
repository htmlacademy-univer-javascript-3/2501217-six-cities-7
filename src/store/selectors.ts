import { createSelector } from '@reduxjs/toolkit';

import { AuthorizationStatus, RequestStatus } from '@/const';
import type { State } from '@/store/store';
import type { CityName, Offer } from '@/types/offer';

export const getCity = (state: State) => state.offers.city;
const getOffers = (state: State) => state.offers.offers;
export const getOffersStatus = (state: State) => state.offers.offersStatus;

export const getAuthorizationStatus = (state: State) => state.user.authorizationStatus;
export const getUser = (state: State) => state.user.user;
export const getIsLoginLoading = (state: State) => state.user.loginStatus === RequestStatus.Loading;
export const getIsLogoutLoading = (state: State) => state.user.logoutStatus === RequestStatus.Loading;
export const getAuthError = (state: State) => state.user.error;
export const getSessionError = (state: State) => state.user.sessionError;

export const getOffer = (state: State) => state.offer.offer;
export const getNearbyOffers = (state: State) => state.offer.nearbyOffers;
export const getOfferComments = (state: State) => state.reviews.comments;
export const getHasReviewLoadError = (state: State) => state.reviews.hasLoadError;
export const getRequestedOfferId = (state: State) => state.offer.requestedOfferId;
export const getOfferStatus = (state: State) => state.offer.status;
export const getIsReviewSubmitting = (state: State) => state.reviews.submitRequestId !== null;
export const getReviewError = (state: State) => state.reviews.submitError;
export const getCanPostReview = (state: State, offerId: Offer['id']) => (
  getAuthorizationStatus(state) === AuthorizationStatus.Auth && getOffer(state)?.id === offerId &&
  !getIsReviewSubmitting(state)
);

export const getFavoritesStatus = (state: State) => state.favorites.status;
export const getFavoriteUpdateError = (state: State) => state.favorites.updateError?.message ?? null;
export const getFavoriteUpdateRequestId = (state: State, offerId: Offer['id']) => state.favorites.pendingById[offerId];
const getFavoriteOffers = (state: State) => state.favorites.items;

const getFavoriteOfferIds = createSelector(
  [getFavoriteOffers],
  (offers) => new Set(offers.map((offer) => offer.id))
);

export const getIsFavorite = (state: State, offerId: Offer['id']) => getFavoriteOfferIds(state).has(offerId);

export const getFavoriteOfferCount = (state: State) => getFavoriteOffers(state).length;

export const getFavoriteOffersByCity = createSelector(
  [getFavoriteOffers],
  (offers) => {
    const offersByCity = new Map<CityName, Offer[]>();

    for (const offer of offers) {
      const city = offer.city.name;
      const cityOffers = offersByCity.get(city);

      if (cityOffers) {
        cityOffers.push(offer);
      } else {
        offersByCity.set(city, [offer]);
      }
    }

    return Array.from(offersByCity);
  }
);

export const getCityOffers = createSelector(
  [getOffers, getCity],
  (offers, city) => offers.filter((offer) => offer.city.name === city)
);
