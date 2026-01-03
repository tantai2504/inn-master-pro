
import React from 'react';
import { Icon } from './Icons';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useDashboard } from '../hooks/useDashboard';

interface DashboardProps {
  onModuleSelect: (id: string) => void;
  propertyId?: number;
}

export const Dashboard: React.FC<DashboardProps> = ({ onModuleSelect, propertyId }) => {
  const { kpis, worklist, revenueTrend, loading } = useDashboard(propertyId);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Icon name="Loader" className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-sm font-bold text-slate-600">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* SECTION 1: TODAY'S FOCUS (WORKLIST + AI) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Left 70%: Worklist Today */}
        <div className="xl:col-span-2 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-8 border-b border-slate-50 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Hôm nay cần làm gì?</h3>
              <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest">Worklist Today • {worklist.length} nhiệm vụ nóng</p>
            </div>
            <button className="text-[10px] font-black text-blue-600 uppercase tracking-widest hover:underline">Xem tất cả</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Nội dung</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Phòng</th>
                  <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {worklist.length > 0 ? worklist.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center space-x-4">
                        <div className={`p-2 rounded-xl bg-slate-100 ${item.color}`}>
                          <Icon name={item.icon} className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">{item.task}</p>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">{item.amount !== '-' ? `Số tiền: ${item.amount}` : 'Cần xử lý ngay'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <span className="px-3 py-1 bg-slate-100 rounded-lg text-[10px] font-black text-slate-600">{item.room}</span>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => onModuleSelect(item.type)} className="p-2 hover:bg-white rounded-lg border border-slate-200 shadow-sm text-slate-400 hover:text-blue-600">
                          <Icon name="ArrowRight" className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={3} className="px-8 py-12 text-center">
                      <Icon name="CheckCircle" className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                      <p className="text-sm font-bold text-slate-600">Không có nhiệm vụ nào! 🎉</p>
                      <p className="text-xs text-slate-400 mt-1">Mọi thứ đang ổn</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 30%: AI Action Card */}
        <div className="bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden flex flex-col">
          <div className="absolute top-0 right-0 w-40 h-40 bg-blue-600/20 blur-[60px] rounded-full"></div>
          <div className="relative z-10 mb-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                <Icon name="Sparkles" className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white uppercase tracking-tight">AI Strategic</h3>
                <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">3 việc ưu tiên (80/20)</p>
              </div>
            </div>

            <div className="space-y-4">
              {[
                { text: "Ưu tiên thu 5 khoản nợ > 7 ngày", action: "Mở danh sách", id: "billing-ar" },
                { text: "Phòng trống lâu nhất: A-05 (12 ngày)", action: "Xem phòng", id: "room-grid" },
                { text: "Điện nước P.402 tăng đột biến 60%", action: "Kiểm tra", id: "billing-ar" }
              ].map((rec, i) => (
                <div key={i} className="p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-colors group cursor-pointer" onClick={() => onModuleSelect(rec.id)}>
                  <p className="text-sm font-bold text-slate-300 mb-2 group-hover:text-white transition-colors">"{rec.text}"</p>
                  <div className="flex items-center text-[10px] font-black text-blue-400 uppercase tracking-widest">
                    <span>{rec.action}</span>
                    <Icon name="ArrowRight" className="w-3 h-3 ml-2 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <button onClick={() => onModuleSelect('ceo-command')} className="mt-auto w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl transition-all uppercase text-[10px] tracking-widest shadow-xl shadow-blue-600/20">
            Audit toàn hệ thống
          </button>
        </div>
      </div>

      {/* SECTION 2: 6 STRATEGIC KPI CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-6">
        {[
          {
            id: 'room-grid',
            label: 'Lấp đầy',
            value: kpis ? `${kpis.occupancy.rate}%` : '--',
            trend: kpis ? `${kpis.occupancy.occupied}/${kpis.occupancy.total}` : '',
            sub: kpis ? `Còn ${kpis.occupancy.vacant} phòng trống` : 'Loading...',
            icon: 'Home',
            color: 'bg-blue-600'
          },
          {
            id: 'billing-ar',
            label: 'Thực thu',
            value: kpis ? `${kpis.revenue.formatted.collected}` : '--',
            trend: kpis ? `${kpis.revenue.rate}%` : '',
            sub: kpis ? `Trên ${kpis.revenue.formatted.expected} dự thu` : 'Kỳ này',
            icon: 'Receipt',
            color: 'bg-emerald-600'
          },
          {
            id: 'billing-ar',
            label: 'Quá hạn',
            value: kpis ? `${kpis.overdue.count} HĐ` : '--',
            trend: kpis?.overdue.trend || '',
            sub: 'Cần nhắc nợ ngay',
            icon: 'AlertTriangle',
            color: 'bg-amber-600'
          },
          {
            id: 'billing-ar',
            label: 'Tổng nợ (AR)',
            value: kpis ? kpis.ar.formatted : '--',
            sub: 'Chưa thu lũy kế',
            icon: 'Briefcase',
            color: 'bg-indigo-600',
            isAR: true
          },
          {
            id: 'maintenance-sl',
            label: 'Bảo trì',
            value: kpis ? `${kpis.maintenance.open} Yêu cầu` : '--',
            sub: kpis ? `${kpis.maintenance.overdue} sự cố quá hạn` : '',
            icon: 'Wrench',
            color: 'bg-rose-600'
          },
          {
            id: 'ceo-command',
            label: 'AI Strategy',
            value: 'Optimizing',
            sub: 'Phân tích định kỳ',
            icon: 'Sparkles',
            color: 'bg-slate-900'
          },
        ].map((stat) => (
          <div
            key={stat.label}
            onClick={() => onModuleSelect(stat.id)}
            className="bg-white p-6 rounded-4xl border border-slate-100 shadow-sm hover:shadow-xl transition-all cursor-pointer active:scale-95 group"
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`${stat.color} w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform`}>
                <Icon name={stat.icon} className="w-5 h-5" />
              </div>
              {stat.trend && (
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${stat.trend.includes('↑') || stat.id === 'room-grid' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-500'
                  }`}>
                  {stat.trend}
                </span>
              )}
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
            <h3 className="text-xl font-black text-slate-900 tracking-tighter">{stat.value}</h3>
            {stat.isAR ? (
              <div className="flex space-x-1 mt-2">
                <div className="h-1 flex-1 bg-emerald-400 rounded-full" title="An toàn"></div>
                <div className="h-1 flex-1 bg-amber-400 rounded-full" title="Rủi ro thấp"></div>
                <div className="h-1 flex-1 bg-rose-400 rounded-full" title="Nguy cơ cao"></div>
              </div>
            ) : (
              <p className="text-[10px] font-bold text-slate-400 mt-1">{stat.sub}</p>
            )}
          </div>
        ))}
      </div>

      {/* SECTION 3: TREND STRIP & QUICK ACTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Hiệu suất thu tiền</h3>
              <p className="text-sm font-bold text-slate-400 italic">Thực thu vs Dự kiến (30 ngày gần nhất)</p>
            </div>
            <div className="flex bg-slate-100 p-1.5 rounded-xl">
              <button className="px-4 py-2 bg-white rounded-lg shadow-sm text-[10px] font-black uppercase tracking-widest">30 Ngày</button>
              <button className="px-4 py-2 text-slate-400 text-[10px] font-black uppercase tracking-widest">90 Ngày</button>
            </div>
          </div>
          <div className="h-[300px] w-full">
            {revenueTrend && revenueTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={revenueTrend}>
                  <defs>
                    <linearGradient id="colorCol" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.1} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }} dy={15} />
                  <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
                  <Area type="monotone" dataKey="collected" stroke="#10b981" strokeWidth={3} fill="url(#colorCol)" />
                  <Area type="monotone" dataKey="expected" stroke="#3b82f6" strokeWidth={2} fill="none" strokeDasharray="5 5" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-sm text-slate-400">Đang tải dữ liệu biểu đồ...</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Action Sidebar Dashboard */}
        <div className="space-y-4 flex flex-col justify-center">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 px-4">Thao tác nhanh</p>
          <button onClick={() => onModuleSelect('billing-ar')} className="w-full p-6 bg-white border border-slate-100 rounded-3xl flex items-center space-x-4 hover:shadow-xl hover:-translate-y-1 transition-all group shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Icon name="PlusCircle" className="w-6 h-6" />
            </div>
            <div className="text-left">
              <p className="text-sm font-black text-slate-800 uppercase tracking-tight">Tạo kỳ thu</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Tháng mới</p>
            </div>
          </button>
          <button onClick={() => onModuleSelect('billing-ar')} className="w-full p-6 bg-white border border-slate-100 rounded-3xl flex items-center space-x-4 hover:shadow-xl hover:-translate-y-1 transition-all group shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Icon name="CheckCircle" className="w-6 h-6" />
            </div>
            <div className="text-left">
              <p className="text-sm font-black text-slate-800 uppercase tracking-tight">Ghi nhận thu</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Khớp lệnh CK</p>
            </div>
          </button>
          <button onClick={() => onModuleSelect('room-grid')} className="w-full p-6 bg-white border border-slate-100 rounded-3xl flex items-center space-x-4 hover:shadow-xl hover:-translate-y-1 transition-all group shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Icon name="UserPlus" className="w-6 h-6" />
            </div>
            <div className="text-left">
              <p className="text-sm font-black text-slate-800 uppercase tracking-tight">Check-in</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Hợp đồng mới</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
