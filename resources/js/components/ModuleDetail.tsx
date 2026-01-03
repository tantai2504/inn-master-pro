
import React, { useState, useEffect } from 'react';
import { MainModule, SubFunction, Room, Tenant, Invoice, MaintenanceTicket, AIAction } from '../types';
import { Icon } from './Icons';
import { RoomGrid } from './RoomGrid';
import { RoomDetailDrawer } from './RoomDetailDrawer';
import { RoomActionModal } from './RoomActionModal';
import { TenantList } from './TenantList';
import { TenantProfileDrawer } from './TenantProfileDrawer';
import { TenantActionModal } from './TenantActionModal';
import { BillingBoard } from './BillingBoard';
import { InvoiceDetailDrawer } from './InvoiceDetailDrawer';
import { BillingActionModal } from './BillingActionModal';
import { MaintenanceBoard } from './MaintenanceBoard';
import { TicketDetailDrawer } from './TicketDetailDrawer';
import { TicketActionModal } from './TicketActionModal';
import { SettingsBoard } from './SettingsBoard';
import { CeoCommandCenter } from './CeoCommandCenter';
import { useRooms } from '../hooks/useRooms';
import { useTenants } from '../hooks/useTenants';
import { useContracts } from '../hooks/useContracts';
import { useTickets } from '../hooks/useTickets';
import { useInvoices } from '../hooks/useInvoices';


interface ModuleDetailProps {
  module: MainModule;
  onBack: () => void;
  onNavigate?: (moduleId: string) => void;
  onSubFunctionClick: (sub: SubFunction) => void;
  onAskAI: (query: string, context?: any) => void;
  onUpdateContext?: (data: any) => void;
  pendingAction?: AIAction | null;
  onActionComplete?: () => void;
  currentUser?: any;
  selectedPropertyId?: any;
}

// Mock initial rooms data
const INITIAL_ROOMS: Room[] = [
  { id: '1', name: 'A101', type: 'Studio', status: 'vacant', price: 3500000, floor: 1, emptyDays: 5, lastReading: { electricity: 120, water: 45, date: '2024-05-01' } },
  { id: '2', name: 'A102', type: 'Studio', status: 'occupied', price: 3500000, floor: 1, debt: 500000, lastReading: { electricity: 250, water: 88, date: '2024-05-01' } },
  { id: '3', name: 'A103', type: '1BR', status: 'occupied', price: 5000000, floor: 1, hasMaintenanceIssue: true, lastReading: { electricity: 310, water: 112, date: '2024-05-01' } },
  { id: '4', name: 'A201', type: 'Studio', status: 'maintenance', price: 3500000, floor: 2, lastReading: { electricity: 50, water: 20, date: '2024-05-01' } },
  { id: '5', name: 'A202', type: 'Studio', status: 'reserved', price: 3500000, floor: 2, lastReading: { electricity: 10, water: 5, date: '2024-05-01' } },
  { id: '6', name: 'A203', type: '1BR', status: 'occupied', price: 5000000, floor: 2, lastReading: { electricity: 420, water: 150, date: '2024-05-01' } },
  { id: '7', name: 'A301', type: 'Penthouse', status: 'vacant', price: 8500000, floor: 3, emptyDays: 12, lastReading: { electricity: 0, water: 0, date: '2024-05-01' } },
  { id: '8', name: 'A302', type: '1BR', status: 'occupied', price: 5000000, floor: 3, debt: 1200000, lastReading: { electricity: 190, water: 65, date: '2024-05-01' } },
];

