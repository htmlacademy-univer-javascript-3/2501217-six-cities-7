import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { Provider } from 'react-redux';

import { CITIES } from '@/const';
import { changeCity } from '@/store/action';
import { getCity } from '@/store/selectors';
import { makeTestStore } from '@/utils/mock-component';
import { useAppDispatch, useAppSelector } from './use-store';

it('reads from the provider and updates the result after dispatch', () => {
  const { store } = makeTestStore();
  const Wrapper = ({ children }: PropsWithChildren) => <Provider store={store}>{children}</Provider>;
  const { result } = renderHook(() => ({ city: useAppSelector(getCity), dispatch: useAppDispatch() }), { wrapper: Wrapper });

  expect(result.current.city).toBe(CITIES[0]);
  expect(result.current.dispatch).toBe(store.dispatch);
  act(() => {
    result.current.dispatch(changeCity(CITIES[1]));
  });
  expect(result.current.city).toBe(CITIES[1]);
});
