import { useState, useEffect } from 'react';
import { dashboardApi } from '../services/api';

export interface DashboardKPIs {
    occupancy: {
        rate: number;
        occupied: number;
        vacant: number;
        total: number;
    };
    revenue: {
        expected: number;
        collected: number;
        rate: number;
        formatted: {
            expected: string;
            collected: string;
        };
    };
    overdue: {
        count: number;
        trend: string;
    };
    ar: {
        total: number;
        formatted: string;
    };
    maintenance: {
        open: number;
        overdue: number;
    };
}

export interface WorklistTask {
    task: string;
    room: string;
    amount: string;
    type: string;
    icon: string;
    color: string;
    priority: string;
}

export interface RevenueTrendPoint {
    name: string;
    collected: number;
    expected: number;
}

export function useDashboard(propertyId?: number) {
    const [kpis, setKPIs] = useState<DashboardKPIs | null>(null);
    const [worklist, setWorklist] = useState<WorklistTask[]>([]);
    const [revenueTrend, setRevenueTrend] = useState<RevenueTrendPoint[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            setError(null);

            const [kpisRes, worklistRes, trendRes] = await Promise.all([
                dashboardApi.getKPIs(propertyId),
                dashboardApi.getWorklist(propertyId),
                dashboardApi.getRevenueTrend(propertyId, 30)
            ]);

            setKPIs(kpisRes.data);
            setWorklist(worklistRes.data.tasks || []);
            setRevenueTrend(trendRes.data || []);
        } catch (err: any) {
            console.error('Dashboard fetch error:', err);
            setError(err.message || 'Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, [propertyId]);

    return {
        kpis,
        worklist,
        revenueTrend,
        loading,
        error,
        refresh: fetchDashboardData
    };
}
