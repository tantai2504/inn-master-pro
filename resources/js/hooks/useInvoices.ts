import { useState, useCallback } from 'react';
import { invoiceApi } from '../services/api';
import { Invoice } from '../types';

export const useInvoices = (propertyId?: number) => {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchInvoices = useCallback(async (params?: any) => {
        setLoading(true);
        setError(null);
        try {
            // Ensure distinct API calls are handled safely
            const listPromise = invoiceApi.getAll({ property_id: propertyId, ...params });
            const statsPromise = invoiceApi.getStats({ property_id: propertyId, month: params?.month });

            // Parallel fetch but handle rejections
            const [listRes, statsRes] = await Promise.allSettled([listPromise, statsPromise]);

            if (listRes.status === 'fulfilled') {
                setInvoices(listRes.value.data.data || []);
            } else {
                console.error("Invoice List Error:", listRes.reason);
                setError("Không thể tải danh sách hóa đơn");
            }

            if (statsRes.status === 'fulfilled') {
                setStats(statsRes.value.data);
            } else {
                console.error("Invoice Stats Error:", statsRes.reason);
            }
        } catch (err: any) {
            setError(err.message || 'Lỗi hệ thống');
        } finally {
            setLoading(false);
        }
    }, [propertyId]);

    const generateInvoices = async (data: any) => {
        try {
            const res = await invoiceApi.generate({ ...data, property_id: propertyId });
            return res.data;
        } catch (err: any) {
            console.error(err);
            throw err;
        }
    };

    const recordPayment = async (id: number | string, data: any) => {
        try {
            const res = await invoiceApi.recordPayment(id, data);
            return res.data;
        } catch (err: any) {
            console.error(err);
            throw err;
        }
    };

    const sendReminder = async (id: number | string, data: any) => {
        try {
            const res = await invoiceApi.sendReminder(id, data);
            return res.data;
        } catch (err: any) {
            console.error(err);
            throw err;
        }
    };

    const recordUtilities = async (id: number | string, data: any) => {
        try {
            const res = await invoiceApi.recordUtilities(id, data);
            return res.data;
        } catch (err: any) {
            console.error(err);
            throw err;
        }
    };

    return {
        invoices,
        stats,
        loading,
        error,
        fetchInvoices,
        generateInvoices,
        recordPayment,
        sendReminder,
        recordUtilities
    };
};
