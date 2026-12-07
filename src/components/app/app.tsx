import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { AppRoute, AuthorizationStatus } from '@/const';
import { useAppDispatch, useAppSelector } from '@/hooks/use-store';
import { checkAuthAction, fetchFavoritesAction, fetchOffersAction } from '@/store/api-actions';
import { getAuthorizationStatus } from '@/store/selectors';
import { FavoritesPage } from '@/pages/favorites-page/favorites-page';
import { LoginPage } from '@/pages/login-page/login-page';
import { MainPage } from '@/pages/main-page/main-page';
import { NotFoundPage } from '@/pages/not-found-page/not-found-page';
import { OfferPage } from '@/pages/offer-page/offer-page';
import { PrivateRoute } from '@/components/private-route/private-route';
import { Spinner } from '@/components/spinner/spinner';
import './app.css';

export const App = () => {
  const dispatch = useAppDispatch();
  const authorizationStatus = useAppSelector(getAuthorizationStatus);
  const isAuthorizationChecked = authorizationStatus !== AuthorizationStatus.Unknown;
  const isAuthorized = authorizationStatus === AuthorizationStatus.Auth;
  const hasStartedAuthCheck = useRef(false);

  useEffect(() => {
    if (!hasStartedAuthCheck.current) {
      hasStartedAuthCheck.current = true;
      dispatch(checkAuthAction());
    }
  }, [dispatch]);

  useEffect(() => {
    if (isAuthorizationChecked) {
      dispatch(fetchOffersAction());
    }
  }, [dispatch, isAuthorizationChecked]);

  useEffect(() => {
    if (isAuthorized) {
      dispatch(fetchFavoritesAction());
    }
  }, [dispatch, isAuthorized]);

  if (!isAuthorizationChecked) {
    return <Spinner message="Checking authorization..." />;
  }

  return (
    <Routes>
      <Route path={AppRoute.Main} element={<MainPage />} />
      <Route path={AppRoute.Login} element={<LoginPage />} />
      <Route
        path={AppRoute.Favorites}
        element={(
          <PrivateRoute>
            <FavoritesPage />
          </PrivateRoute>
        )}
      />
      <Route path={AppRoute.Offer} element={<OfferPage />} />
      <Route path={AppRoute.NotFound} element={<NotFoundPage />} />
      <Route path="*" element={<Navigate to={AppRoute.NotFound} replace />} />
    </Routes>
  );
};
