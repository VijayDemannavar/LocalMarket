export type VendorApplicationStatus = 'pending' | 'approved' | 'rejected';

export type SubscriptionStatus =
  | 'not_requested'
  | 'pending_payment'
  | 'paid_pending_approval'
  | 'active'
  | 'rejected'
  | 'expired'
  | 'cancelled';

export interface VendorApplication {
  id: string;
  applicant_id: string;
  full_name: string;
  email: string;
  phone: string;
  proposed_shop_name: string;
  shop_description: string;
  category_slug: string;
  shop_address: string;
  city: string;
  pin_code: string;
  business_details: string | null;
  gst_or_pan: string | null;
  supporting_document_url: string | null;
  status: VendorApplicationStatus;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
}

export interface ShopRecord {
  id: string;
  vendor_id: string;
  application_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  category_slug: string;
  logo_url: string | null;
  banner_url: string | null;
  address: string;
  city: string;
  pin_code: string;
  contact_phone: string | null;
  contact_email: string | null;
  supports_self_delivery: boolean;
  supports_delivery_partner: boolean;
  approval_status: 'approved' | 'suspended';
  onboarding_completed: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface VendorSubscription {
  id: string;
  vendor_id: string;
  shop_id: string;
  plan_name: string;
  amount_inr: number;
  status: SubscriptionStatus;
  payment_id: string | null;
  payment_reference: string | null;
  starts_at: string | null;
  ends_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}
