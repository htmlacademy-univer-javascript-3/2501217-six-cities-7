import { SortType } from '@/const';
import type { Offer } from '@/types/offer';
import type { Sorting } from '@/types/sorting';

export const sortOffers = (offers: Offer[], sorting: Sorting): Offer[] => {
  switch (sorting) {
    case SortType.PriceLowToHigh:
      return [...offers].sort((firstOffer, secondOffer) => firstOffer.price - secondOffer.price);
    case SortType.PriceHighToLow:
      return [...offers].sort((firstOffer, secondOffer) => secondOffer.price - firstOffer.price);
    case SortType.TopRatedFirst:
      return [...offers].sort((firstOffer, secondOffer) => secondOffer.rating - firstOffer.rating);
    default:
      return offers;
  }
};
