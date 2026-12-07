import { memo } from 'react';
import { generatePath, Link } from 'react-router-dom';

import { BookmarkButton } from '@/components/bookmark-button/bookmark-button';
import { AppRoute, BookmarkVariant, CardVariant, ReviewRating } from '@/const';
import type { Offer, OfferCardVariant } from '@/types/offer';
import { getRatingWidth } from '@/utils/get-rating-width';

interface PlaceCardProps {
  offer: Offer;
  variant?: OfferCardVariant;
  onActiveOfferChange?: (offerId: Offer['id'] | null) => void;
}

const IMAGE_SIZES = {
  Regular: { width: 260, height: 200 },
  Favorite: { width: 150, height: 110 },
} as const;

const PlaceCardView = ({ offer, variant = CardVariant.City, onActiveOfferChange }: PlaceCardProps) => {
  const { id, previewImage, price, title, type, isPremium, rating } = offer;
  const isFavoriteCard = variant === CardVariant.Favorite;
  const { width, height } = isFavoriteCard ? IMAGE_SIZES.Favorite : IMAGE_SIZES.Regular;
  const offerPath = generatePath(AppRoute.Offer, { id: encodeURIComponent(id) });

  const handleCardMouseEnter = () => onActiveOfferChange?.(id);
  const handleCardMouseLeave = () => onActiveOfferChange?.(null);

  return (
    <article className={`${variant}__card place-card`} onMouseEnter={handleCardMouseEnter} onMouseLeave={handleCardMouseLeave}>
      {isPremium && (
        <div className="place-card__mark">
          <span>
            Premium
          </span>
        </div>
      )}
      <div className={`${variant}__image-wrapper place-card__image-wrapper`}>
        <Link to={offerPath}>
          <img className="place-card__image" src={previewImage} width={width} height={height} alt={title} loading="lazy" />
        </Link>
      </div>
      <div className={isFavoriteCard ? 'favorites__card-info place-card__info' : 'place-card__info'}>
        <div className="place-card__price-wrapper">
          <div className="place-card__price">
            <b className="place-card__price-value">
              &euro;{price}
            </b>
            <span className="place-card__price-text">
              /&nbsp;night
            </span>
          </div>
          <BookmarkButton offerId={id} variant={BookmarkVariant.Card} />
        </div>
        <div className="place-card__rating rating">
          <div className="place-card__stars rating__stars">
            <span style={{ width: getRatingWidth(rating) }} />
            <span className="visually-hidden">
              Rating {rating} out of {ReviewRating.Perfect}
            </span>
          </div>
        </div>
        <h2 className="place-card__name">
          <Link to={offerPath}>
            {title}
          </Link>
        </h2>
        <p className="place-card__type">
          {type}
        </p>
      </div>
    </article>
  );
};

export const PlaceCard = memo(PlaceCardView);
