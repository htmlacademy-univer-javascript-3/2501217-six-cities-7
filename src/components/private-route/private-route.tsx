import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import { AppRoute, AuthorizationStatus } from '@/const';
import { useAppSelector } from '@/hooks/use-store';
import { getAuthorizationStatus } from '@/store/selectors';

interface PrivateRouteProps {
  children: ReactNode;
}

export const PrivateRoute = ({ children }: PrivateRouteProps) => {
  const authorizationStatus = useAppSelector(getAuthorizationStatus);

  return authorizationStatus === AuthorizationStatus.Auth ? children : <Navigate to={AppRoute.Login} replace />;
};
