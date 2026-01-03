
import React, { useState } from 'react';
import { MaintenanceTicket } from '../types';
import { Icon } from './Icons';

interface MaintenanceBoardProps {
   tickets: MaintenanceTicket[];
   onSelectTicket: (ticket: MaintenanceTicket) => void;
   onAction: (action: string, ticket: MaintenanceTicket) => void;
   onCreateTicket: () => void;
}

export const MaintenanceBoard: React.FC<MaintenanceBoardProps> = ({ tickets, onSelectTicket, onAction, onCreateTicket }) => {
   const [filter, setFilter] = useState<'all' | 'open' | 'in_progress' | 'done'>('all');
   const [search, setSearch] = useState("");

   // Logic filter & sort tối ưu
   const filteredTickets = tickets.filter(t => {
      const roomName = t.room_name || 'N/A';
      const type = t.type || 'other';
      const desc = t.description || '';
      const matchesSearch = roomName.toLowerCase().includes(search.toLowerCase()) ||
         type.toLowerCase().includes(search.toLowerCase()) ||
         desc.toLowerCase().includes(search.toLowerCase());

      if (filter === 'all') return matchesSearch;
      if (filter === 'open') return matchesSearch && (t.status === 'open' || t.is_overdue); // Overdue ưu tiên hiển thị ở Open/All
      return matchesSearch && t.status === filter;
   }).sort((a, b) => {
      // Sort: Overdue -> High Priority -> Newest
      if (a.is_overdue && !b.is_overdue) return -1;
      if (!a.is_overdue && b.is_overdue) return 1;
      if (a.priority === 'high' && b.priority !== 'high') return -1;
      if (a.priority !== 'high' && b.priority === 'high') return 1;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
   });

   const stats = {
      all: tickets.length,
      open: tickets.filter(t => t.status === 'open').length,
      in_progress: tickets.filter(t => t.status === 'in_progress').length,
      done: tickets.filter(t => t.status === 'done').length
   };

   return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
         {/* 1. Header & Controls */}
         <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
            {/* Filter Tabs */}
            <div className="flex p-1.5 bg-white border border-slate-100 rounded-[20px] shadow-sm w-full xl:w-auto overflow-x-auto no-scrollbar">
               {[
                  { id: 'all', label: 'Tất cả', count: stats.all },
                  { id: 'open', label: 'Cần xử lý', count: stats.open, activeClass: 'bg-rose-50 text-rose-600' },
                  { id: 'in_progress', label: 'Đang sửa', count: stats.in_progress, activeClass: 'bg-indigo-50 text-indigo-600' },
                  { id: 'done', label: 'Hoàn thành', count: stats.done, activeClass: 'bg-emerald-50 text-emerald-600' },
               ].map(tab => (
                  <button
                     key={tab.id}
                     onClick={() => setFilter(tab.id as any)}
                     className={`flex items-center space-x-2 px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider whitespace-nowrap transition-all duration-300 ${filter === tab.id
                        ? (tab.activeClass || 'bg-slate-900 text-white shadow-md')
                        : 'text-slate-400 hover:bg-slate-50'
                        }`}
                  >
                     <span>{tab.label}</span>
                     {tab.count > 0 && (
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] ${filter === tab.id ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>
                           {tab.count}
                        </span>
                     )}
                  </button>
               ))}
            </div>

            {/* Search & Add Action */}
            <div className="flex items-center space-x-3 w-full xl:w-auto">
               <div className="relative group flex-1 xl:w-72">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                     <Icon name="Search" className="w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                  </div>
                  <input
                     type="text"
                     value={search}
                     onChange={(e) => setSearch(e.target.value)}
                     placeholder="Tìm phòng, thiết bị..."
                     className="block w-full pl-11 pr-4 py-3.5 bg-white border border-slate-100 rounded-2xl text-sm font-bold placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-200 transition-all shadow-sm group-hover:shadow-md"
                  />
               </div>
               <button
                  onClick={onCreateTicket}
                  className="pl-4 pr-5 py-3.5 bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white rounded-2xl shadow-lg shadow-rose-200 active:scale-95 transition-all text-xs font-black uppercase tracking-widest flex items-center whitespace-nowrap"
               >
                  <Icon name="Plus" className="w-4 h-4 mr-2" /> Báo Hỏng
               </button>
            </div>
         </div>

         {/* 2. Content Grid */}
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
            {filteredTickets.map(ticket => {
               const isOverdue = ticket.is_overdue || (ticket.sla_due_at && new Date(ticket.sla_due_at) < new Date() && ticket.status !== 'done');
               const slaDate = ticket.sla_due_at ? new Date(ticket.sla_due_at) : null;
               const statusColor = ticket.status === 'open' ? 'bg-rose-500' : ticket.status === 'in_progress' ? 'bg-indigo-500' : 'bg-emerald-500';

               return (
                  <div
                     key={ticket.id}
                     className="group relative bg-white rounded-[24px] p-5 shadow-sm border border-slate-100 hover:shadow-md transition-all duration-300 flex flex-col h-full"
                  >
                     {/* Status Strip */}
                     <div className={`absolute top-4 left-0 w-1 h-12 rounded-r-full ${isOverdue ? 'bg-rose-500' : statusColor}`}></div>

                     {/* Header: Room & Time */}
                     <div className="flex justify-between items-start mb-3 pl-3">
                        <div className="flex items-center gap-2">
                           <span className="text-lg font-black text-slate-800">{ticket.room_name}</span>
                           {ticket.priority === 'high' && (
                              <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[10px] font-black uppercase rounded">Khẩn cấp</span>
                           )}
                        </div>
                        <div className="text-right">
                           <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">{isOverdue ? 'Quá hạn' : 'Hạn chót'}</span>
                           <span className={`text-xs font-bold ${isOverdue ? 'text-rose-500' : 'text-slate-600'}`}>
                              {slaDate ? `${slaDate.getDate()}/${slaDate.getMonth() + 1} ${slaDate.getHours()}h` : '--'}
                           </span>
                        </div>
                     </div>

                     {/* Content: Type & Desc */}
                     <div className="px-3 mb-4 flex-1">
                        <div className="flex items-center gap-2 mb-2">
                           <span className={`text-sm font-black ${ticket.type === 'electric' ? 'text-amber-500' :
                                 ticket.type === 'water' ? 'text-blue-500' :
                                    ticket.type === 'ac' ? 'text-cyan-500' :
                                       ticket.type === 'internet' ? 'text-indigo-500' : 'text-slate-600'
                              }`}>
                              {ticket.type === 'electric' ? '⚡ Điện' :
                                 ticket.type === 'water' ? '💧 Nước' :
                                    ticket.type === 'ac' ? '❄️ Máy lạnh' :
                                       ticket.type === 'internet' ? '🌐 Mạng' : '🛠️ ' + (ticket.type === 'other' ? 'Phát sinh' : ticket.type)}
                           </span>
                           <span className="text-xs text-slate-300">•</span>
                           <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${ticket.status === 'open' ? 'bg-rose-50 text-rose-500' :
                                 ticket.status === 'in_progress' ? 'bg-indigo-50 text-indigo-500' :
                                    'bg-emerald-50 text-emerald-500'
                              }`}>{ticket.status === 'open' ? 'Chưa nhận' : ticket.status === 'in_progress' ? 'Đang sửa' : 'Đã xong'}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-600 line-clamp-3 leading-relaxed bg-slate-50 p-3 rounded-xl min-h-[4.5rem]">
                           {ticket.description}
                        </p>
                     </div>

                     {/* Footer: Action & Detail */}
                     <div className="border-t border-slate-50 pt-4 px-1 mt-auto space-y-3">
                        {/* Primary Action Button - Big & Bold */}
                        {ticket.status === 'open' && (
                           <button
                              onClick={(e) => { e.stopPropagation(); onAction('assign-me', ticket); }}
                              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-200 transition-all text-sm font-black uppercase tracking-widest flex items-center justify-center group-hover:scale-[1.02]"
                           >
                              <Icon name="Plus" className="w-4 h-4 mr-2" /> Nhận Việc Ngay
                           </button>
                        )}
                        {ticket.status === 'in_progress' && (
                           <div className="flex gap-2">
                              <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-100">
                                 <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white ${ticket.assignee_id ? 'bg-blue-500/80' : 'bg-slate-300'}`}>
                                    {ticket.assignee_name?.charAt(0) || '?'}
                                 </div>
                                 <div className="overflow-hidden">
                                    <p className="text-[9px] text-slate-400 uppercase font-bold">Người xử lý</p>
                                    <p className="text-xs font-bold text-slate-700 truncate">{ticket.assignee_name || 'Hệ thống'}</p>
                                 </div>
                              </div>
                              <button
                                 onClick={(e) => { e.stopPropagation(); onAction('resolve-ticket', ticket); }}
                                 className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-lg shadow-emerald-200 transition-all text-xs font-black uppercase tracking-widest flex items-center justify-center"
                              >
                                 <Icon name="CheckCircle" className="w-4 h-4 mr-1" /> Xong
                              </button>
                           </div>
                        )}
                        {ticket.status === 'done' && (
                           <div className="w-full py-3 bg-slate-100 text-slate-400 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center cursor-default">
                              <Icon name="Check" className="w-4 h-4 mr-2" /> Đã hoàn thành
                           </div>
                        )}

                        {/* Secondary Detail Link - Subtle */}
                        {ticket.status !== 'done' && (
                           <button
                              onClick={(e) => { e.stopPropagation(); onSelectTicket(ticket); }}
                              className="w-full py-2 text-slate-400 hover:text-slate-600 text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1"
                           >
                              <span>Xem chi tiết</span>
                              <Icon name="ArrowRight" className="w-3 h-3" />
                           </button>
                        )}
                     </div>
                  </div>
               );
            })}

            {/* Empty State */}
            {filteredTickets.length === 0 && (
               <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-300">
                  <div className="bg-slate-50 p-6 rounded-full mb-4">
                     <Icon name="Home" className="w-10 h-10 text-slate-200" />
                  </div>
                  <p className="text-sm font-bold">Không tìm thấy yêu cầu nào</p>
               </div>
            )}
         </div>
      </div>
   );
};
