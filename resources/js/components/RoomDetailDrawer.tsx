
import React, { useEffect } from 'react';
import { useInvoices } from '../hooks/useInvoices';
import { Room, Tenant } from '../types';
import { Icon } from './Icons';

interface RoomDetailDrawerProps {
  room: Room | null;
  onClose: () => void;
  onAction: (actionType: string, roomId: string) => void;
  currentUser?: any;
}

export const RoomDetailDrawer: React.FC<RoomDetailDrawerProps> = ({ room, onClose, onAction, currentUser }) => {
  const user = currentUser || JSON.parse(localStorage.getItem('auth_user') || '{}');
  const canDelete = user?.role === 'admin';
  const canEdit = ['admin', 'manager'].includes(user?.role);
  if (!room) return null;

  const getStatusConfig = (status: Room['status']) => {
    switch (status) {
      case 'vacant': return { label: 'Phòng Trống', color: 'bg-emerald-50 text-emerald-600 border-emerald-100', dot: 'bg-emerald-500' };
      case 'occupied': return { label: 'Đang ở', color: 'bg-blue-50 text-blue-600 border-blue-100', dot: 'bg-blue-500' };
      case 'maintenance': return { label: 'Bảo trì', color: 'bg-rose-50 text-rose-600 border-rose-100', dot: 'bg-rose-500' };
      case 'reserved': return { label: 'Đã cọc', color: 'bg-amber-50 text-amber-600 border-amber-100', dot: 'bg-amber-500' };
      default: return { label: 'N/A', color: 'bg-slate-50 text-slate-500 border-slate-100', dot: 'bg-slate-400' };
    }
  };

  const config = getStatusConfig(room.status);
  const activeContract = room.contracts?.find((c: any) => c.status === 'active');
  const tenant = activeContract?.tenant;

  const formatCurrency = (val?: number) => (val || 0).toLocaleString() + 'đ';

  return (
    <div className="fixed inset-0 z-[70] overflow-hidden">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300" onClick={onClose}></div>
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-lg bg-white shadow-2xl animate-in slide-in-from-right duration-500 flex flex-col">

        {/* Modern Header */}
        <div className="p-6 border-b border-slate-100 flex items-start justify-between bg-white relative z-20">
          <div>
            <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full border ${config.color} mb-3`}>
              <div className={`w-2 h-2 rounded-full ${config.dot} animate-pulse`}></div>
              <span className="text-[10px] font-black uppercase tracking-widest">{config.label}</span>
            </div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tighter mb-1">{room.name || room.code}</h2>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              {room.type} • Tầng {room.floor} • {room.block_name || 'Block A'}
            </p>
          </div>
          <div className="flex space-x-2">
            {canDelete && (
              <button
                onClick={() => { if (confirm('Bạn có chắc chắn muốn xóa phòng này không? Hành động này không thể hoàn tác.')) onAction('delete-room', room.id as string); }}
                className="p-3 bg-rose-50 rounded-xl text-rose-400 hover:text-rose-600 hover:bg-rose-100 transition-all group"
                title="Xóa phòng (Admin only)"
              >
                <Icon name="Trash" className="w-5 h-5" />
              </button>
            )}
            {canEdit && (
              <button
                onClick={() => onAction('edit-room', room.id as string)}
                className="p-3 bg-slate-50 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all group"
                title="Chỉnh sửa thông tin"
              >
                <Icon name="Edit" className="w-5 h-5" />
              </button>
            )}
            <button onClick={onClose} className="p-3 bg-slate-50 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-all">
              <Icon name="Plus" className="w-6 h-6 rotate-45" />
            </button>
          </div>
        </div>

        {/* Quick Actions Bar */}
        <div className="grid grid-cols-4 gap-px bg-slate-100 border-b border-slate-100">
          {[
            { id: 'payment', icon: 'DollarSign', label: 'Thu tiền' },
            { id: 'ticket', icon: 'Wrench', label: 'Báo hỏng' },
            { id: 'remind', icon: 'Send', label: 'Nhắc nợ' },
            { id: 'history', icon: 'Clock', label: 'Lịch sử' },
          ].map(action => (
            <button
              key={action.id}
              onClick={() => onAction(action.id, room.id as string)}
              className="bg-white p-4 flex flex-col items-center justify-center hover:bg-slate-50 transition-colors group"
            >
              <Icon name={action.icon} className="w-5 h-5 text-slate-400 mb-2 group-hover:text-blue-600 transition-colors" />
              <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 group-hover:text-blue-600">{action.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-white pb-24">

          {/* Tenant Section - Highlighted */}
          <section>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Người đang thuê</h4>
            {room.status === 'occupied' || room.status === 'reserved' ? (
              <div
                onClick={() => tenant && onAction('view-tenant', tenant.id)}
                className="bg-gradient-to-br from-slate-50 to-white p-5 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group cursor-pointer hover:shadow-lg hover:border-blue-100 transition-all"
              >
                <div className="absolute right-0 top-0 p-5 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Icon name="Users" className="w-24 h-24 text-blue-600 -rotate-12" />
                </div>
                <div className="relative z-10 flex items-center space-x-4">
                  <div className="w-14 h-14 bg-white shadow-md rounded-2xl flex items-center justify-center text-xl font-black text-slate-800 border border-slate-100">
                    {tenant?.full_name?.substring(0, 2).toUpperCase() || "..."}
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 group-hover:text-blue-600 transition-colors">
                      {tenant?.full_name || (room.status === 'reserved' ? 'Khách đã cọc' : 'Đang cập nhật...')}
                    </h3>
                    <p className="text-sm font-bold text-slate-500 font-mono">
                      {tenant?.phone || '---'}
                    </p>
                  </div>
                </div>
                {tenant && (
                  <div className="relative z-10 mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">
                      Hợp đồng: {activeContract?.duration_months || 12} tháng
                    </span>
                    <div className="flex items-center text-blue-600 text-[10px] font-black uppercase tracking-widest group-hover:translate-x-1 transition-transform">
                      Gửi tin nhắn <Icon name="ArrowRight" className="w-3 h-3 ml-1" />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div
                onClick={() => onAction('checkin', room.id as string)}
                className="border-2 border-dashed border-slate-200 rounded-3xl p-8 flex flex-col items-center justify-center text-center hover:border-blue-400 hover:bg-blue-50 transition-all group cursor-pointer"
              >
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mb-3 group-hover:scale-110 transition-transform">
                  <Icon name="UserPlus" className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-slate-600">Phòng này đang trống</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide mt-1">Bấm để thêm khách mới</p>
              </div>
            )}
          </section>

          {/* Metrics Grid */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Tài chính & Giá</h4>
              {canEdit && (
                <button
                  onClick={() => onAction('edit-room', room.id as string)}
                  className="text-[9px] font-black text-blue-600 uppercase tracking-widest hover:underline"
                >
                  Cập nhật
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 bg-slate-50 rounded-3xl border border-slate-100">
                <div className="flex items-center space-x-2 mb-2">
                  <Icon name="Tag" className="w-4 h-4 text-slate-400" />
                  <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Giá thuê phòng</span>
                </div>
                <p className="text-xl font-black text-slate-800 tracking-tight">{formatCurrency(room.price || room.price_month)}</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">/ tháng</p>
              </div>
              <div className={`p-5 rounded-3xl border ${room.debt && room.debt > 0 ? 'bg-rose-50 border-rose-100' : 'bg-emerald-50 border-emerald-100'}`}>
                <div className="flex items-center space-x-2 mb-2">
                  <Icon name="AlertCircle" className={`w-4 h-4 ${room.debt && room.debt > 0 ? 'text-rose-500' : 'text-emerald-500'}`} />
                  <span className={`text-[10px] font-black uppercase tracking-widest ${room.debt && room.debt > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>Công nợ</span>
                </div>
                <p className={`text-xl font-black tracking-tight ${room.debt && room.debt > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{' '}{room.debt ? formatCurrency(room.debt) : '0đ'}</p>
                <p className={`text-[10px] font-bold mt-1 ${room.debt && room.debt > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {room.debt && room.debt > 0 ? 'Cần thu ngay' : 'Đã thanh toán đủ'}
                </p>
              </div>
            </div>
          </section>

          {/* Utilities Config & Usage */}
          <section>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Điện nước & Dịch vụ</h4>
            <div className="grid grid-cols-2 gap-3">
              {/* Electricity */}
              <div className="p-4 rounded-3xl border border-amber-100 bg-amber-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 bg-amber-100 rounded-lg text-amber-600"><Icon name="Zap" className="w-3.5 h-3.5" /></div>
                    <span className="text-[10px] font-black uppercase text-amber-700 tracking-widest">Điện</span>
                  </div>
                  <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded">Giá: {formatCurrency(room.electricity_price || 3500)}</span>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Chỉ số cũ</p>
                  <p className="text-base font-black text-slate-800">{room.lastReading?.electricity || 0} <span className="text-[10px] font-bold text-slate-400">kWh</span></p>
                </div>
              </div>

              {/* Water */}
              <div className="p-4 rounded-3xl border border-blue-100 bg-blue-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 bg-blue-100 rounded-lg text-blue-600"><Icon name="Droplet" className="w-3.5 h-3.5" /></div>
                    <span className="text-[10px] font-black uppercase text-blue-700 tracking-widest">Nước</span>
                  </div>
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded">Giá: {formatCurrency(room.water_price || 15000)}</span>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Chỉ số cũ</p>
                  <p className="text-base font-black text-slate-800">{room.lastReading?.water || 1} <span className="text-[10px] font-bold text-slate-400">m³</span></p>
                </div>
              </div>
            </div>
          </section>

          {/* Maintenance Section */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Sự cố & Báo cáo</h4>
              <button
                onClick={() => onAction('ticket', room.id as string)}
                className="text-[9px] font-black text-rose-500 uppercase tracking-widest hover:underline flex items-center"
              >
                <Icon name="Plus" className="w-3 h-3 mr-1" /> Báo mới
              </button>
            </div>

            {room.tickets && room.tickets.length > 0 ? (
              <div className="space-y-3">
                {room.tickets.slice(0, 3).map((ticket: any) => (
                  <div key={ticket.id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-2 mb-1">
                        <span className={`w-2 h-2 rounded-full ${ticket.status === 'open' ? 'bg-rose-500' : ticket.status === 'in_progress' ? 'bg-blue-500' : 'bg-emerald-500'}`}></span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{ticket.status}</span>
                        <span className="text-[9px] font-bold text-slate-300">• {new Date(ticket.created_at).toLocaleDateString('vi-VN')}</span>
                      </div>
                      <p className="text-sm font-bold text-slate-800 line-clamp-1">{ticket.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 border-2 border-dashed border-slate-100 rounded-3xl text-center">
                <p className="text-xs font-bold text-slate-400">Không có sự cố nào</p>
              </div>
            )}
          </section>

          {/* Invoice History Section */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Lịch sử hóa đơn</h4>
            </div>
            <InvoiceList room={room} />
          </section>

        </div>

        {/* Floating Footer Action */}
        <div className="absolute bottom-0 left-0 w-full p-6 bg-white border-t border-slate-100 z-30">
          {room.status === 'occupied' ? (
            <button
              onClick={() => onAction('checkout', room.id as string)}
              className="w-full py-4 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white font-black rounded-2xl transition-all uppercase text-[11px] tracking-widest shadow-lg shadow-rose-100 border border-rose-100 hover:border-transparent flex items-center justify-center space-x-2 group"
            >
              <Icon name="LogOut" className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
              <span>Trả phòng & Thanh toán</span>
            </button>
          ) : room.status === 'vacant' ? (
            <button
              onClick={() => onAction('checkin', room.id as string)}
              className="w-full py-4 bg-slate-900 text-white hover:bg-blue-600 font-black rounded-2xl transition-all uppercase text-[11px] tracking-widest shadow-xl shadow-slate-200 flex items-center justify-center space-x-2 group"
            >
              <Icon name="UserPlus" className="w-4 h-4" />
              <span>Làm hợp đồng mới</span>
            </button>
          ) : (
            <button disabled className="w-full py-4 bg-slate-100 text-slate-400 font-black rounded-2xl uppercase text-[11px] tracking-widest cursor-not-allowed">
              Đang bảo trì / đặt cọc
            </button>
          )}
        </div>

      </div>
    </div>
  );
};

const InvoiceList = ({ room }: { room: Room }) => {
  const { invoices, loading, fetchInvoices } = useInvoices(room.property_id);

  useEffect(() => {
    if (room.id) fetchInvoices({ room_id: room.id });
  }, [room.id]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'text-emerald-500';
      case 'partial': return 'text-amber-500';
      case 'overdue': return 'text-rose-500';
      default: return 'text-slate-400';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'paid': return 'Đã thu';
      case 'partial': return 'Thu 1 phần';
      case 'overdue': return 'Quá hạn';
      case 'unpaid': return 'Chưa thu';
      default: return status;
    }
  };

  if (loading) return <div className="text-center py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest animate-pulse">Đang tải dữ liệu...</div>;

  if (invoices.length === 0) return (
    <div className="p-6 border-2 border-dashed border-slate-100 rounded-3xl text-center">
      <p className="text-xs font-bold text-slate-400">Chưa có hóa đơn nào</p>
    </div>
  );

  return (
    <div className="space-y-3">
      {invoices.map(inv => {
        const total = inv.total_amount ?? inv.amount ?? 0;
        const paid = inv.paid_amount ?? inv.paidAmount ?? 0;
        const balance = total - paid;
        const isOverdue = (inv.overdue_days && inv.overdue_days > 0) || (inv.status === 'unpaid' && new Date(inv.due_date) < new Date());

        return (
          <div key={inv.id} className="p-4 bg-white border border-slate-100 rounded-2xl flex items-center justify-between hover:shadow-md transition-all cursor-pointer group">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-xl ${inv.status === 'paid' ? 'bg-emerald-50 text-emerald-600' : isOverdue ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
                <Icon name={inv.status === 'paid' ? 'CheckCircle' : 'FileText'} className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-800">Tháng {inv.month ? new Date(inv.month).getMonth() + 1 + '/' + new Date(inv.month).getFullYear() : '---'}</p>
                <p className="text-[10px] font-bold text-slate-400">{isOverdue ? `Quá hạn ${inv.overdue_days} ngày` : getStatusLabel(inv.status)}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-black text-slate-900">{total.toLocaleString()}đ</p>
              {balance > 0 && <p className="text-[10px] font-bold text-rose-500">Nợ: {balance.toLocaleString()}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
};
