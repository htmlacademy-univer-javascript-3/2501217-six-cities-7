import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';

import { Header } from '@/components/header/header';
import { Spinner } from '@/components/spinner/spinner';
import { AppRoute, AuthorizationStatus, CITIES } from '@/const';
import { useAppDispatch, useAppSelector } from '@/hooks/use-store';
import { changeCity } from '@/store/action';
import { loginAction } from '@/store/api-actions';
import { getAuthError, getAuthorizationStatus, getIsLoginLoading } from '@/store/selectors';
import type { AuthData } from '@/types/auth';
import './login-page.css';

const PASSWORD_PATTERN = '(?=.*[A-Za-z])(?=.*[0-9]).+';
const LOGIN_ERROR_ID = 'login-error';

export const LoginPage = () => {
  const dispatch = useAppDispatch();
  const authorizationStatus = useAppSelector(getAuthorizationStatus);
  const isLoginLoading = useAppSelector(getIsLoginLoading);
  const error = useAppSelector(getAuthError);
  const [formData, setFormData] = useState<AuthData>({ email: '', password: '' });
  const [quickLinkCity] = useState(() => CITIES[Math.floor(Math.random() * CITIES.length)]);

  const handleEmailChange = (evt: ChangeEvent<HTMLInputElement>) => {
    const { value } = evt.currentTarget;
    setFormData((current) => ({ ...current, email: value }));
  };

  const handlePasswordChange = (evt: ChangeEvent<HTMLInputElement>) => {
    const { value } = evt.currentTarget;
    setFormData((current) => ({ ...current, password: value }));
  };

  const handleFormSubmit = (evt: FormEvent<HTMLFormElement>) => {
    evt.preventDefault();

    const email = formData.email.trim();

    if (!isLoginLoading && email && formData.password.trim()) {
      dispatch(loginAction({ email, password: formData.password }));
    }
  };

  const handleCityLinkClick = () => {
    dispatch(changeCity(quickLinkCity));
  };

  if (authorizationStatus === AuthorizationStatus.Unknown) {
    return <Spinner message="Checking authorization..." />;
  }

  if (authorizationStatus === AuthorizationStatus.Auth) {
    return <Navigate to={AppRoute.Main} replace />;
  }

  return (
    <div className="page page--gray page--login">
      <Header />
      <main className="page__main page__main--login">
        <div className="page__login-container container">
          <section className="login">
            <h1 className="login__title">Sign in</h1>
            <form className="login__form form" onSubmit={handleFormSubmit} aria-busy={isLoginLoading} aria-describedby={error ? LOGIN_ERROR_ID : undefined}>
              {error && <p id={LOGIN_ERROR_ID} role="alert">{error}</p>}
              <div className="login__input-wrapper form__input-wrapper">
                <label className="visually-hidden" htmlFor="email">E-mail</label>
                <input
                  className="login__input form__input"
                  id="email"
                  type="email"
                  name="email"
                  placeholder="Email"
                  autoComplete="username"
                  value={formData.email}
                  onChange={handleEmailChange}
                  disabled={isLoginLoading}
                  required
                />
              </div>
              <div className="login__input-wrapper form__input-wrapper">
                <label className="visually-hidden" htmlFor="password">Password</label>
                <input
                  className="login__input form__input"
                  id="password"
                  type="password"
                  name="password"
                  placeholder="Password"
                  autoComplete="current-password"
                  pattern={PASSWORD_PATTERN}
                  title="Use at least one letter and one number."
                  value={formData.password}
                  onChange={handlePasswordChange}
                  disabled={isLoginLoading}
                  required
                />
              </div>
              <button className="login__submit form__submit button" type="submit" disabled={isLoginLoading}>
                {isLoginLoading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </section>
          <section className="locations locations--login locations--current">
            <div className="locations__item">
              <Link className="locations__item-link" to={AppRoute.Main} onClick={handleCityLinkClick}>
                <span>{quickLinkCity}</span>
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
