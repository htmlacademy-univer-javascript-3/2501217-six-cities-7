import { CITIES, OfferType } from '@/const';
import type { AuthInfo, UserData } from '@/types/auth';
import type { DetailedOffer, OfferResponse, Review } from '@/types/offer';

export const MOCK_USER: UserData = {
  email: 'traveler@example.com',
  name: 'Traveler',
  avatarUrl: '/img/avatar-max.jpg',
  isPro: false,
};

export const MOCK_AUTH: AuthInfo = { ...MOCK_USER, token: 'test-token' };

export const makeOffer = (overrides: Partial<OfferResponse> = {}): OfferResponse => {
  const location = { latitude: 48.8566, longitude: 2.3522, zoom: 12 };

  return {
    id: 'paris-studio',
    title: 'Paris studio',
    type: OfferType.Apartment,
    price: 110,
    previewImage: '/img/apartment-01.jpg',
    city: { name: CITIES[0], location },
    location,
    isFavorite: false,
    isPremium: true,
    rating: 4.5,
    ...overrides,
  };
};

export const makeDetailedOffer = (overrides: Partial<OfferResponse<DetailedOffer>> = {}): OfferResponse<DetailedOffer> => ({
  ...makeOffer(),
  description: 'A quiet studio by the river.',
  bedrooms: 1,
  maxAdults: 2,
  goods: ['Wifi', 'Heating'],
  host: { name: 'Angelina', avatarUrl: '/img/avatar-angelina.jpg', isPro: true },
  images: ['/img/apartment-01.jpg', '/img/apartment-02.jpg'],
  ...overrides,
});

export const makeReview = (overrides: Partial<Review> = {}): Review => ({
  id: 'review-one',
  date: '2019-04-15T12:00:00.000Z',
  user: { name: 'Max', avatarUrl: '/img/avatar-max.jpg', isPro: false },
  rating: 4.5,
  comment: 'We enjoyed our stay in this quiet apartment by the river.',
  ...overrides,
});
