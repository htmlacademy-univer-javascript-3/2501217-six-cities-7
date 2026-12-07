import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';

import { AppRoute, CITIES } from '@/const';
import { renderWithProviders } from '@/utils/mock-component';
import { LoginPage } from './login-page';

afterEach(() => vi.restoreAllMocks());

it.each([[0, CITIES[0]], [0.9, CITIES[5]]])('applies the quick link city for random value %s', async (random, city) => {
  vi.spyOn(Math, 'random').mockReturnValue(random);
  const { store } = renderWithProviders(
    <Routes>
      <Route path={AppRoute.Login} element={<LoginPage />} />
      <Route path={AppRoute.Main} element={<h1>Main page</h1>} />
    </Routes>,
    { route: AppRoute.Login }
  );

  expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveAttribute('type', 'email');
  expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
  const cityLink = screen.getByRole('link', { name: city });

  await userEvent.click(cityLink);
  expect(store.getState().offers.city).toBe(city);
  expect(screen.getByRole('heading', { name: 'Main page' })).toBeInTheDocument();
});
