import { screen } from '@testing-library/react';

import { AppRoute } from '@/const';
import { renderWithProviders } from '@/utils/mock-component';
import { NotFoundPage } from './not-found-page';

it('renders the 404 page and links back to the main page', () => {
  renderWithProviders(<NotFoundPage />);

  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  expect(screen.getByText('404')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Go to the main page' })).toHaveAttribute('href', AppRoute.Main);
});
