import { createAction } from '@reduxjs/toolkit';

import type { CityName } from '@/types/offer';

export const changeCity = createAction<CityName>('offers/changeCity');

export const invalidateSession = createAction('user/invalidateSession');

export const clearOffer = createAction('offer/clearOffer');
