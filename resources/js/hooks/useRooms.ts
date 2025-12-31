
import { useState, useEffect, useCallback } from 'react';
import { roomApi, RoomFilters, CreateRoomData, UpdateRoomData, CheckInData, CheckOutData, SetStatusData, CreateTicketData } from '../services/api';
import { Room } from '../types';

interface UseRoomsResult {
    rooms: Room[];
    loading: boolean;
    error: string | null;
    totalRooms: number;
    currentPage: number;
    lastPage: number;
    fetchRooms: (propertyId: number, filters?: RoomFilters) => Promise<void>;
    createRoom: (data: CreateRoomData) => Promise<Room | null>;
    updateRoom: (roomId: number, data: UpdateRoomData) => Promise<Room | null>;
    deleteRoom: (roomId: number) => Promise<boolean>;
    setRoomStatus: (roomId: number, status: 'vacant' | 'occupied' | 'maintenance' | 'reserved') => Promise<Room | null>;
    checkIn: (roomId: number, data: CheckInData) => Promise<any>;
    checkOut: (roomId: number, data: CheckOutData) => Promise<any>;
    createTicket: (roomId: number, data: CreateTicketData) => Promise<any>;
    refreshRooms: () => Promise<void>;
}

export const useRooms = (initialPropertyId?: number): UseRoomsResult => {
    const [rooms, setRooms] = useState<Room[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [totalRooms, setTotalRooms] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [currentPropertyId, setCurrentPropertyId] = useState<number | null>(initialPropertyId || null);
    const [currentFilters, setCurrentFilters] = useState<RoomFilters>({});

    // Transform backend room data to match frontend expectations
    const transformRoom = (room: any): Room => {
        return {
            ...room,
            name: room.code || room.name, // Use 'code' as 'name' for display
            price: room.price_month || room.price,
            status: room.status === 'empty' ? 'vacant' : room.status, // Normalize status
        };
    };

    const fetchRooms = useCallback(async (propertyId: number, filters: RoomFilters = {}) => {
        setLoading(true);
        setError(null);
        setCurrentPropertyId(propertyId);
        setCurrentFilters(filters);

        try {
            const response = await roomApi.getByProperty(propertyId, filters);
            const data = response.data;

            // Handle Laravel pagination response
            if (data.data) {
                setRooms(data.data.map(transformRoom));
                setTotalRooms(data.total || data.data.length);
                setCurrentPage(data.current_page || 1);
                setLastPage(data.last_page || 1);
            } else {
                // Handle non-paginated response
                setRooms(Array.isArray(data) ? data.map(transformRoom) : []);
                setTotalRooms(Array.isArray(data) ? data.length : 0);
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to fetch rooms');
            console.error('Error fetching rooms:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    const refreshRooms = useCallback(async () => {
        if (currentPropertyId) {
            await fetchRooms(currentPropertyId, currentFilters);
        }
    }, [currentPropertyId, currentFilters, fetchRooms]);

    const createRoom = async (data: CreateRoomData): Promise<Room | null> => {
        setLoading(true);
        setError(null);

        try {
            const response = await roomApi.create(data);
            const newRoom = transformRoom(response.data.room);

            // Add to local state
            setRooms(prev => [...prev, newRoom]);
            setTotalRooms(prev => prev + 1);

            return newRoom;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to create room');
            console.error('Error creating room:', err);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const updateRoom = async (roomId: number, data: UpdateRoomData): Promise<Room | null> => {
        setLoading(true);
        setError(null);

        try {
            const response = await roomApi.update(roomId, data);
            const updatedRoom = transformRoom(response.data.room);

            // Update local state
            setRooms(prev => prev.map(r => r.id === roomId ? updatedRoom : r));

            return updatedRoom;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to update room');
            console.error('Error updating room:', err);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const deleteRoom = async (roomId: number): Promise<boolean> => {
        setLoading(true);
        setError(null);

        try {
            await roomApi.delete(roomId);

            // Remove from local state
            setRooms(prev => prev.filter(r => r.id !== roomId));
            setTotalRooms(prev => prev - 1);

            return true;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to delete room');
            console.error('Error deleting room:', err);
            return false;
        } finally {
            setLoading(false);
        }
    };

    const setRoomStatus = async (roomId: number, status: 'vacant' | 'occupied' | 'maintenance' | 'reserved'): Promise<Room | null> => {
        setLoading(true);
        setError(null);

        try {
            const response = await roomApi.setStatus(roomId, { status });
            const updatedRoom = transformRoom(response.data.room);

            // Update local state
            setRooms(prev => prev.map(r => r.id === roomId ? updatedRoom : r));

            return updatedRoom;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to set room status');
            console.error('Error setting room status:', err);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const checkIn = async (roomId: number, data: CheckInData): Promise<any> => {
        setLoading(true);
        setError(null);

        try {
            const response = await roomApi.checkIn(roomId, data);

            // Update room status in local state
            if (response.data.room) {
                const updatedRoom = transformRoom(response.data.room);
                setRooms(prev => prev.map(r => r.id === roomId ? updatedRoom : r));
            }

            return response.data;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to check in');
            console.error('Error checking in:', err);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const checkOut = async (roomId: number, data: CheckOutData): Promise<any> => {
        setLoading(true);
        setError(null);

        try {
            const response = await roomApi.checkOut(roomId, data);

            // Update room status in local state
            if (response.data.room) {
                const updatedRoom = transformRoom(response.data.room);
                setRooms(prev => prev.map(r => r.id === roomId ? updatedRoom : r));
            }

            return response.data;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to check out');
            console.error('Error checking out:', err);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const createTicket = async (roomId: number, data: CreateTicketData): Promise<any> => {
        setLoading(true);
        setError(null);

        try {
            const response = await roomApi.createTicket(roomId, data);

            // Optionally mark room as having maintenance issue
            setRooms(prev => prev.map(r =>
                r.id === roomId ? { ...r, hasMaintenanceIssue: true } : r
            ));

            return response.data;
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to create ticket');
            console.error('Error creating ticket:', err);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    return {
        rooms,
        loading,
        error,
        totalRooms,
        currentPage,
        lastPage,
        fetchRooms,
        createRoom,
        updateRoom,
        deleteRoom,
        setRoomStatus,
        checkIn,
        checkOut,
        createTicket,
        refreshRooms,
    };
};
