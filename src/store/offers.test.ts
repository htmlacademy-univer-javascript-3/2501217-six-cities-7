import { CITIES, RequestStatus } from '@/const';
import { makeOffer } from '@/utils/mocks';
import { changeCity } from './action';
import { fetchOffersAction } from './api-actions';
import { offers } from './offers';

const REQUEST_ID = 'offers-request';

describe('offers reducer', () => {
  it('starts on Paris with a list awaiting its first request', () => {
    expect(offers(undefined, { type: 'test/initialize' })).toEqual({
      city: CITIES[0],
      offers: [],
      offersStatus: RequestStatus.Idle,
      requestId: null,
    });
  });

  it('changes the selected city and stores the fetched offers', () => {
    const city = CITIES[1];
    const pendingState = offers(offers(undefined, changeCity(city)), fetchOffersAction.pending(REQUEST_ID, undefined));
    const receivedOffers = [makeOffer()];

    expect(pendingState.offersStatus).toBe(RequestStatus.Loading);
    expect(offers(pendingState, fetchOffersAction.fulfilled(receivedOffers, REQUEST_ID, undefined))).toEqual({
      city, offers: receivedOffers, offersStatus: RequestStatus.Success, requestId: null,
    });
  });

  it('ignores a stale response and records failure of the current request', () => {
    const pendingState = offers(undefined, fetchOffersAction.pending(REQUEST_ID, undefined));

    expect(offers(pendingState, fetchOffersAction.fulfilled([makeOffer()], 'stale', undefined))).toBe(pendingState);
    expect(offers(pendingState, fetchOffersAction.rejected(new Error('Offline'), REQUEST_ID, undefined))).toMatchObject({
      offersStatus: RequestStatus.Error, requestId: null,
    });
  });
});
