import type { OfferResponse, OfferSummary } from '@/types/offer';

export const separateFavoriteStatus = <OfferData extends OfferResponse<OfferSummary>>({ isFavorite, ...offer }: OfferData) => ({
  offer,
  isFavorite,
});
