
import { useState, useCallback } from 'react';
import { contractApi, RenewContractData, EndContractData, MoveRoomData } from '../services/api';

export interface Contract {
    id: string | number;
    room_id: number;
    tenant_id: number;
    start_date: string;
    end_date?: string;
    billing_day: number;
    rent_amount: number;
    deposit_amount: number;
    status: 'active' | 'ended' | 'moved';
    room?: any;
    tenant?: any;
    created_at?: string;
    updated_at?: string;
}

interface UseContractsResult {
    contracts: Contract[];
    loading: boolean;
    error: string | null;
    fetchContracts: (propertyId: number, query?: string) => Promise<void>;
    renewContract: (contractId: number, data: RenewContractData) => Promise<Contract | null>;
    endContract: (contractId: number, data: EndContractData) => Promise<Contract | null>;
    moveRoom: (contractId: number, data: MoveRoomData) => Promise<any>;
    refreshContracts: () => Promise<void>;
}

export const useContracts = (): UseContractsResult => {
    const [contracts, setContracts] = useState<Contract[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentPropertyId, setCurrentPropertyId] = useState<number | null>(null);
    const [currentQuery, setCurrentQuery] = useState<string>('');

    const fetchContracts = useCallback(async (propertyId: number, query: string = '') => {
        setLoading(true);
        setError(null);
        setCurrentPropertyId(propertyId);
        setCurrentQuery(query);

        try {
            const params: any = {};
            if (query) params.q = query;

            const response = await contractApi.getByProperty(propertyId, params);
            const data = response.data;

            if (data.data) {
                setContracts(data.data);
            } else {
                setContracts(Array.isArray(data) ? data : []);
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to fetch contracts');
            console.error('Error fetching contracts:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    const renewContract = async (contractId: number, data: RenewContractData): Promise<Contract | null> => {
        setLoading(true);
        setError(null);

        try {
            const response = await contractApi.renew(contractId, data);
            const renewed = response.data.contract;

            setContracts(prev => prev.map(c => c.id === contractId ? renewed : c));

            return renewed;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to renew contract');
            console.error('Error renewing contract:', err);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const endContract = async (contractId: number, data: EndContractData): Promise<Contract | null> => {
        setLoading(true);
        setError(null);

        try {
            const response = await contractApi.end(contractId, data);
            const ended = response.data.contract;

            setContracts(prev => prev.map(c => c.id === contractId ? ended : c));

            return ended;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to end contract');
            console.error('Error ending contract:', err);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const moveRoom = async (contractId: number, data: MoveRoomData): Promise<any> => {
        setLoading(true);
        setError(null);

        try {
            const response = await contractApi.moveRoom(contractId, data);

            // Refresh contracts list after move
            if (currentPropertyId) {
                await fetchContracts(currentPropertyId, currentQuery);
            }

            return response.data;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to move room');
            console.error('Error moving room:', err);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const refreshContracts = useCallback(async () => {
        if (currentPropertyId) {
            await fetchContracts(currentPropertyId, currentQuery);
        }
    }, [currentPropertyId, currentQuery, fetchContracts]);

    return {
        contracts,
        loading,
        error,
        fetchContracts,
        renewContract,
        endContract,
        moveRoom,
        refreshContracts,
    };
};
