
import { useState, useCallback } from 'react';
import { tenantApi, CreateTenantData, UpdateTenantData } from '../services/api';

export interface Tenant {
    id: string | number;
    full_name: string;
    phone?: string;
    id_number?: string;
    email?: string;
    note?: string;
    contracts?: any[];
    created_at?: string;
    updated_at?: string;
}

interface UseTenantsResult {
    tenants: Tenant[];
    loading: boolean;
    error: string | null;
    fetchTenants: (propertyId?: number, query?: string) => Promise<void>;
    getTenant: (tenantId: number) => Promise<Tenant | null>;
    createTenant: (data: CreateTenantData) => Promise<Tenant | null>;
    updateTenant: (tenantId: number, data: UpdateTenantData) => Promise<Tenant | null>;
    refreshTenants: () => Promise<void>;
}

export const useTenants = (): UseTenantsResult => {
    const [tenants, setTenants] = useState<Tenant[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentPropertyId, setCurrentPropertyId] = useState<number | null>(null);
    const [currentQuery, setCurrentQuery] = useState<string>('');

    const fetchTenants = useCallback(async (propertyId?: number, query: string = '') => {
        setLoading(true);
        setError(null);
        if (propertyId) setCurrentPropertyId(propertyId);
        setCurrentQuery(query);

        try {
            const params: any = {};
            if (propertyId) params.property_id = propertyId;
            if (query) params.q = query;

            if (query) params.q = query;

            const response = await tenantApi.getAll(params);
            const data = response.data;

            if (data.data) {
                setTenants(data.data);
            } else {
                setTenants(Array.isArray(data) ? data : []);
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to fetch tenants');
        } finally {
            setLoading(false);
        }
    }, []);

    const getTenant = async (tenantId: number): Promise<Tenant | null> => {
        setLoading(true);
        setError(null);

        try {
            const response = await tenantApi.getById(tenantId);
            return response.data;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to fetch tenant');
            console.error('Error fetching tenant:', err);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const createTenant = async (data: CreateTenantData): Promise<Tenant | null> => {
        setLoading(true);
        setError(null);

        try {
            const response = await tenantApi.create(data);
            const newTenant = response.data.tenant;

            setTenants(prev => [...prev, newTenant]);

            return newTenant;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to create tenant');
            console.error('Error creating tenant:', err);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const updateTenant = async (tenantId: number, data: UpdateTenantData): Promise<Tenant | null> => {
        setLoading(true);
        setError(null);

        try {
            const response = await tenantApi.update(tenantId, data);
            const updatedTenant = response.data.tenant;

            setTenants(prev => prev.map(t => t.id === tenantId ? updatedTenant : t));

            return updatedTenant;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to update tenant');
            console.error('Error updating tenant:', err);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const refreshTenants = useCallback(async () => {
        await fetchTenants(undefined, currentQuery);
    }, [currentQuery, fetchTenants]);

    return {
        tenants,
        loading,
        error,
        fetchTenants,
        getTenant,
        createTenant,
        updateTenant,
        refreshTenants,
    };
};
