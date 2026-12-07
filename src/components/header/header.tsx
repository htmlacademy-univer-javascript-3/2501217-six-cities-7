import { memo } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { AppRoute, AuthorizationStatus, RequestStatus } from '@/const';
import { useAppDispatch, useAppSelector } from '@/hooks/use-store';
import { fetchFavoritesAction, logoutAction } from '@/store/api-actions';
import {
  getAuthError, getAuthorizationStatus, getFavoriteOfferCount, getFavoritesStatus,
  getFavoriteUpdateError, getIsLogoutLoading, getSessionError, getUser,
} from '@/store/selectors';
import './header.css';

const HeaderView = () => {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const isMainPage = pathname === AppRoute.Main;
  const authorizationStatus = useAppSelector(getAuthorizationStatus);
  const user = useAppSelector(getUser);
  const favoriteCount = useAppSelector(getFavoriteOfferCount);
  const favoritesStatus = useAppSelector(getFavoritesStatus);
  const isLogoutLoading = useAppSelector(getIsLogoutLoading);
  const authError = useAppSelector(getAuthError);
  const sessionError = useAppSelector(getSessionError);
  const favoriteError = useAppSelector(getFavoriteUpdateError);
  const isAuthorized = authorizationStatus === AuthorizationStatus.Auth && user !== null;

  const handleLogoutClick = () => {
    dispatch(logoutAction());
  };

  const handleFavoritesRetryClick = () => {
    dispatch(fetchFavoritesAction());
  };

  return (
    <header className="header">
      <div className="container">
        <div className="header__wrapper">
          <div className="header__left">
            <Link
              className={isMainPage ? 'header__logo-link header__logo-link--active' : 'header__logo-link'}
              to={AppRoute.Main}
              aria-current={isMainPage ? 'page' : undefined}
            >
              <img className="header__logo" src={`${import.meta.env.BASE_URL}img/logo.svg`} alt="6 cities logo" width="81" height="41" />
            </Link>
          </div>
          <nav className="header__nav">
            <ul className="header__nav-list">
              {isAuthorized ? (
                <>
                  <li className="header__nav-item user">
                    <Link className="header__nav-link header__nav-link--profile" to={AppRoute.Favorites}>
                      <div className="header__avatar-wrapper user__avatar-wrapper">
                        <img className="user__avatar" src={user.avatarUrl} alt="" width="20" height="20" />
                      </div>
                      <span className="header__user-name user__name">{user.email}</span>
                      <span className="header__favorite-count">{favoriteCount}</span>
                    </Link>
                  </li>
                  <li className="header__nav-item">
                    <button className="header__nav-link button" type="button" onClick={handleLogoutClick} disabled={isLogoutLoading}>
                      <span className="header__signout">{isLogoutLoading ? 'Signing out...' : 'Log Out'}</span>
                    </button>
                  </li>
                </>
              ) : (
                <li className="header__nav-item user">
                  <Link className="header__nav-link header__nav-link--profile" to={AppRoute.Login}>
                    <div className="header__avatar-wrapper user__avatar-wrapper" />
                    <span className="header__login">Sign in</span>
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        </div>
        {sessionError && <p role="alert">{sessionError}</p>}
        {isAuthorized && authError && <p role="alert">{authError}</p>}
        {isAuthorized && favoriteError && <p role="alert">{favoriteError}</p>}
        {isAuthorized && favoritesStatus === RequestStatus.Error && (
          <div role="alert">
            <p>Could not load your bookmarks.</p>
            <button className="button" type="button" onClick={handleFavoritesRetryClick}>Try again</button>
          </div>
        )}
      </div>
    </header>
  );
};

export const Header = memo(HeaderView);
