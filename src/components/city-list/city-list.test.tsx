import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CITIES } from '@/const';
import { CityList } from './city-list';

describe('CityList', () => {
  it('renders all six cities and marks the active city', () => {
    render(<CityList cities={CITIES} currentCity={CITIES[0]} onCityChange={vi.fn()} />);

    expect(screen.getAllByRole('button')).toHaveLength(CITIES.length);
    expect(screen.getByRole('button', { name: CITIES[0] })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: CITIES[1] })).toHaveAttribute('aria-pressed', 'false');
  });

  it('reports the selected city', async () => {
    const onCityChange = vi.fn();
    render(<CityList cities={CITIES} currentCity={CITIES[0]} onCityChange={onCityChange} />);

    await userEvent.click(screen.getByRole('button', { name: CITIES[2] }));
    expect(onCityChange).toHaveBeenCalledWith(CITIES[2]);
  });
});
