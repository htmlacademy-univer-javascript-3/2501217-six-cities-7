import { useEffect } from 'react';
import { Link } from 'react-router-dom';

import { OfferList } from '@/components/offer-list/offer-list';
import { Header } from '@/components/header/header';
import { Spinner } from '@/components/spinner/spinner';
import { AppRoute, CardVariant, RequestStatus } from '@/const';
import { useAppDispatch, useAppSelector } from '@/hooks/use-store';
import { fetchFavoritesAction } from '@/store/api-actions';
import { getFavoriteOffersByCity, getFavoritesStatus } from '@/store/selectors';

export const FavoritesPage = () => {
  const dispatch = useAppDispatch();
  const offersByCity = useAppSelector(getFavoriteOffersByCity);
  const status = useAppSelector(getFavoritesStatus);
  const isEmpty = offersByCity.length === 0;
  const isLoading = status === RequestStatus.Idle || status === RequestStatus.Loading;
  const isEmptyPage = isEmpty && status === RequestStatus.Success;

  useEffect(() => {
    dispatch(fetchFavoritesAction());
  }, [dispatch]);

  const handleFavoritesRetryClick = () => {
    dispatch(fetchFavoritesAction());
  };

  return (
    <div className={isEmptyPage ? 'page page--favorites-empty' : 'page'}>
      <Header />
      <main className={`page__main page__main--favorites${isEmptyPage ? ' page__main--favorites-empty' : ''}`}>
        <div className="page__favorites-container container">
          <section className={isEmptyPage ? 'favorites favorites--empty' : 'favorites'}>
            {isEmptyPage ? (
              <>
                <h1 className="visually-hidden">Favorites (empty)</h1>
                <div className="favorites__status-wrapper">
                  <b className="favorites__status">Nothing yet saved.</b>
                  <p className="favorites__status-description">Save properties to narrow down search or plan your future trips.</p>
                </div>
              </>
            ) : (
              <h1 className="favorites__title">Saved listing</h1>
            )}
            {status === RequestStatus.Error && (
              <div role="alert">
                <p>Could not load your bookmarks.</p>
                <button className="button" type="button" onClick={handleFavoritesRetryClick}>Try again</button>
              </div>
            )}
            {isEmpty && isLoading && <Spinner message="Loading bookmarks..." />}
            {!isEmpty && (
              <ul className="favorites__list">
                {offersByCity.map(([city, offers]) => (
                  <li className="favorites__locations-items" key={city}>
                    <div className="favorites__locations locations locations--current">
                      <div className="locations__item">
                        <Link className="locations__item-link" to={AppRoute.Main}>
                          <span>
                            {city}
                          </span>
                        </Link>
                      </div>
                    </div>
                    <OfferList offers={offers} className="favorites__places" cardVariant={CardVariant.Favorite} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
      <footer className={isEmptyPage ? 'footer' : 'footer container'}>
        <Link className="footer__logo-link" to={AppRoute.Main}>
          <img className="footer__logo" src={`${import.meta.env.BASE_URL}img/logo.svg`} alt="6 cities logo" width="64" height="33" />
        </Link>
      </footer>
    </div>
  );
};
