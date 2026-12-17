import type { CardVariant, CITIES, OfferType } from '@/const';

export type CityName = typeof CITIES[number];
type AccommodationType = typeof OfferType[keyof typeof OfferType];
export type OfferCardVariant = typeof CardVariant[keyof typeof CardVariant];

export interface Location {
  latitude: number;
  longitude: number;
  zoom: number;
}

export interface City {
  name: CityName;
  location: Location;
}

export interface OfferSummary {
  id: string;
  title: string;
  type: AccommodationType;
  price: number;
  city: City;
  location: Location;
  isPremium: boolean;
  rating: number;
}

export interface Offer extends OfferSummary {
  previewImage: string;
}

export type OfferResponse<OfferData extends OfferSummary = Offer> = OfferData & { isFavorite: boolean };

export interface Host {
  name: string;
  avatarUrl: string;
  isPro: boolean;
}

export interface DetailedOffer extends OfferSummary {
  description: string;
  bedrooms: number;
  goods: string[];
  host: Host;
  images: string[];
  maxAdults: number;
}

export interface Review {
  id: string;
  date: string;
  user: Host;
  comment: string;
  rating: number;
}

export interface OfferPageData {
  offer: DetailedOffer;
  nearbyOffers: Offer[] | null;
  comments: Review[] | null;
}

export interface ReviewData {
  offerId: Offer['id'];
  comment: string;
  rating: number;
}
