export type UserRole = 'customer' | 'vendor' | 'admin';

export interface CustomerProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type AddressType = 'Home' | 'Work' | 'Other';

export interface CustomerAddress {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  house_building: string;
  street_area: string;
  city: string;
  state: string;
  pin_code: string;
  landmark: string | null;
  address_type: AddressType;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface AddressFormValues {
  full_name: string;
  phone: string;
  house_building: string;
  street_area: string;
  city: string;
  state: string;
  pin_code: string;
  landmark: string;
  address_type: AddressType;
  is_default: boolean;
}
