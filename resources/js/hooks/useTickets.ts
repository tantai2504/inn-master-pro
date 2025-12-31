import { useState, useCallback } from 'react';
import { ticketApi } from '../services/api';
import { MaintenanceTicket } from '../types';

export const useTickets = (propertyId?: number) => {
    const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
    const [ticketStats, setTicketStats] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchTickets = useCallback(async (params?: any) => {
        setLoading(true);
        setError(null);
        const p = { property_id: propertyId, ...params };

        try {
            const listRes = await ticketApi.getAll(p);
            setTickets(listRes.data.data || []);
        } catch (err: any) {
            console.error(err);
            setError(err.message || 'Lỗi tải dữ liệu bảo trì');
        }

        try {
            const statsRes = await ticketApi.getStats({ property_id: propertyId });
            setTicketStats(statsRes.data || {});
        } catch (err: any) {
            console.error("Stats Error:", err);
        }

        setLoading(false);
    }, [propertyId]);

    const createTicket = async (data: any) => {
        try {
            const res = await ticketApi.create({ ...data, property_id: propertyId });
            await fetchTickets();
            return res.data;
        } catch (err: any) {
            const msg = err.response?.data?.message || err.message;
            alert(`Lỗi tạo ticket: ${msg}`);
            return null;
        }
    };

    const assignTicket = async (id: string, userId?: number, me?: boolean) => {
        try {
            await ticketApi.assign(id, { assigned_to_user_id: userId, me });
            await fetchTickets();
            return true;
        } catch (err: any) {
            alert(`Lỗi assign: ${err.response?.data?.message || err.message}`);
            return false;
        }
    }

    const updateTicketStatus = async (id: string, status: string, note?: string) => {
        try {
            await ticketApi.updateStatus(id, { status, note });
            await fetchTickets();
            return true;
        } catch (err: any) {
            alert(`Lỗi cập nhật trạng thái: ${err.response?.data?.message || err.message}`);
            return false;
        }
    }

    const closeTicket = async (id: string, note: string, cost?: number) => {
        try {
            await ticketApi.close(id, { close_note: note, cost_amount: cost });
            await fetchTickets();
            return true;
        } catch (err: any) {
            alert(`Lỗi đóng ticket: ${err.response?.data?.message || err.message}`);
            return false;
        }
    }

    return {
        tickets,
        ticketStats,
        loading,
        error,
        fetchTickets,
        createTicket,
        assignTicket,
        updateTicketStatus,
        closeTicket,
        setTickets
    };
};