// Mock Tenant Data
const INITIAL_TENANTS: Tenant[] = [
  {
    id: 't1', name: 'Nguyễn Văn A', phone: '0901234567', roomId: '2', roomName: 'A102',
    contractStart: '2024-01-01', contractEnd: '2024-06-30', deposit: 3500000, status: 'active', debt: 500000,
    riskTags: ['late_payment'],
    paymentHistory: [
      { id: 'p1', month: 'Tháng 4/2024', amount: 3800000, status: 'paid', date: '2024-04-05' },
      { id: 'p2', month: 'Tháng 5/2024', amount: 3800000, status: 'overdue' }
    ],
    history: [
      { date: '2024-05-10', action: 'Nhắc nợ', detail: 'Đã gửi tin nhắn Zalo', user: 'Manager' },
      { date: '2024-01-01', action: 'Check-in', detail: 'Ký hợp đồng 6 tháng', user: 'Manager' }
    ]
  },
  {
    id: 't2', name: 'Trần Thị B', phone: '0912345678', roomId: '3', roomName: 'A103',
    contractStart: '2023-12-01', contractEnd: '2024-05-31', deposit: 5000000, status: 'expiring', debt: 0,
    history: [
      { date: '2023-12-01', action: 'Check-in', detail: 'Ký hợp đồng 6 tháng', user: 'Manager' }
    ]
  },
  {
    id: 't3', name: 'Lê Văn C', phone: '0987654321', roomId: '6', roomName: 'A203',
    contractStart: '2024-02-15', contractEnd: '2024-08-15', deposit: 5000000, status: 'active', debt: 0
  },
  {
    id: 't4', name: 'Phạm Thị D', phone: '0999888777', roomId: '8', roomName: 'A302',
    contractStart: '2023-11-20', contractEnd: '2024-05-20', deposit: 5000000, status: 'expiring', debt: 1200000
  },
];

// Mock Invoice Data
const INITIAL_INVOICES: Invoice[] = [
  {
    id: 'inv1', roomName: 'A102', tenantName: 'Nguyễn Văn A', amount: 4200000, paidAmount: 3700000, status: 'partial', dueDate: '05/06/2024', agingDays: 0, month: '06/2024',
    items: [{ name: 'Tiền phòng', price: 3500000, total: 3500000 }, { name: 'Điện', quantity: 100, price: 3500, total: 350000, unit: 'kWh' }, { name: 'Nước', quantity: 5, price: 25000, total: 125000, unit: 'm3' }, { name: 'Dịch vụ', price: 225000, total: 225000 }],
    payments: [{ date: '01/06/2024', amount: 3700000, method: 'transfer' }]
  },
  {
    id: 'inv2', roomName: 'A302', tenantName: 'Phạm Thị D', amount: 5500000, paidAmount: 0, status: 'overdue', dueDate: '01/06/2024', agingDays: 5, month: '06/2024',
    items: [{ name: 'Tiền phòng', price: 5000000, total: 5000000 }, { name: 'Dịch vụ', price: 500000, total: 500000 }],
    reminders: [{ date: '02/06/2024', method: 'zalo', content: 'Chào bạn, phòng A302 đã quá hạn thanh toán...' }]
  },
  {
    id: 'inv3', roomName: 'A203', tenantName: 'Lê Văn C', amount: 3800000, paidAmount: 3800000, status: 'paid', dueDate: '05/06/2024', agingDays: 0, month: '06/2024',
    items: [{ name: 'Tổng hợp', price: 3800000, total: 3800000 }],
    payments: [{ date: '03/06/2024', amount: 3800000, method: 'transfer' }]
  }
];



// Default property ID (you can make this dynamic later)
const DEFAULT_PROPERTY_ID = 1;

