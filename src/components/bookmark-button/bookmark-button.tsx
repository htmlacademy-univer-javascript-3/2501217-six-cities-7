import { useNavigate } from 'react-router-dom';

import { AppRoute, AuthorizationStatus, BookmarkVariant, RequestStatus } from '@/const';
import { useAppDispatch, useAppSelector } from '@/hooks/use-store';
import { updateFavoriteAction } from '@/store/api-actions';
import { getAuthorizationStatus, getFavoritesStatus, getFavoriteUpdateRequestId, getIsFavorite } from '@/store/selectors';
import type { Offer } from '@/types/offer';

type BookmarkButtonVariant = typeof BookmarkVariant[keyof typeof BookmarkVariant];

interface BookmarkButtonProps {
  offerId: Offer['id'];
  variant: BookmarkButtonVariant;
}

const ICON_SIZES = {
  [BookmarkVariant.Card]: { width: 18, height: 19 },
  [BookmarkVariant.Offer]: { width: 31, height: 33 },
} as const;

export const BookmarkButton = ({ offerId, variant }: BookmarkButtonProps) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const isAuthorized = useAppSelector(getAuthorizationStatus) === AuthorizationStatus.Auth;
  const isFavorite = useAppSelector((state) => getIsFavorite(state, offerId));
  const isUpdating = useAppSelector((state) => Boolean(getFavoriteUpdateRequestId(state, offerId)));
  const favoritesStatus = useAppSelector(getFavoritesStatus);
  const { width, height } = ICON_SIZES[variant];

  const handleBookmarkClick = () => {
    if (!isAuthorized) {
      navigate(AppRoute.Login);
      return;
    }

    dispatch(updateFavoriteAction({ offerId, isFavorite: !isFavorite }));
  };

  return (
    <button
      className={`${variant}__bookmark-button${isFavorite ? ` ${variant}__bookmark-button--active` : ''} button`}
      type="button"
      onClick={handleBookmarkClick}
      disabled={isAuthorized && (favoritesStatus !== RequestStatus.Success || isUpdating)}
      aria-pressed={isFavorite}
      aria-busy={isUpdating}
    >
      <svg className={`${variant}__bookmark-icon`} width={width} height={height} aria-hidden="true">
        <use href="#icon-bookmark" />
      </svg>
      <span className="visually-hidden">
        {isFavorite ? 'Remove from bookmarks' : 'Add to bookmarks'}
      </span>
    </button>
  );
};
