
import axios, { AxiosInstance } from 'axios';

// Create axios instance with base configuration
const api: AxiosInstance = axios.create({
    baseURL: '/api/v1',
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
});

// Request interceptor to attach token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        console.error('API Error:', error.response?.data || error.message);
        return Promise.reject(error);
    }
);

// ============================================
// PROPERTY APIs
// ============================================
export const propertyApi = {
    // Get all properties
    getAll: () => api.get('/properties'),
    // Get single property
    getById: (id: string | number) => api.get(`/properties/${id}`),
    // Create
    create: (data: any) => api.post('/properties', data),
    // Update
    update: (id: string | number, data: any) => api.patch(`/properties/${id}`, data),
};

// ============================================
// ROOM APIs
// ============================================
export interface RoomFilters {
    q?: string;           // Search query
    status?: string;      // vacant, occupied, maintenance, reserved
    type?: string;        // Room type
    min_price?: number;   // Minimum price
    max_price?: number;   // Maximum price
    sort?: string;        // Sort field (default: code)
    dir?: 'asc' | 'desc'; // Sort direction
    per_page?: number;    // Items per page (default: 15)
}

export interface CreateRoomData {
    property_id: number;
    code: string;
    block_name?: string;
    floor?: number;
    status?: 'vacant' | 'occupied' | 'maintenance' | 'reserved';
    price_month: number;
    type?: string;
    note?: string;
}

export interface UpdateRoomData {
    code?: string;
    block_name?: string;
    floor?: number;
    status?: 'vacant' | 'occupied' | 'maintenance' | 'reserved';
    price_month?: number;
    type?: string;
    note?: string;
}

export interface CheckInData {
    tenant_id?: number;
    tenant?: {
        full_name: string;
        phone?: string;
        id_number?: string;
        note?: string;
    };
    start_date?: string;
    end_date?: string;
    rent_amount: number;
    deposit_amount?: number;
}

export interface CheckOutData {
    contract_id?: number;
    checkout_date?: string;
}

export interface SetStatusData {
    status: 'vacant' | 'occupied' | 'maintenance' | 'reserved';
}

export interface CreateTicketData {
    type: string;
    priority?: 'low' | 'medium' | 'high';
    description?: string;
    sla_hours?: number;
}

export const roomApi = {
    // Get rooms for a property with filters
    getByProperty: (propertyId: string | number, filters?: RoomFilters) =>
        api.get(`/properties/${propertyId}/rooms`, { params: filters }),

    // Get single room
    getById: (roomId: string | number) =>
        api.get(`/rooms/${roomId}`),

    // Create new room
    create: (data: CreateRoomData) =>
        api.post('/rooms', data),

    // Update room
    update: (roomId: string | number, data: UpdateRoomData) =>
        api.patch(`/rooms/${roomId}`, data),

    // Delete room
    delete: (roomId: string | number) =>
        api.delete(`/rooms/${roomId}`),

    // Set room status
    setStatus: (roomId: string | number, data: SetStatusData) =>
        api.post(`/rooms/${roomId}/set-status`, data),

    // Check-in
    checkIn: (roomId: string | number, data: CheckInData) =>
        api.post(`/rooms/${roomId}/check-in`, data),

    // Check-out
    checkOut: (roomId: string | number, data: CheckOutData) =>
        api.post(`/rooms/${roomId}/check-out`, data),

    // Create ticket for room
    createTicket: (roomId: string | number, data: CreateTicketData) =>
        api.post(`/rooms/${roomId}/tickets`, data),
};

// ============================================
// TENANT APIs
// ============================================
export interface TenantFilters {
    q?: string;
    property_id?: number; // Optional filter by property
    per_page?: number;
}

export interface CreateTenantData {
    full_name: string;
    phone?: string;
    id_number?: string;
    note?: string;
}

export interface UpdateTenantData {
    full_name?: string;
    phone?: string;
    id_number?: string;
    note?: string;
}

export const tenantApi = {
    // Get all tenants (optionally filter by property)
    getAll: (filters?: TenantFilters) =>
        api.get('/tenants', { params: filters }),

    // Get single tenant
    getById: (tenantId: string | number) =>
        api.get(`/tenants/${tenantId}`),

    // Create tenant
    create: (data: CreateTenantData) =>
        api.post('/tenants', data),

    // Update tenant
    update: (tenantId: string | number, data: UpdateTenantData) =>
        api.patch(`/tenants/${tenantId}`, data),
};

// ============================================
// CONTRACT APIs
// ============================================
export interface ContractFilters {
    q?: string;
    per_page?: number;
}

export interface RenewContractData {
    end_date: string;
    rent_amount?: number;
}

export interface EndContractData {
    effective_date?: string;
}

export interface MoveRoomData {
    to_room_id: number;
    effective_date?: string;
}

export const contractApi = {
    // Get contracts for a property
    getByProperty: (propertyId: string | number, filters?: ContractFilters) =>
        api.get(`/properties/${propertyId}/contracts`, { params: filters }),

    // Renew contract
    renew: (contractId: string | number, data: RenewContractData) =>
        api.post(`/contracts/${contractId}/renew`, data),

    // End contract
    end: (contractId: string | number, data: EndContractData) =>
        api.post(`/contracts/${contractId}/end`, data),

    // Move room
    moveRoom: (contractId: string | number, data: MoveRoomData) =>
        api.post(`/contracts/${contractId}/move-room`, data),
};

