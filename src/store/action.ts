import { createAction } from '@reduxjs/toolkit';

import type { AuthorizationState } from '@/types/auth';
import type { City } from '@/types/offer';

export const changeCity = createAction<City['name']>('offers/changeCity');

export const requireAuthorization = createAction<AuthorizationState>('user/requireAuthorization');

export const clearOffer = createAction('offer/clearOffer');
