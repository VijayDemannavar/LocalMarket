export interface DeliveryRecord {
  id: string;
  order_id: string;
  delivery_mode: 'self_delivery' | 'delivery_partner';
  partner_name: string | null;
  tracking_number: string | null;
  driver_name: string | null;
  driver_phone: string | null;
  estimated_delivery_at: string | null;
  delivered_at: string | null;
  delivery_notes: string | null;
  updated_at: string;
}

export interface DeliveryHistoryRecord {
  id: string;
  order_id: string;
  status: string;
  notes: string | null;
  created_at: string;
}

export type SupportCategory = 'order' | 'payment' | 'delivery' | 'refund' | 'account' | 'other';
export type SupportTicketStatus =
  | 'open'
  | 'in_progress'
  | 'waiting_for_customer'
  | 'resolved'
  | 'closed';

export interface SupportTicket {
  id: string;
  ticket_number: string;
  customer_id: string;
  order_id: string | null;
  vendor_id: string | null;
  category: SupportCategory;
  subject: string;
  description: string;
  status: SupportTicketStatus;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportTicketMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_role: 'customer' | 'vendor' | 'admin';
  message: string;
  created_at: string;
}
