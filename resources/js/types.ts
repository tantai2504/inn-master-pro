
export interface SubFunction {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export interface MainModule {
  id: string;
  title: string;
  icon: string;
  color: string;
  description: string;
  subFunctions: SubFunction[];
}

export interface Room {
  id: string | number;
  property_id?: number;
  code?: string;           // Backend uses 'code' instead of 'name'
  name?: string;           // Keep for backward compatibility
  block_name?: string;
  type?: string;
  status: 'vacant' | 'occupied' | 'maintenance' | 'reserved'; // Backend uses 'vacant' not 'empty'
  price?: number;          // Keep for backward compatibility
  price_month?: number;    // Backend field
  electricity_price?: number;   // Config price
  water_price?: number;         // Config price
  floor?: number;
  area?: number;
  note?: string;
  debt?: number;
  has_open_ticket?: boolean;
  open_ticket_count?: number;
  hasMaintenanceIssue?: boolean; // Keep for UI logic mapping
  emptyDays?: number;
  occupiedSince?: string;
  lastReading?: {
    electricity: number;
    water: number;
    date: string;
  };
  // Backend relationships
  property?: any;
  contracts?: any[];
  tickets?: any[];
  created_at?: string;
  updated_at?: string;
}

export interface TenantHistoryLog {
  date: string;
  action: string;
  detail: string;
  user: string;
}

export interface TenantPayment {
  id: string;
  month: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue' | 'partial';
  date?: string;
}

export interface Tenant {
  id: string | number;
  // Backend fields
  full_name?: string;
  phone?: string;
  id_number?: string;
  note?: string;
  // Frontend fields (for backward compatibility)
  name?: string;
  email?: string;
  roomId?: string;
  roomName?: string;
  idCard?: string;
  contractStart?: string;
  contractEnd?: string;
  deposit?: number;
  status?: 'active' | 'expiring' | 'ended';
  debt?: number;
  riskTags?: string[];
  paymentHistory?: TenantPayment[];
  history?: TenantHistoryLog[];
  contractCycle?: number;
  // Backend relationships
  contracts?: any[];
  invoices?: Invoice[];
  created_at?: string;
  updated_at?: string;
}

export interface InvoiceItem {
  id?: number;
  type: string; // rent, electric, water, etc.
  description?: string;
  quantity?: number;
  unit_price?: number;
  amount: number;
}

export interface InvoicePayment {
  id: number;
  amount: number;
  method: string;
  note?: string;
  paid_at: string;
  created_by?: number;
}

export interface InvoiceReminder {
  id: number;
  channel: string;
  content: string;
  sent_at: string;
}

export interface Invoice {
  id: number | string;
  room?: { id: number, code: string };
  tenant?: { id: number, name: string, phone?: string };
  contract?: any;

  property_id?: number;
  month?: string;

  period_start: string;
  period_end: string;
  due_date: string;

  status: 'unpaid' | 'partial' | 'paid' | 'void';

  total_amount: number;
  paid_amount: number;
  balance_amount: number;

  overdue_days: number;
  last_reminder_at?: string | null;

  items?: InvoiceItem[];
  payments?: InvoicePayment[];
  reminders?: InvoiceReminder[];

  // Legacy fields for backward compatibility if any
  roomName?: string;
  tenantName?: string;
  amount?: number;
  paidAmount?: number;
  agingDays?: number;
}

export interface TicketEvent {
  id: number;
  user_id: number;
  user?: { id: number, name: string };
  event_type: string;
  note?: string;
  created_at: string;
}

export interface MaintenanceTicket {
  id: string | number;
  property_id?: number;
  room_id?: number;
  room?: { id: number, code: string, name: string };
  type: string; // 'electric', 'water', 'ac', 'internet', 'other'
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'done';
  description: string;

  created_by?: number;
  creator?: { id: number, name: string };

  assigned_to?: number;
  assignee?: { id: number, name: string };

  sla_due_at?: string;
  closed_at?: string;
  close_note?: string;
  cost?: number;
  created_at?: string;

  events?: TicketEvent[];
  is_overdue?: boolean;

  // Transformed fields from Backend
  room_name?: string;
  assignee_name?: string;
  assignee_id?: number | null;

  // Legacy mappings for UI compatibility (gradually remove)
  // These might be computed or mapped in FE
  roomId?: string;
  roomName?: string;
  issueType?: string;
  slaDeadline?: string;
  logs?: any[];
  resolution?: string;
}

// AI Specific Types
export interface AIAction {
  label: string;
  type: 'navigate' | 'filter' | 'modal' | 'copy';
  payload: any;
  icon?: string;
}

export interface AISmartResponse {
  mode?: 'casual' | 'structured';
  message?: string;
  summary: string; // Decision line
  details: string[]; // 3 bullets
  actions: AIAction[]; // Next actions
  rawText?: string; // Fallback
}