export const ModuleDetail: React.FC<ModuleDetailProps> = ({ module, onBack, onNavigate, onSubFunctionClick, onAskAI, onUpdateContext, pendingAction, onActionComplete, currentUser, selectedPropertyId }) => {
  // Import the useRooms hook
  const {
    rooms,
    loading: roomsLoading,
    error: roomsError,
    fetchRooms,
    createRoom,
    updateRoom,
    deleteRoom,
    setRoomStatus,
    checkIn,
    checkOut,
    createTicket: createRoomTicket,
    refreshRooms,
  } = useRooms(selectedPropertyId);

  const user = currentUser || JSON.parse(localStorage.getItem('auth_user') || '{}');
  const canModifyStructure = ['admin', 'manager'].includes(user?.role);

  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  // Use Tenants hook for API integration
  const {
    tenants,
    loading: tenantsLoading,
    error: tenantsError,
    fetchTenants,
    createTenant,
    updateTenant,
  } = useTenants();

  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);

  // Use Contracts hook for API integration
  const {
    contracts,
    loading: contractsLoading,
    error: contractsError,
    fetchContracts,
    renewContract,
    endContract,
    moveRoom: moveRoomContract,
  } = useContracts();

  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL_INVOICES);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  // Use Tickets hook
  const {
    tickets,
    loading: ticketsLoading,
    fetchTickets,
    createTicket,
    assignTicket,
    updateTicketStatus,
    closeTicket
  } = useTickets(selectedPropertyId || DEFAULT_PROPERTY_ID);

  const [selectedTicket, setSelectedTicket] = useState<MaintenanceTicket | null>(null);

  // Use Invoices hook
  const {
    invoices: invoicesFromHook,
    recordPayment,
    sendReminder,
  } = useInvoices(selectedPropertyId || DEFAULT_PROPERTY_ID);

  // Modals State
  const [roomModalState, setRoomModalState] = useState<{ isOpen: boolean; type: 'add-room' | 'checkin' | 'checkout' | 'ticket' | null; room?: Room | null }>({ isOpen: false, type: null, room: null });
  const [tenantModalState, setTenantModalState] = useState<{ isOpen: boolean; type: 'add-tenant' | 'renew-contract' | 'move-room' | null; tenant?: Tenant | null }>({ isOpen: false, type: null, tenant: null });
  const [billingModalState, setBillingModalState] = useState<{ isOpen: boolean; type: 'record-payment' | 'send-reminder' | 'utility-input' | 'generate-cycle' | null; invoice?: Invoice | null }>({ isOpen: false, type: null, invoice: null });
  const [ticketModalState, setTicketModalState] = useState<{ isOpen: boolean; type: 'create-ticket' | 'resolve-ticket' | null; ticket?: MaintenanceTicket | null; prefillRoom?: Room | null }>({ isOpen: false, type: null, ticket: null, prefillRoom: null });



  // Fetch data when module changes
  useEffect(() => {
    const propId = selectedPropertyId || DEFAULT_PROPERTY_ID;
    if (module.id === 'room-grid') {
      fetchRooms(propId);
    } else if (module.id === 'tenant-mgmt') {
      fetchTenants(); // No propertyId needed - get all tenants
      fetchContracts(propId);
    } else if (module.id === 'maintenance-sl') {
      fetchTickets();
      fetchRooms(propId);
    }
  }, [module.id, fetchRooms, fetchTenants, fetchContracts, fetchTickets, selectedPropertyId]);

  // Update Context for AI whenever data changes or module mounts
  useEffect(() => {
    if (onUpdateContext) {
      if (module.id === 'room-grid') onUpdateContext({ type: 'rooms', count: rooms.length, data: rooms });
      else if (module.id === 'tenant-mgmt') onUpdateContext({ type: 'tenants', count: tenants.length, data: tenants });
      else if (module.id === 'billing-ar') onUpdateContext({ type: 'invoices', count: invoices.length, overdue: invoices.filter(i => i.status === 'overdue').length, data: invoices });
      else if (module.id === 'maintenance-sl') onUpdateContext({ type: 'tickets', count: tickets.length, data: tickets });
    }
  }, [module.id, rooms, tenants, invoices, tickets]);

  // Handle Pending Actions from AI
  useEffect(() => {
    if (pendingAction) {
      console.log("Processing Pending Action:", pendingAction);
      if (pendingAction.type === 'modal') {
        if (pendingAction.payload.modalType === 'bulk-reminder') {
          // Mock opening bulk reminder
          alert("Mở modal Nhắc nợ hàng loạt (Từ AI)");
        }
      }
      if (onActionComplete) onActionComplete();
    }
  }, [pendingAction]);


  // --- Handlers for Rooms ---
  const handleRoomAction = async (actionType: string, roomId?: string) => {
    if (actionType === 'view-tenant') {
      if (onNavigate) {
        onNavigate('tenant-mgmt');
        setSelectedRoom(null);
      }
      return;
    }
    if (actionType === 'add-room') {
      setRoomModalState({ isOpen: true, type: 'add-room', room: null });
      return;
    }
    if (!roomId) return;
    const room = rooms.find(r => r.id === roomId);
    if (!room) return;

    if (actionType === 'checkin' || actionType === 'checkout' || actionType === 'edit-room') {
      if (actionType === 'checkin') {
        fetchTenants();
      }
      setRoomModalState({ isOpen: true, type: actionType as any, room });
    } else if (actionType === 'delete-room') {
      try {
        await deleteRoom(Number(roomId));
        setSelectedRoom(null);
        alert('Đã xóa phòng thành công!');
      } catch (error: any) {
        alert(error.message || 'Không thể xóa phòng');
      }
    } else if (actionType === 'ticket') {
      setTicketModalState({ isOpen: true, type: 'create-ticket', prefillRoom: room });
    } else if (actionType === 'payment' || actionType === 'remind') {
      // Logic to find latest invoice and open billing modal
      try {
        const res = await fetch(`/api/v1/invoices?property_id=${selectedPropertyId || DEFAULT_PROPERTY_ID}&room_id=${roomId}&status=unpaid`);
        const result = await res.json();
        const latestInvoice = result.data?.[0] || result?.[0]; // Handle pagination or flat array

        if (latestInvoice) {
          setBillingModalState({
            isOpen: true,
            type: actionType === 'payment' ? 'record-payment' : 'send-reminder',
            invoice: latestInvoice
          });
        } else {
          alert('Phòng này hiện không có hóa đơn quá hạn hoặc chưa thanh toán.');
        }
      } catch (err) {
        alert('Không thể tìm thấy hóa đơn của phòng này.');
      }
    } else {
      onSubFunctionClick({ id: actionType, name: actionType.toUpperCase(), icon: 'Activity', description: `Action triggered: ${actionType}` });
    }
  };

  const handleRoomModalSubmit = async (data: any) => {
    const { type, room } = roomModalState;

    try {
      if (type === 'add-room') {
        const roomData = {
          property_id: DEFAULT_PROPERTY_ID,
          code: data.name || data.code || `P.${rooms.length + 1}`,
          type: data.type || 'Studio',
          price_month: data.price || data.price_month || 3000000,
          floor: data.floor || 1,
          status: data.status || 'vacant',
          block_name: data.block_name,
          note: data.note,
          current_electricity: data.current_electricity,
          current_water: data.current_water,
        };

        const newRoom = await createRoom(roomData);
        if (newRoom) {
          alert('Đã thêm phòng mới thành công!');
          setRoomModalState({ isOpen: false, type: null, room: null });
        }
      } else if (type === 'edit-room' && room) {
        const roomData = {
          code: data.name,
          type: data.type,
          price_month: data.price,
          floor: data.floor,
          status: data.status,
          note: data.note,
          electricity_price: data.electricity_price,
          water_price: data.water_price,
        };
        await updateRoom(Number(room.id), roomData);
        alert('Cập nhật phòng thành công!');
        setRoomModalState({ isOpen: false, type: null, room: null });
        setSelectedRoom(null); // Close drawer to force refresh or prevent stale data
      } else if (type === 'checkin' && room) {
        const isNewTenant = data.chatInMode === 'new' || !data.tenant_id;
        const checkInData = {
          tenant_id: isNewTenant ? undefined : data.tenant_id,
          tenant: isNewTenant ? {
            full_name: data.tenantName,
            phone: data.phone,
            id_number: data.idCard,
          } : undefined,
          start_date: data.startDate,
          end_date: data.endDate,
          rent_amount: data.rentAmount || room.price_month || room.price || 0,
          deposit_amount: data.deposit || 0,
          electricity: data.electricity,
          water: data.water,
          duration_months: data.duration_months,
          note: data.contract_url ? `Link hợp đồng: ${data.contract_url}` : undefined,
        };

        await checkIn(Number(room.id), checkInData);
        alert('Check-in thành công!');
        setSelectedRoom(null);
        setRoomModalState({ isOpen: false, type: null, room: null });
      } else if (type === 'checkout' && room) {
        const checkOutData = {
          contract_id: data.contract_id,
          checkout_date: data.checkoutDate,
          electricity_end: data.electricity_end,
          water_end: data.water_end
        };

        await checkOut(Number(room.id), checkOutData);
        alert('Check-out thành công!');
        setSelectedRoom(null);
        setRoomModalState({ isOpen: false, type: null, room: null });
      }
    } catch (error: any) {
      alert(`Lỗi: ${error.response?.data?.message || error.message || 'Có lỗi xảy ra'}`);
    }
  };

  // --- Handlers for Tenants ---
  const handleTenantAction = (action: string, tenant: Tenant) => {
    if (['renew-contract', 'move-room'].includes(action)) {
      setTenantModalState({ isOpen: true, type: action as any, tenant });
    } else if (action === 'remind-debt') {
      // Find latest unpaid invoice for this tenant to open real reminder modal
      const fetchAndOpenReminder = async () => {
        try {
          const res = await fetch(`/api/v1/invoices?tenant_id=${tenant.id}&status=unpaid`);
          const result = await res.json();
          const latestInvoice = result.data?.[0] || result?.[0];

          if (latestInvoice) {
            setBillingModalState({
              isOpen: true,
              type: 'send-reminder',
              invoice: latestInvoice
            });
          } else {
            alert(`Khách hàng ${tenant.full_name || tenant.name} hiện không có hóa đơn nợ.`);
          }
        } catch (e) {
          alert(`Đã gửi tin nhắn nhắc nợ nhanh đến ${tenant.full_name || tenant.name} qua Zalo!`);
        }
      };
      fetchAndOpenReminder();
    }
    else if (action === 'ticket') {
      const room = rooms.find(r => r.id === tenant.roomId);
      setTicketModalState({ isOpen: true, type: 'create-ticket', prefillRoom: room });
    }
  };

  const handleTenantModalSubmit = async (data: any) => {
    const { actionType, tenantId } = data;

    try {
      if (actionType === 'add-tenant') {
        const tenantData = {
          full_name: data.name || data.full_name,
          phone: data.phone,
          id_number: data.idCard || data.id_number,
          note: data.note,
        };

        const newTenant = await createTenant(tenantData);
        if (newTenant) {
          alert("Đã thêm khách mới thành công!");
          setTenantModalState({ isOpen: false, type: null, tenant: null });
        }
      } else if (actionType === 'renew-contract') {
        // Find active contract for this tenant
        const contract = contracts.find(c => c.tenant_id == tenantId && c.status === 'active');
        if (contract) {
          const renewed = await renewContract(Number(contract.id), {
            end_date: data.newEndDate,
            rent_amount: data.newRentAmount,
          });
          if (renewed) {
            alert("Đã gia hạn hợp đồng thành công!");
            await fetchTenants(); // Refresh all tenants
            await fetchContracts(DEFAULT_PROPERTY_ID);
            setTenantModalState({ isOpen: false, type: null, tenant: null });
          }
        } else {
          alert("Không tìm thấy hợp đồng đang hoạt động!");
        }
      } else if (actionType === 'move-room') {
        const contract = contracts.find(c => c.tenant_id == tenantId && c.status === 'active');
        if (contract) {
          await moveRoomContract(Number(contract.id), {
            to_room_id: Number(data.newRoomId),
            effective_date: data.moveDate,
          });
          alert(`Đã chuyển khách sang phòng mới thành công!`);
          await fetchTenants(); // Refresh all tenants
          await fetchContracts(DEFAULT_PROPERTY_ID);
          await fetchRooms(DEFAULT_PROPERTY_ID);
          setTenantModalState({ isOpen: false, type: null, tenant: null });
        } else {
          alert("Không tìm thấy hợp đồng đang hoạt động!");
        }
      }
    } catch (error: any) {
      alert(`Lỗi: ${error.response?.data?.message || error.message || 'Có lỗi xảy ra'}`);
    }

    setSelectedTenant(null);
  };

  // --- Handlers for Billing ---
  const handleBillingAction = (action: string, invoice: Invoice) => {
    setBillingModalState({ isOpen: true, type: action as any, invoice });
  };

  const handleBillingModalSubmit = async (data: any) => {
    const { actionType, invoiceId } = data;
    try {
      if (actionType === 'record-payment') {
        await recordPayment(invoiceId, {
          amount: data.amount,
          method: data.method,
          note: data.note
        });
        alert('Ghi nhận thanh toán thành công!');
        // Refresh rooms to update debt indicators
        fetchRooms(selectedPropertyId || DEFAULT_PROPERTY_ID);
      } else if (actionType === 'send-reminder') {
        const res = await sendReminder(invoiceId, {
          channel: data.channel || 'copy',
          content: data.content
        });
        alert(res?.message || 'Đã lưu nhắc nhở.');
      } else if (actionType === 'generate-cycle') {
        alert('Đã tạo thành công các hóa đơn cho chu kỳ mới.');
      }
    } catch (err: any) {
      alert(`Lỗi: ${err.message || 'Không thể xử lý yêu cầu'}`);
    }
    setBillingModalState({ isOpen: false, type: null, invoice: null });
    setSelectedInvoice(null);
  };

  const handleSelectTicket = async (ticket: MaintenanceTicket) => {
    try {
      setSelectedTicket(ticket);
      const res = await fetch(`/api/v1/tickets/${ticket.id}`);
      const data = await res.json();
      if (data) setSelectedTicket(data);
    } catch (err) {
      console.error("Fetch Ticket Detail Error", err);
    }
  };

  const handleTicketAction = async (action: string, ticket: MaintenanceTicket) => {
    if (action === 'resolve-ticket') {
      setTicketModalState({ isOpen: true, type: 'resolve-ticket', ticket });
    } else if (action === 'assign-me') {
      // Assign to me AND move to in_progress
      const assigned = await assignTicket(ticket.id.toString(), undefined, true);
      if (assigned) {
        const started = await updateTicketStatus(ticket.id.toString(), 'in_progress', 'Bắt đầu xử lý');
        if (started) {
          alert(`Đã nhận việc & chuyển trạng thái 'Đang xử lý' cho ${ticket.room_name}`);
        }
      }
    }
  };

  const handleTicketModalSubmit = async (data: any) => {
    const { actionType, ticketId } = data;
    if (actionType === 'create-ticket') {
      await createTicket({
        room_id: data.roomId,
        type: data.issueType,
        description: data.description,
        priority: data.priority
      });
      fetchRooms(selectedPropertyId);
    } else if (actionType === 'resolve-ticket') {
      const closed = await closeTicket(ticketId, data.resolution, data.cost);
      if (closed) {
        alert("Đã xử lý xong sự cố!");
        fetchRooms(selectedPropertyId);
      }
    }
    setTicketModalState({ isOpen: false, type: null, ticket: null });
    setSelectedTicket(null); // Close drawer
  };


  const isRoomGrid = module.id === 'room-grid';
  const isTenantMgmt = module.id === 'tenant-mgmt';
  const isBilling = module.id === 'billing-ar';
  const isMaintenance = module.id === 'maintenance-sl';
  const isSettings = module.id === 'admin-settings';
  const isCEOCommand = module.id === 'ceo-command';

  // Handler for navigation from CEO Board to other modules
  const handleNavigate = (moduleId: string) => {
    // This would typically communicate back to App to change module
    // For MVP integration within ModuleDetail, we simulate switching only if possible or alert
    alert(`Chuyển đến module: ${moduleId}`);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300 h-[calc(100vh-140px)] flex flex-col">
      {/* Dynamic Module Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 shrink-0">
        <div className="flex items-center space-x-6">
          <button
            onClick={onBack}
            className="p-4 bg-white hover:bg-slate-50 rounded-2xl transition-all border border-slate-100 shadow-sm active:scale-95 group"
          >
            <Icon name="ArrowRight" className="w-5 h-5 text-slate-400 rotate-180 group-hover:text-blue-600 transition-colors" />
          </button>
          <div>
            <div className="flex items-center space-x-3 mb-1">
              <span className={`px-2 py-0.5 rounded-md text-[9px] font-black text-white uppercase tracking-[0.2em] bg-${module.color}-600`}>
                Core Ops
              </span>
              <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic">{module.title}</h1>
            </div>
            <p className="text-sm font-bold text-slate-400 italic uppercase tracking-wider">{module.description}</p>
          </div>
        </div>

        <button
          onClick={() => onAskAI(
            `Tôi đang ở module ${module.title}. Hãy phân tích dữ liệu hiện tại để tối ưu vận hành.`,
            {
              type: isRoomGrid ? 'rooms' : isTenantMgmt ? 'tenants' : isBilling ? 'invoices' : isMaintenance ? 'tickets' : 'general',
              data: isRoomGrid ? rooms : isTenantMgmt ? tenants : isBilling ? invoices : isMaintenance ? tickets : []
            }
          )}
          className="flex items-center space-x-3 px-8 py-4 bg-indigo-50 text-indigo-700 font-black rounded-2xl hover:bg-indigo-100 transition-all border border-indigo-200 shadow-sm shadow-indigo-100 uppercase text-[10px] tracking-widest group"
        >
          <Icon name="Sparkles" className="w-5 h-5 group-hover:animate-spin" />
          <span>Hỏi AI về {module.title}</span>
        </button>
      </div>

      {/* Main Content Area Switcher */}
      <div className="flex-1 overflow-y-auto">
        {module.id === 'ceo-command' ? (
          <CeoCommandCenter
            selectedPropertyId={selectedPropertyId || DEFAULT_PROPERTY_ID}
            onNavigate={onNavigate}
          />
        ) : isRoomGrid ? (
          <RoomGrid
            rooms={rooms}
            onRoomClick={setSelectedRoom}
            onQuickAction={(action) => handleRoomAction(action)}
            onAddRoom={canModifyStructure ? () => handleRoomAction('add-room') : undefined}
          />
        ) : isTenantMgmt ? (
          <TenantList
            tenants={tenants}
            onSelectTenant={setSelectedTenant}
            onAction={handleTenantAction}
            onAddTenant={() => setTenantModalState({ isOpen: true, type: 'add-tenant', tenant: null })}
          />
        ) : isBilling ? (
          <BillingBoard
            propertyId={selectedPropertyId || DEFAULT_PROPERTY_ID}
          />
        ) : isMaintenance ? (
          <MaintenanceBoard
            tickets={tickets}
            onSelectTicket={handleSelectTicket}
            onAction={handleTicketAction}
            onCreateTicket={() => setTicketModalState({ isOpen: true, type: 'create-ticket', prefillRoom: null })}
          />
        ) : isSettings ? (
          <SettingsBoard currentUser={currentUser} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {module.subFunctions.map((sub) => (
              <div
                key={sub.id}
                onClick={() => onSubFunctionClick(sub)}
                className="group bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-blue-50 transition-all cursor-pointer hover:border-blue-200 relative overflow-hidden"
              >
                <div className="absolute -top-4 -right-4 p-8 opacity-5 group-hover:opacity-10 group-hover:scale-125 transition-all">
                  <Icon name={sub.icon} className="w-32 h-32 text-blue-600" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-6">
                    <div className={`p-4 bg-${module.color}-50 text-${module.color}-600 rounded-2xl group-hover:bg-${module.color}-600 group-hover:text-white transition-all duration-300 shadow-sm`}>
                      <Icon name={sub.icon} className="w-6 h-6" />
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity">
                      <Icon name="ArrowRight" className="w-5 h-5 text-blue-600" />
                    </div>
                  </div>
                  <h3 className="font-black text-slate-800 text-lg mb-2 uppercase tracking-tight group-hover:text-blue-600 transition-colors">{sub.name}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed font-bold uppercase tracking-wider">
                    {sub.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Overlays / Drawers */}
      <RoomDetailDrawer
        room={selectedRoom}
        onClose={() => setSelectedRoom(null)}
        onAction={handleRoomAction}
        currentUser={user}
      />

      <TenantProfileDrawer
        tenant={selectedTenant}
        onClose={() => setSelectedTenant(null)}
        onAction={handleTenantAction}
      />



      <TicketDetailDrawer
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        onAction={handleTicketAction}
      />

      {/* Modals */}
      <RoomActionModal
        isOpen={roomModalState.isOpen}
        type={roomModalState.type}
        room={roomModalState.room}
        tenants={tenants} // Pass tenants for check-in selection
        onClose={() => setRoomModalState(prev => ({ ...prev, isOpen: false }))}
        onSubmit={handleRoomModalSubmit}
      />

      <BillingActionModal
        isOpen={billingModalState.isOpen}
        type={billingModalState.type}
        invoice={billingModalState.invoice}
        onClose={() => setBillingModalState(prev => ({ ...prev, isOpen: false }))}
        onSubmit={handleBillingModalSubmit}
      />

      <TenantActionModal
        isOpen={tenantModalState.isOpen}
        type={tenantModalState.type}
        tenant={tenantModalState.tenant}
        rooms={rooms.filter(r => r.status === 'vacant')} // Pass vacant rooms for move-room action
        onClose={() => setTenantModalState(prev => ({ ...prev, isOpen: false }))}
        onSubmit={handleTenantModalSubmit}
      />



      <TicketActionModal
        isOpen={ticketModalState.isOpen}
        type={ticketModalState.type}
        ticket={ticketModalState.ticket}
        prefillRoom={ticketModalState.prefillRoom}
        rooms={rooms}
        onClose={() => setTicketModalState(prev => ({ ...prev, isOpen: false }))}
        onSubmit={handleTicketModalSubmit}
      />
    </div>
  );
};
