import { StatusCodes } from 'http-status-codes';

import { OfferRequestStatus } from '@/const';
import { makeDetailedOffer, makeOffer } from '@/utils/mocks';
import { clearOffer } from './action';
import { fetchOfferAction } from './api-actions';
import { offer } from './offer';

const OFFER_ID = 'paris-studio';
const REQUEST_ID = 'offer-request';

describe('offer reducer', () => {
  it('keeps the offer and its neighbors from the active request', () => {
    const pending = offer(undefined, fetchOfferAction.pending(REQUEST_ID, OFFER_ID));
    const data = { offer: makeDetailedOffer(), nearbyOffers: [makeOffer({ id: 'neighbor' })], comments: [] };

    expect(pending).toMatchObject({ status: OfferRequestStatus.Loading, requestedOfferId: OFFER_ID });
    expect(offer(pending, fetchOfferAction.fulfilled(data, 'stale', OFFER_ID))).toBe(pending);
    expect(offer(pending, fetchOfferAction.fulfilled(data, REQUEST_ID, OFFER_ID))).toMatchObject({
      offer: data.offer, nearbyOffers: data.nearbyOffers, status: OfferRequestStatus.Success,
    });
  });

  it.each([
    [StatusCodes.NOT_FOUND, OfferRequestStatus.NotFound],
    [undefined, OfferRequestStatus.Error],
  ] as const)('handles request failure with payload %s', (payload, status) => {
    const pending = offer(undefined, fetchOfferAction.pending(REQUEST_ID, OFFER_ID));
    const failed = offer(pending, fetchOfferAction.rejected(new Error('Request failed'), REQUEST_ID, OFFER_ID, payload));

    expect(failed.status).toBe(status);
    expect(offer(failed, clearOffer())).toMatchObject({
      offer: null, nearbyOffers: null, requestedOfferId: null, status: OfferRequestStatus.Idle,
    });
  });
});
