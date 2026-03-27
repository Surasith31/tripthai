export interface User {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
  avatar?: string;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  icon: string;
}

export interface Place {
  id: number;
  name: string;
  description: string;
  categoryId: number;
  category?: Category;
  lat: number;
  lng: number;
  address: string;
  province: string;
  coverImage?: string;
  rating: number;
  reviewCount: number;
  openTime?: string;
  closeTime?: string;
  priceRange?: string;
  images?: PlaceImage[];
}

export interface PlaceImage {
  id: number;
  placeId: number;
  imageUrl: string;
}

export interface Trip {
  id: number;
  userId: number;
  title: string;
  startDate: string;
  endDate: string;
  isPublic: boolean;
  items?: TripItem[];
}

export interface TripItem {
  id: number;
  tripId: number;
  placeId: number;
  place?: Place;
  dayNumber: number;
  orderIndex: number;
  note?: string;
}


export interface Review {
  id: number;
  userId: number;
  user?: User;
  placeId: number;
  rating: number;
  comment: string;
  createdAt: string;
}
