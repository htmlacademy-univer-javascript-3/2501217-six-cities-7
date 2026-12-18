export const AppRoute = {
  Main: '/',
  Login: '/login',
  Favorites: '/favorites',
  Offer: '/offer/:id',
  NotFound: '/404',
  Unknown: '*',
} as const;

export const AuthorizationStatus = {
  Auth: 'AUTH',
  NoAuth: 'NO_AUTH',
  Unknown: 'UNKNOWN',
} as const;

export const ApiRoute = {
  Offers: '/offers',
  Favorite: '/favorite',
  Login: '/login',
  Logout: '/logout',
  Comments: '/comments',
  Nearby: 'nearby',
} as const;

export const FavoriteStatus = {
  Remove: 0,
  Add: 1,
} as const;

export const RequestStatus = {
  Idle: 'idle',
  Loading: 'loading',
  Success: 'success',
  Error: 'error',
} as const;

export const OfferRequestStatus = {
  ...RequestStatus,
  NotFound: 'not-found',
} as const;

export const MAP_MAX_ZOOM = 19;
export const ReviewLength = {
  Min: 50,
  Max: 300,
} as const;
export const MAX_REVIEWS_COUNT = 10;
export const MAX_OFFER_IMAGES_COUNT = 6;
export const NEARBY_OFFERS_COUNT = 3;
export const ReviewRating = {
  Perfect: 5,
  Good: 4,
  NotBad: 3,
  Badly: 2,
  Terribly: 1,
} as const;
export const RATING_PERCENTAGE_SCALE = 100;
export const SINGULAR_COUNT = 1;

export const CITIES = ['Paris', 'Cologne', 'Brussels', 'Amsterdam', 'Hamburg', 'Dusseldorf'] as const;

export const OfferType = {
  Apartment: 'apartment',
  Room: 'room',
  House: 'house',
  Hotel: 'hotel',
} as const;

export const CardVariant = {
  City: 'cities',
  Nearby: 'near-places',
  Favorite: 'favorites',
} as const;

export const BookmarkVariant = {
  Card: 'place-card',
  Offer: 'offer',
} as const;

export const ErrorMessage = {
  Session: 'Could not check your session. Sign in to continue.',
  SessionInvalid: 'Please sign in again to continue.',
  SignIn: 'Could not sign in. Please try again.',
  Credentials: 'Please enter a valid email and a password with at least one letter and one number.',
  SignOut: 'You are signed out on this device. The server could not confirm the sign-out.',
  Bookmark: 'Could not update your bookmarks. Please try again.',
  Review: 'Could not submit your review. Please try again.',
} as const;

export const SortType = {
  Popular: 'Popular',
  PriceLowToHigh: 'Price: low to high',
  PriceHighToLow: 'Price: high to low',
  TopRatedFirst: 'Top rated first',
} as const;
