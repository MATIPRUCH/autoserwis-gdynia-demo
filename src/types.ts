export type Language = 'pl' | 'ru' | 'en';

export interface ServiceItem {
  id: number;
  slug: string;
  category: string;
  name_pl: string;
  name_ru: string;
  name_en: string;
  duration_min: number;
  price_from_pln: number;
  warranty_months: number;
}

export interface BookingSummary {
  booking_code: string;
  client_display: string;
  service_slug: string;
  status: string;
  mode?: 'sqlite' | 'demo';
}

export interface BookingConfirmation extends BookingSummary {
  car_model: string;
  preferred_date: string;
}

export interface BookingInput {
  client_name: string;
  phone: string;
  car_model: string;
  service_slug: string;
  preferred_date: string;
  notes: string;
}

export interface BookingResult {
  booking: BookingConfirmation;
  persistedMode: 'sqlite' | 'demo';
}
