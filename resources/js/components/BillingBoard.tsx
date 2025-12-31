import React, { useState, useEffect } from 'react';
import { Invoice } from '../types';
import { Icon } from './Icons';
import { useInvoices } from '../hooks/useInvoices';
import { BillingActionModal } from './BillingActionModal';
import { InvoiceDetailDrawer } from './InvoiceDetailDrawer';
import { invoiceApi } from '../services/api';

interface BillingBoardProps {
   propertyId: number;
}

export const BillingBoard: React.FC<BillingBoardProps> = ({ propertyId }) => {
   const { invoices, stats, loading, fetchInvoices, generateInvoices, recordPayment, sendReminder, recordUtilities } = useInvoices(propertyId);
   const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
   const [filter, setFilter] = useState('all');
   const [search, setSearch] = useState("");

   // Modal State
   const [isModalOpen, setIsModalOpen] = useState(false);
   const [modalType, setModalType] = useState<'record-payment' | 'send-reminder' | 'generate-cycle' | 'utility-input' | null>(null);
   const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

   // Drawer State
   const [viewInvoice, setViewInvoice] = useState<Invoice | null>(null);

   useEffect(() => {
      fetchInvoices({ month: currentMonth });
   }, [propertyId, currentMonth, fetchInvoices]);

   const handleAction = (type: string, invoice?: Invoice) => {
      if (type === 'create-cycle') {
         setModalType('generate-cycle');
         setIsModalOpen(true);
      } else if (invoice) {
         setSelectedInvoice(invoice);
         setModalType(type as any);
         setIsModalOpen(true);
      }
   };

   const handleViewInvoice = async (inv: Invoice) => {
      try {
         setViewInvoice(inv);
         const res = await invoiceApi.getDetail(inv.id);
         if (res.data.data) {
            const d = res.data.data;
            const merged: any = {
               ...d.base,
               items: d.items,
               payments: d.payments,
               reminders: d.reminders,
               total_amount: d.amounts.total,
               paid_amount: d.amounts.paid,
               balance_amount: d.amounts.balance,
               status: d.status,
               due_date: d.due_date,
               period_start: d.period_start,
               period_end: d.period_end,
               roomName: d.base.room?.code,
               tenantName: d.base.tenant?.full_name || d.base.tenant?.name,
            };
            setViewInvoice(merged);
         }
      } catch (e) {
         console.error("Fetch Detail Error", e);
      }
   };

   const handleModalSubmit = async (data: any) => {
      if (data.actionType === 'generate-cycle') {
         try {
            await generateInvoices({ month: currentMonth, dry_run: false });
            alert("Đã tạo kỳ thu thành công!");
            fetchInvoices({ month: currentMonth });
         } catch (e: any) {
            alert("Lỗi: " + e.message);
         }
      } else if (data.actionType === 'record-payment') {
         const success = await recordPayment(data.invoiceId, {
            amount: data.amount,
            method: data.method,
            note: data.note
         });
         if (success) {
            fetchInvoices({ month: currentMonth });
            if (viewInvoice && viewInvoice.id === data.invoiceId) handleViewInvoice(viewInvoice);
         }
      } else if (data.actionType === 'send-reminder') {
         const success = await sendReminder(data.invoiceId, {
            channel: 'copy',
            content: data.content
         });
         if (success) {
            alert("Đã lưu nhắc nhở.");
            fetchInvoices({ month: currentMonth });
            if (viewInvoice && viewInvoice.id === data.invoiceId) handleViewInvoice(viewInvoice);
         }
      } else if (data.actionType === 'utility-input') {
         try {
            const success = await recordUtilities(data.invoiceId, {
               electricity_old: data.oldElec,
               electricity_new: data.newElec,
               water_old: data.oldWater,
               water_new: data.newWater
            });
            if (success) {
               alert("Đã cập nhật chỉ số điện nước.");
               fetchInvoices({ month: currentMonth });
               if (viewInvoice && viewInvoice.id === data.invoiceId) handleViewInvoice(viewInvoice);
            }
         } catch (e: any) {
            alert("Lỗi: " + e.message);
         }
      }
   };

   const filteredInvoices = invoices.filter(inv => {
      const roomCode = inv.room?.code || inv.roomName || '';
      const tenantName = inv.tenant?.name || inv.tenant?.full_name || inv.tenantName || '';
      const matchSearch = roomCode.toLowerCase().includes(search.toLowerCase()) ||
         tenantName.toLowerCase().includes(search.toLowerCase());
      if (!matchSearch) return false;
      if (filter === 'all') return true;
      if (filter === 'overdue') return inv.overdue_days > 0;
      return inv.status === filter;
   });

   return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
         {/* 1. Stats Bar */}
         <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
            <div className="flex-none w-72 bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-[2rem] p-6 text-white shadow-xl shadow-indigo-200">
               <div className="flex justify-between items-start mb-6">
                  <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-sm">
                     <Icon name="DollarSign" className="w-6 h-6 text-indigo-100" />
                  </div>
                  <span className="px-3 py-1 bg-white/10 rounded-lg text-[10px] font-black uppercase tracking-widest backdrop-blur-sm">Tháng {currentMonth}</span>
               </div>
               <div>
                  <p className="text-indigo-100 text-xs font-bold uppercase tracking-wider mb-1">Tổng dự thu</p>
                  <h3 className="text-3xl font-black mb-1">{stats?.expected_total?.toLocaleString() || 0}đ</h3>
                  <div className="flex items-center text-xs font-medium text-indigo-200">
                     <span>Còn lại: {stats?.balance_total?.toLocaleString() || 0}đ</span>
                  </div>
               </div>
            </div>

            {[
               { label: 'Đã thu', value: stats?.collected_total || 0, count: stats?.counts?.paid_count || 0, color: 'text-emerald-600', bg: 'bg-emerald-50' },
               { label: 'Chưa thu', value: stats?.balance_total || 0, count: stats?.counts?.unpaid_count + stats?.counts?.partial_count || 0, color: 'text-amber-600', bg: 'bg-amber-50' },
               { label: 'Quá hạn', value: null, count: stats?.counts?.overdue_count || 0, color: 'text-rose-600', bg: 'bg-rose-50' },
            ].map((stat, idx) => (
               <div key={idx} className="flex-none w-48 bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{stat.label}</p>
                  <div>
                     {stat.value !== null && <h4 className={`text-xl font-black ${stat.color} mb-1`}>{stat.value.toLocaleString()}</h4>}
                     <p className="text-xs font-bold text-slate-500">{stat.count} Hóa đơn</p>
                  </div>
               </div>
            ))}
         </div>

         {/* 2. Controls */}
         <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex items-center space-x-2 overflow-x-auto">
               {['all', 'unpaid', 'overdue', 'paid'].map(f => (
                  <button
                     key={f}
                     onClick={() => setFilter(f)}
                     className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${filter === f ? 'bg-slate-900 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                        }`}
                  >
                     {f === 'all' ? 'Tất cả' : f === 'unpaid' ? 'Chưa thu' : f === 'overdue' ? 'Quá hạn' : 'Đã thu'}
                  </button>
               ))}
            </div>

            <div className="flex items-center space-x-4">
               <div className="relative group">
                  <Icon name="Search" className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                     type="text"
                     value={search}
                     onChange={(e) => setSearch(e.target.value)}
                     placeholder="Tìm kiếm..."
                     className="pl-10 pr-4 py-3 bg-slate-50 rounded-2xl text-xs font-bold border-none focus:ring-2 focus:ring-indigo-100 transition-all w-48 focus:w-64"
                  />
               </div>
               <input
                  type="month"
                  value={currentMonth}
                  onChange={(e) => setCurrentMonth(e.target.value)}
                  className="px-4 py-3 bg-slate-50 rounded-2xl text-xs font-bold border-none focus:ring-2 focus:ring-indigo-100"
               />
               <button
                  onClick={() => handleAction('create-cycle')}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all text-[10px] font-black uppercase tracking-widest whitespace-nowrap flex items-center"
               >
                  <Icon name="Plus" className="w-4 h-4 mr-2" /> Tạo kỳ thu
               </button>
            </div>
         </div>

         {/* 3. List */}
         <div className="space-y-4">
            {filteredInvoices.map(inv => {
               const roomCode = inv.room?.code || inv.roomName || 'Unknown';
               const isOverdue = inv.overdue_days > 0;
               const statusColor = inv.status === 'paid' ? 'bg-emerald-500' : inv.status === 'partial' ? 'bg-amber-500' : 'bg-slate-300';
               const total = (inv.total_amount ?? inv.amount ?? 0);
               const paid = (inv.paid_amount ?? inv.paidAmount ?? 0);
               const balance = inv.balance_amount ?? (total - paid);

               return (
                  <div key={inv.id}
                     onClick={() => handleViewInvoice(inv)}
                     className="group relative bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer"
                  >
                     <div className={`absolute left-0 top-6 bottom-6 w-1 rounded-r-full ${isOverdue ? 'bg-rose-500' : statusColor}`}></div>

                     <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pl-4">
                        <div className="flex-1">
                           <div className="flex items-center space-x-3 mb-2">
                              <span className="text-lg font-black text-slate-800">{roomCode}</span>
                              <div className="h-4 w-px bg-slate-200"></div>
                              <span className="text-sm font-bold text-slate-500">{inv.tenant?.name || inv.tenant?.full_name || inv.tenantName || 'Trống'}</span>
                              {isOverdue && <span className="px-2 py-0.5 bg-rose-100 text-rose-600 rounded text-[10px] font-black uppercase tracking-wider">Quá hạn {inv.overdue_days} ngày</span>}
                           </div>
                           <div className="flex items-center space-x-4 text-xs text-slate-400 font-medium">
                              <span>Kỳ: {new Date(inv.period_start).getDate()}/{new Date(inv.period_start).getMonth() + 1} - {new Date(inv.period_end).getDate()}/{new Date(inv.period_end).getMonth() + 1}</span>
                              <span>•</span>
                              <span>Hạn: {new Date(inv.due_date).toLocaleDateString('vi-VN')}</span>
                           </div>
                        </div>

                        <div className="flex items-center gap-8">
                           <div className="text-right">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Tổng tiền</p>
                              <p className="text-base font-black text-slate-800">{total.toLocaleString()}đ</p>
                           </div>
                           <div className="text-right w-32">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Còn nợ</p>
                              <p className={`text-lg font-black ${balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                 {balance.toLocaleString()}đ
                              </p>
                           </div>
                        </div>

                        <div className="w-full md:w-auto flex items-center gap-2 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                           {inv.status !== 'paid' && (
                              <>
                                 <button
                                    onClick={(e) => { e.stopPropagation(); handleAction('record-payment', inv); }}
                                    className="p-3 rounded-xl bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors"
                                    title="Thu tiền"
                                 >
                                    <Icon name="DollarSign" className="w-5 h-5" />
                                 </button>
                                 <button
                                    onClick={(e) => { e.stopPropagation(); handleAction('send-reminder', inv); }}
                                    className="p-3 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors"
                                    title="Gửi nhắc nhở"
                                 >
                                    <Icon name="Send" className="w-5 h-5" />
                                 </button>
                                 <button
                                    onClick={(e) => { e.stopPropagation(); handleAction('utility-input', inv); }}
                                    className="p-3 rounded-xl bg-amber-50 text-amber-600 hover:bg-amber-600 hover:text-white transition-colors"
                                    title="Nhập điện nước"
                                 >
                                    <Icon name="Zap" className="w-5 h-5" />
                                 </button>
                              </>
                           )}
                           <button className="p-3 rounded-xl bg-slate-50 text-slate-400 hover:bg-slate-200 transition-colors">
                              <Icon name="MoreHorizontal" className="w-5 h-5" />
                           </button>
                        </div>
                     </div>
                  </div>
               )
            })}

            {filteredInvoices.length === 0 && !loading && (
               <div className="text-center py-20 bg-white rounded-[2.5rem] border border-dashed border-slate-200">
                  <p className="text-slate-400 text-sm font-bold">Chưa có hóa đơn nào trong tháng này.</p>
               </div>
            )}
         </div>

         <BillingActionModal
            isOpen={isModalOpen}
            type={modalType}
            invoice={selectedInvoice}
            month={currentMonth}
            propertyId={propertyId}
            onClose={() => setIsModalOpen(false)}
            onSubmit={handleModalSubmit}
         />

         <InvoiceDetailDrawer
            invoice={viewInvoice}
            onClose={() => setViewInvoice(null)}
            onAction={handleAction}
         />
      </div>
   );
};
