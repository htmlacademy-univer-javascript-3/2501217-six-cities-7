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
    const pending = offers(offers(undefined, changeCity(city)), fetchOffersAction.pending(REQUEST_ID, undefined));
    const received = [makeOffer()];

    expect(pending.offersStatus).toBe(RequestStatus.Loading);
    expect(offers(pending, fetchOffersAction.fulfilled(received, REQUEST_ID, undefined))).toEqual({
      city, offers: received, offersStatus: RequestStatus.Success, requestId: null,
    });
  });

  it('ignores a stale response and records failure of the current request', () => {
    const pending = offers(undefined, fetchOffersAction.pending(REQUEST_ID, undefined));

    expect(offers(pending, fetchOffersAction.fulfilled([makeOffer()], 'stale', undefined))).toBe(pending);
    expect(offers(pending, fetchOffersAction.rejected(new Error('Offline'), REQUEST_ID, undefined))).toMatchObject({
      offersStatus: RequestStatus.Error, requestId: null,
    });
  });
});
