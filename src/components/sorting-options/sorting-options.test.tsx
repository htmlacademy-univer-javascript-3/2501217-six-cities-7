import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SortType } from '@/const';
import { SortingOptions } from './sorting-options';

describe('SortingOptions', () => {
  it('opens the menu, sends the selected sort and closes it', async () => {
    const onSortingChange = vi.fn();
    render(<SortingOptions sorting={SortType.Popular} onSortingChange={onSortingChange} />);
    const toggle = screen.getByRole('button', { name: SortType.Popular });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    act(() => toggle.blur());
    await userEvent.click(screen.getByRole('button', { name: SortType.PriceLowToHigh }));
    expect(onSortingChange).toHaveBeenCalledWith(SortType.PriceLowToHigh);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('dismisses the menu with Escape or a click outside', async () => {
    render(<><SortingOptions sorting={SortType.Popular} onSortingChange={vi.fn()} /><button type="button">Outside</button></>);
    const toggle = screen.getByRole('button', { name: SortType.Popular });

    await userEvent.click(toggle);
    await userEvent.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(toggle);
    await userEvent.click(screen.getByRole('button', { name: 'Outside' }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});
