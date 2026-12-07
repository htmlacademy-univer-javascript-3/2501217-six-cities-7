import { CITIES, OfferType } from '@/const';
import type { City, DetailedOffer, Host, Location, OfferResponse, OfferSummary, Review } from '@/types/offer';

const CITY_NAMES = new Set<string>(CITIES);
const OFFER_TYPES = new Set<string>(Object.values(OfferType));

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const isFiniteNumber = (value: unknown): value is number => (
  typeof value === 'number' && Number.isFinite(value)
);

const isLocation = (value: unknown): value is Location => (
  isRecord(value) && isFiniteNumber(value.latitude) && isFiniteNumber(value.longitude) && isFiniteNumber(value.zoom)
);

const isCity = (value: unknown): value is City => (
  isRecord(value) && typeof value.name === 'string' && CITY_NAMES.has(value.name) && isLocation(value.location)
);

const isHost = (value: unknown): value is Host => (
  isRecord(value) && typeof value.name === 'string' && typeof value.avatarUrl === 'string' && typeof value.isPro === 'boolean'
);

const isStringList = (value: unknown): value is string[] => (
  Array.isArray(value) && value.every((item) => typeof item === 'string')
);

const isOfferSummary = (value: unknown): value is OfferResponse<OfferSummary> => (
  isRecord(value) && typeof value.id === 'string' && typeof value.title === 'string' &&
  typeof value.type === 'string' && OFFER_TYPES.has(value.type) && isFiniteNumber(value.price) &&
  isCity(value.city) && isLocation(value.location) && typeof value.isFavorite === 'boolean' &&
  typeof value.isPremium === 'boolean' && isFiniteNumber(value.rating)
);

export const isOffer = (value: unknown): value is OfferResponse => (
  isOfferSummary(value) && 'previewImage' in value && typeof value.previewImage === 'string'
);

export const isOfferList = (value: unknown): value is OfferResponse[] => (
  Array.isArray(value) && value.every(isOffer)
);

export const isDetailedOffer = (value: unknown): value is OfferResponse<DetailedOffer> => (
  isOfferSummary(value) && 'description' in value && typeof value.description === 'string' &&
  'bedrooms' in value && isFiniteNumber(value.bedrooms) && 'maxAdults' in value && isFiniteNumber(value.maxAdults) &&
  'goods' in value && isStringList(value.goods) && 'images' in value && isStringList(value.images) &&
  'host' in value && isHost(value.host)
);

export const isReview = (value: unknown): value is Review => (
  isRecord(value) && typeof value.id === 'string' && typeof value.date === 'string' &&
  Number.isFinite(Date.parse(value.date)) && typeof value.comment === 'string' &&
  isFiniteNumber(value.rating) && isHost(value.user)
);

export const isReviewList = (value: unknown): value is Review[] => (
  Array.isArray(value) && value.every(isReview)
);