// ============================================
// AUTH & ME APIs
// ============================================
export const authApi = {
    login: (creds: any) => api.post('/auth/login', creds),
    getMe: () => api.get('/me'),
    updateMe: (data: any) => api.patch('/me', data),
    updatePreferences: (data: any) => api.patch('/me/preferences', data),
};

// ============================================
// ADMIN USER APIs
// ============================================
export const adminApi = {
    getUsers: (params?: any) => api.get('/users', { params }),
    createUser: (data: any) => api.post('/users', data),
    updateUser: (id: number | string, data: any) => api.patch(`/users/${id}`, data),
    updateRole: (id: number | string, role: string) => api.put(`/users/${id}/role`, { role }),
    updateProperties: (id: number | string, propertyIds: number[]) => api.put(`/users/${id}/properties`, { property_ids: propertyIds }),
    deleteUser: (id: number | string) => api.delete(`/users/${id}`),

    getLogs: (params?: any) => api.get('/logs', { params }),
};

// ============================================
// MAINTENANCE TICKET APIs
// ============================================
export const ticketApi = {
    getAll: (params?: any) => api.get('/tickets', { params }),
    getStats: (params?: any) => api.get('/tickets/stats', { params }),
    getDetail: (id: number | string) => api.get(`/tickets/${id}`),
    create: (data: any) => api.post('/tickets', data),
    assign: (id: number | string, data: any) => api.post(`/tickets/${id}/assign`, data),
    updateStatus: (id: number | string, data: any) => api.post(`/tickets/${id}/status`, data),
    close: (id: number | string, data: any) => api.post(`/tickets/${id}/close`, data),
};

// ============================================
// INVOICE & BILLING APIs
// ============================================
export const invoiceApi = {
    getAll: (params?: any) => api.get('/invoices', { params }),
    getStats: (params?: any) => api.get('/invoices/stats', { params }),
    getDetail: (id: number | string) => api.get(`/invoices/${id}`),

    // Generate Billing Cycle
    generate: (data: any) => api.post('/billing-cycles/generate', data),

    // Actions
    recordPayment: (id: number | string, data: any) => api.post(`/invoices/${id}/payments`, data),
    sendReminder: (id: number | string, data: any) => api.post(`/invoices/${id}/reminders`, data),
    recordUtilities: (id: number | string, data: any) => api.post(`/invoices/${id}/utilities`, data),
};

// ============================================
// BLOCK APIs
// ============================================
export const blockApi = {
    getByProperty: (propertyId: number | string) => api.get(`/properties/${propertyId}/blocks`),
    create: (propertyId: number | string, data: any) => api.post(`/properties/${propertyId}/blocks`, data),
    update: (blockId: number | string, data: any) => api.patch(`/blocks/${blockId}`, data),
};

// ============================================
// TEMPLATE APIs
// ============================================
export const templateApi = {
    getAll: (params?: any) => api.get('/templates', { params }),
    create: (data: any) => api.post('/templates', data),
    update: (id: number | string, data: any) => api.patch(`/templates/${id}`, data),
    preview: (id: number | string, sample: any) => api.post(`/templates/${id}/preview`, { sample }),
};

// ============================================
// CEO COMMAND CENTER APIs
// ============================================
export interface CeoOverviewParams {
    property_id?: number;
    range?: '7d' | '30d' | '90d';
}

export interface CeoWorkboardParams {
    property_id?: number;
    limit?: number;
}

export const ceoApi = {
    // Get CEO overview with KPIs
    getOverview: (params?: CeoOverviewParams) => api.get('/ceo/overview', { params }),
    // Get CEO workboard (3 priority lists)
    getWorkboard: (params?: CeoWorkboardParams) => api.get('/ceo/workboard', { params }),
};

// ============================================
// AI ASSISTANT APIs
// ============================================
export interface AiBriefParams {
    property_id?: number;
    range?: '7d' | '30d' | '90d';
    mode?: 'quick' | 'deep';
}

export interface AiChatParams {
    context: {
        type: 'ceo' | 'billing' | 'room' | 'tenant' | 'ticket';
        id?: number;
        property_id?: number;
    };
    message: string;
    mode?: 'quick' | 'deep';
}

export const aiApi = {
    // Get AI brief for CEO (decision + insights + actions)
    getCeoBrief: (data: AiBriefParams) => api.post('/ceo/ai/brief', data),
    // Chat with AI assistant
    chat: (data: AiChatParams) => api.post('/ai/chat', data),
};

// ============================================
// DASHBOARD APIs
// ============================================
export const dashboardApi = {
    getKPIs: (propertyId?: number) => api.get('/dashboard/kpis', { params: { property_id: propertyId } }),
    getWorklist: (propertyId?: number) => api.get('/dashboard/worklist', { params: { property_id: propertyId } }),
    getRevenueTrend: (propertyId?: number, days?: number) =>
        api.get('/dashboard/revenue-trend', { params: { property_id: propertyId, days } }),
};

// ============================================
// SYSTEM SETTINGS APIs
// ============================================
export const systemApi = {
    getSettings: () => api.get('/settings'),
    updateSettings: (settings: any) => api.post('/settings', { settings }),
};

export default api;
