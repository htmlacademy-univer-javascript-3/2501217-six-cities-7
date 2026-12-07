import { useEffect, useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { AppRoute, BookmarkVariant, MAX_OFFER_IMAGES_COUNT, NEARBY_OFFERS_COUNT, OfferRequestStatus } from '@/const';
import { useAppDispatch, useAppSelector } from '@/hooks/use-store';
import { clearOffer } from '@/store/action';
import { fetchOfferAction } from '@/store/api-actions';
import { getNearbyOffers, getOffer, getOfferComments, getOfferStatus, getRequestedOfferId } from '@/store/selectors';
import { BookmarkButton } from '@/components/bookmark-button/bookmark-button';
import { Header } from '@/components/header/header';
import { OffersMap } from '@/components/map/map';
import { NearbyOffersList } from '@/components/nearby-offers-list/nearby-offers-list';
import { Spinner } from '@/components/spinner/spinner';
import { getRatingWidth } from '@/utils/get-rating-width';
import { OfferReviews } from './offer-reviews';
import './offer-page.css';

const SINGULAR_COUNT = 1;

export const OfferPage = () => {
  const { id: offerId } = useParams<'id'>();
  const dispatch = useAppDispatch();
  const offer = useAppSelector(getOffer);
  const allNearbyOffers = useAppSelector(getNearbyOffers);
  const comments = useAppSelector(getOfferComments);
  const nearbyOffers = useMemo(() => (
    allNearbyOffers?.filter(({ id }) => id !== offerId).slice(0, NEARBY_OFFERS_COUNT) ?? []
  ), [allNearbyOffers, offerId]);
  const mapOffers = useMemo(() => offer ? [...nearbyOffers, offer] : nearbyOffers, [nearbyOffers, offer]);
  const status = useAppSelector(getOfferStatus);
  const requestedOfferId = useAppSelector(getRequestedOfferId);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!offerId) {
      return;
    }

    const request = dispatch(fetchOfferAction(offerId));

    return () => {
      request.abort();
      dispatch(clearOffer());
    };
  }, [attempt, dispatch, offerId]);

  const handleOfferRetryClick = () => {
    setAttempt((previousAttempt) => previousAttempt + 1);
  };

  if (!offerId || (requestedOfferId === offerId && status === OfferRequestStatus.NotFound)) {
    return <Navigate to={AppRoute.NotFound} replace />;
  }

  if (requestedOfferId !== offerId || status === OfferRequestStatus.Loading) {
    return (
      <div className="page">
        <Header />
        <main className="page__main page__main--offer">
          <Spinner message="Loading offer..." />
        </main>
      </div>
    );
  }

  if (status === OfferRequestStatus.Error || !offer) {
    return (
      <div className="page">
        <Header />
        <main className="page__main page__main--offer container">
          <div role="alert">
            <p>Could not load the offer.</p>
            <button className="button" type="button" onClick={handleOfferRetryClick}>Try again</button>
          </div>
        </main>
      </div>
    );
  }

  const galleryImages = offer.images.slice(0, MAX_OFFER_IMAGES_COUNT);
  const imageOccurrences = new Map<string, number>();
  const hasSectionError = comments === null || allNearbyOffers === null;

  return (
    <div className="page">
      <Header />
      <main className="page__main page__main--offer">
        <section className="offer">
          <div className="offer__gallery-container container">
            <div className="offer__gallery">
              {galleryImages.map((image, index) => {
                const occurrence = (imageOccurrences.get(image) ?? 0) + 1;
                imageOccurrences.set(image, occurrence);

                return (
                  <div className="offer__image-wrapper" key={`${image}-${occurrence}`}>
                    <img className="offer__image" src={image} alt={`${offer.title}, photo ${index + 1}`} />
                  </div>
                );
              })}
            </div>
          </div>
          <div className="offer__container container">
            <div className="offer__wrapper">
              {offer.isPremium && (
                <div className="offer__mark">
                  <span>
                    Premium
                  </span>
                </div>
              )}
              <div className="offer__name-wrapper">
                <h1 className="offer__name">
                  {offer.title}
                </h1>
                <BookmarkButton offerId={offer.id} variant={BookmarkVariant.Offer} />
              </div>
              <div className="offer__rating rating">
                <div className="offer__stars rating__stars">
                  <span style={{ width: getRatingWidth(offer.rating) }} />
                  <span className="visually-hidden">
                    Rating
                  </span>
                </div>
                <span className="offer__rating-value rating__value">
                  {offer.rating}
                </span>
              </div>
              <ul className="offer__features">
                <li className="offer__feature offer__feature--entire">
                  {offer.type}
                </li>
                <li className="offer__feature offer__feature--bedrooms">
                  {offer.bedrooms} {offer.bedrooms === SINGULAR_COUNT ? 'Bedroom' : 'Bedrooms'}
                </li>
                <li className="offer__feature offer__feature--adults">
                  Max {offer.maxAdults} {offer.maxAdults === SINGULAR_COUNT ? 'adult' : 'adults'}
                </li>
              </ul>
              <div className="offer__price">
                <b className="offer__price-value">
                  &euro;{offer.price}
                </b>
                <span className="offer__price-text">
                  &nbsp;night
                </span>
              </div>
              <div className="offer__inside">
                <h2 className="offer__inside-title">
                  What&apos;s inside
                </h2>
                <ul className="offer__inside-list">
                  {Array.from(new Set(offer.goods), (good) => (
                    <li className="offer__inside-item" key={good}>
                      {good}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="offer__host">
                <h2 className="offer__host-title">
                  Meet the host
                </h2>
                <div className="offer__host-user user">
                  <div className={`offer__avatar-wrapper${offer.host.isPro ? ' offer__avatar-wrapper--pro' : ''} user__avatar-wrapper`}>
                    <img className="offer__avatar user__avatar" src={offer.host.avatarUrl} width="74" height="74" alt={offer.host.name} />
                  </div>
                  <span className="offer__user-name">
                    {offer.host.name}
                  </span>
                  {offer.host.isPro && (
                    <span className="offer__user-status">
                      Pro
                    </span>
                  )}
                </div>
                <div className="offer__description">
                  <p className="offer__text">
                    {offer.description}
                  </p>
                </div>
              </div>
              <OfferReviews key={offer.id} offerId={offer.id} />
              {hasSectionError && <button className="button" type="button" onClick={handleOfferRetryClick}>Retry loading offer details</button>}
            </div>
          </div>
          <OffersMap offers={mapOffers} activeOfferId={offer.id} city={offer.city} className="offer__map map" isInteractive={false} />
        </section>
        <div className="container">
          {allNearbyOffers === null && <p role="alert">Could not load nearby offers.</p>}
          {nearbyOffers.length > 0 && <NearbyOffersList offers={nearbyOffers} />}
        </div>
      </main>
    </div>
  );
};
