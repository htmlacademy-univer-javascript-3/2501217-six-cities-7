import { memo } from 'react';

import { PlaceCard } from '@/components/place-card/place-card';
import type { Offer, OfferCardVariant } from '@/types/offer';

interface OfferListProps {
  offers: Offer[];
  className?: string;
  cardVariant?: OfferCardVariant;
  onActiveOfferChange?: (offerId: Offer['id'] | null) => void;
}

const OfferListView = ({ offers, className = 'places__list', cardVariant, onActiveOfferChange }: OfferListProps) => (
  <div className={className}>
    {offers.map((offer) => (
      <PlaceCard
        key={offer.id}
        offer={offer}
        variant={cardVariant}
        onActiveOfferChange={onActiveOfferChange}
      />
    ))}
  </div>
);

export const OfferList = memo(OfferListView);
