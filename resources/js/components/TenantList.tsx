
import React, { useState } from 'react';
import { Tenant } from '../types';
import { Icon } from './Icons';

interface TenantListProps {
   tenants: Tenant[];
   onSelectTenant: (tenant: Tenant) => void;
   onAction: (action: string, tenant: Tenant) => void;
   onAddTenant: () => void;
}

export const TenantList: React.FC<TenantListProps> = ({ tenants, onSelectTenant, onAction, onAddTenant }) => {
   const [filter, setFilter] = useState<'all' | 'active' | 'expiring' | 'debt'>('all');
   const [search, setSearch] = useState("");

   const getActiveContract = (tenant: Tenant) => {
      return tenant.contracts?.find(c => c.status === 'active');
   };

   const filteredTenants = tenants.filter(t => {
      const tenantName = t.full_name || t.name || '';
      const tenantPhone = t.phone || '';
      const activeContract = getActiveContract(t);
      const roomName = t.roomName || activeContract?.room?.code || '';

      const matchSearch = tenantName.toLowerCase().includes(search.toLowerCase()) ||
         tenantPhone.includes(search) ||
         roomName.toLowerCase().includes(search.toLowerCase());

      if (filter === 'all') return matchSearch;
      if (filter === 'active') return matchSearch && (t.status === 'active' || !t.status);
      if (filter === 'expiring') return matchSearch && t.status === 'expiring';
      if (filter === 'debt') return matchSearch && (t.debt || 0) > 0;
      return matchSearch;
   });

   const formatDate = (dateString?: string) => {
      if (!dateString) return '---';
      return new Date(dateString).toLocaleDateString('vi-VN');
   };

   return (
      <div className="space-y-6 animate-in fade-in duration-500 pb-20">

         {/* Compact Control Bar */}
         <div className="flex items-center justify-between gap-4 bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm sticky top-0 z-20">
            <div className="flex items-center bg-slate-50 p-1.5 rounded-2xl">
               {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'debt', label: 'Công nợ', icon: 'AlertCircle' },
                  { id: 'expiring', label: 'Sắp hết hạn', icon: 'Clock' },
               ].map(btn => (
                  <button
                     key={btn.id}
                     onClick={() => setFilter(btn.id as any)}
                     className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center space-x-2 ${filter === btn.id
                        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-100'
                        : 'text-slate-400 hover:text-slate-600'
                        }`}
                  >
                     {btn.icon && <Icon name={btn.icon} className="w-3 h-3" />}
                     <span>{btn.label}</span>
                  </button>
               ))}
            </div>

            <div className="flex-1 max-w-md relative group">
               <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-hover:text-blue-500 transition-colors">
                  <Icon name="Search" className="w-4 h-4" />
               </span>
               <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm kiếm khách thuê..."
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 font-bold text-xs transition-all"
               />
            </div>

            <button
               onClick={onAddTenant}
               className="p-3 bg-slate-900 text-white rounded-2xl hover:bg-blue-600 transition-colors active:scale-95 shadow-lg shadow-slate-200"
            >
               <Icon name="Plus" className="w-5 h-5" />
            </button>
         </div>

         {/* Modern List View - Replacing Table for better UX */}
         <div className="grid grid-cols-1 gap-3">
            {filteredTenants.map((tenant) => {
               const displayName = tenant.full_name || tenant.name || 'N/A';
               const displayPhone = tenant.phone || 'N/A';
               const activeContract = getActiveContract(tenant);
               const displayRoom = tenant.roomName || activeContract?.room?.code || 'Chưa xếp';
               const displayDebt = tenant.debt || 0;
               const contractEnd = tenant.contractEnd || activeContract?.end_date;

               // Determine Status Color
               const isExpiring = tenant.status === 'expiring' || (contractEnd && new Date(contractEnd) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
               const hasDebt = displayDebt > 0;

               return (
                  <div
                     key={tenant.id}
                     onClick={() => onSelectTenant(tenant)}
                     className="group bg-white p-5 rounded-3xl border border-slate-100 hover:border-blue-200 hover:shadow-lg transition-all cursor-pointer flex items-center justify-between"
                  >
                     {/* Left: Identity */}
                     <div className="flex items-center space-x-5 min-w-[30%]">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-white text-sm shadow-md ${hasDebt ? 'bg-rose-500' : 'bg-slate-900'}`}>
                           {displayName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                           <h4 className="font-black text-slate-800 text-sm group-hover:text-blue-600 transition-colors">{displayName}</h4>
                           <div className="flex items-center space-x-2 mt-1">
                              <span className="text-[11px] font-bold text-slate-400 font-mono tracking-wider">{displayPhone}</span>
                              <button
                                 onClick={(e) => { e.stopPropagation(); window.location.href = `tel:${displayPhone}`; }}
                                 className="p-1 bg-slate-50 rounded-md text-slate-400 hover:text-green-600 hover:bg-green-50 transition-colors"
                              >
                                 <Icon name="Phone" className="w-3 h-3" />
                              </button>
                           </div>
                        </div>
                     </div>

                     {/* Middle: Room & Contract */}
                     <div className="flex items-center space-x-8">
                        <div>
                           <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Phòng</span>
                           <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-black text-slate-700">{displayRoom}</span>
                        </div>
                        <div className="hidden md:block">
                           <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Hợp đồng đến</span>
                           <div className="flex items-center space-x-2">
                              {isExpiring && <Icon name="AlertCircle" className="w-3 h-3 text-amber-500 animate-pulse" />}
                              <span className={`text-xs font-bold ${isExpiring ? 'text-amber-600' : 'text-slate-600'}`}>
                                 {formatDate(contractEnd)}
                              </span>
                           </div>
                        </div>
                     </div>

                     {/* Right: Actions & Debt */}
                     <div className="flex items-center space-x-6">
                        {displayDebt > 0 ? (
                           <div className="text-right">
                              <span className="block text-[9px] font-bold text-rose-400 uppercase tracking-widest mb-0.5">Nợ phải thu</span>
                              <span className="text-sm font-black text-rose-600">{displayDebt.toLocaleString()}đ</span>
                           </div>
                        ) : (
                           <div className="text-right hidden sm:block">
                              <span className="block text-[9px] font-bold text-emerald-400 uppercase tracking-widest mb-0.5">Trạng thái</span>
                              <span className="text-xs font-black text-emerald-600">Đã thanh toán</span>
                           </div>
                        )}

                        <div className="flex items-center space-x-2 pl-4 border-l border-slate-100">
                           {hasDebt && (
                              <button
                                 onClick={(e) => { e.stopPropagation(); onAction('remind-debt', tenant); }}
                                 className="p-3 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                                 title="Gửi nhắc nợ"
                              >
                                 <Icon name="Send" className="w-4 h-4" />
                              </button>
                           )}
                           <button className="p-3 bg-slate-50 text-slate-400 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-all">
                              <Icon name="ArrowRight" className="w-4 h-4" />
                           </button>
                        </div>
                     </div>
                  </div>
               );
            })}
         </div>

         {filteredTenants.length === 0 && (
            <div className="p-12 text-center border-2 border-dashed border-slate-200 rounded-[2.5rem]">
               <Icon name="Users" className="w-12 h-12 text-slate-300 mx-auto mb-4" />
               <p className="text-sm font-bold text-slate-500">Chưa tìm thấy khách thuê nào</p>
               <button onClick={onAddTenant} className="mt-4 text-[10px] font-black uppercase tracking-widest text-blue-600 hover:underline">
                  Thêm khách mới
               </button>
            </div>
         )}
      </div>
   );
};
