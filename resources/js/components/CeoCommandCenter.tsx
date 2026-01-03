import React, { useState, useEffect } from 'react';
import { ceoApi, aiApi, CeoOverviewParams } from '../services/api';
import { Icon } from './Icons';
import { useDashboard } from '../hooks/useDashboard';

interface CeoCommandCenterProps {
    selectedPropertyId?: number;
    onNavigate?: (moduleId: string) => void;
}

export const CeoCommandCenter: React.FC<CeoCommandCenterProps> = ({ selectedPropertyId, onNavigate }) => {

    // useDashboard hook handles real data fetching
    const { kpis, worklist, loading: dashboardLoading } = useDashboard(selectedPropertyId);

    const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');
    const [aiBrief, setAiBrief] = useState<any>(null);
    const [briefLoading, setBriefLoading] = useState(false);

    // Fetch AI Brief separately as it's on-demand or separate endpoint
    useEffect(() => {
        fetchAiBrief();
    }, [selectedPropertyId, range]);

    const fetchAiBrief = async (mode: 'quick' | 'deep' = 'quick') => {
        setBriefLoading(true);
        try {
            const res = await aiApi.getCeoBrief({
                property_id: selectedPropertyId,
                range,
                mode: mode
            });
            setAiBrief(res.data);
        } catch (error) {
            console.error('Error fetching AI brief:', error);
        }
        setBriefLoading(false);
    };

    const handleAction = (moduleId: string) => {
        if (onNavigate) onNavigate(moduleId);
    };

    if (dashboardLoading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="relative">
                    <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-slate-900"></div>
                </div>
            </div>
        );
    }

    const displayKpis = kpis || {
        occupancy: { rate: 0, occupied: 0, vacant: 0, total: 0 },
        revenue: { expected: 0, collected: 0, rate: 0, formatted: { expected: '0', collected: '0' } },
        overdue: { count: 0, trend: '0%' },
        ar: { total: 0, formatted: '0' },
        maintenance: { open: 0, overdue: 0 }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-700 pb-20">
            {/* 1. Header & Controls */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600">
                            CEO Command Center
                        </span>
                        <span className="px-3 py-1 bg-slate-900 text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
                            Executive
                        </span>
                    </h1>
                    <p className="text-sm font-medium text-slate-500 mt-2">Tổng quan hiệu suất & rủi ro toàn hệ thống</p>
                </div>

                <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100">
                    {['7d', '30d', '90d'].map((r) => (
                        <button
                            key={r}
                            onClick={() => setRange(r as any)}
                            className={`px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${range === r
                                ? 'bg-slate-900 text-white shadow-md'
                                : 'text-slate-400 hover:text-slate-900 hover:bg-slate-50'
                                }`}
                        >
                            {r === '30d' ? '30 Ngày' : r === '7d' ? '7 Ngày' : 'Quý'}
                        </button>
                    ))}
                </div>
            </div>

            {/* 2. AI Intelligence Card (Premium Dark Mode) */}
            <div className="relative overflow-hidden rounded-[2.5rem] bg-slate-900 shadow-2xl p-8 xl:p-10 text-white">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/20 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-blue-500/20 rounded-full blur-[80px] translate-y-1/3 -translate-x-1/4 pointer-events-none"></div>

                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-10">
                    {/* Left: AI Status */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                                <Icon name="Sparkles" className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black uppercase tracking-tight">AI Briefing</h2>
                                <div className="flex items-center gap-2 mt-1">
                                    <p className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest">Phân tích rủi ro & cơ hội</p>
                                    <span className="w-1 h-1 bg-indigo-500 rounded-full"></span>
                                    <button
                                        onClick={() => fetchAiBrief()}
                                        disabled={briefLoading}
                                        className="text-[10px] font-black text-white hover:text-indigo-300 uppercase tracking-widest underline decoration-indigo-500/50 underline-offset-4 disabled:opacity-50"
                                    >
                                        {briefLoading ? 'Đang phân tích...' : 'Chạy lại phân tích'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-sm">
                            <h3 className="text-3xl font-black text-white">{displayKpis.revenue.rate}%</h3>
                            <p className="text-xs font-bold text-slate-400 uppercase mt-1">Đạt mục tiêu doanh thu</p>
                            <div className="w-full bg-slate-700/50 h-2 rounded-full mt-4 overflow-hidden">
                                <div
                                    className="bg-gradient-to-r from-indigo-400 to-blue-400 h-full rounded-full"
                                    style={{ width: `${displayKpis.revenue.rate}%` }}
                                ></div>
                            </div>
                        </div>
                    </div>

                    {/* Right: AI Insights */}
                    <div className="lg:col-span-2 flex flex-col justify-between">
                        {briefLoading ? (
                            <div className="space-y-6 animate-pulse py-4">
                                <div className="space-y-3">
                                    <div className="h-2 bg-white/10 rounded-full w-3/4"></div>
                                    <div className="h-2 bg-white/10 rounded-full w-1/2"></div>
                                </div>
                                <div className="flex gap-4">
                                    <div className="h-20 bg-white/5 rounded-2xl flex-1"></div>
                                    <div className="h-20 bg-white/5 rounded-2xl flex-1"></div>
                                </div>
                                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest animate-bounce">Gemini 2.0 is auditing system data...</p>
                            </div>
                        ) : aiBrief && aiBrief.insights ? (
                            <div className="space-y-6">
                                <div className="space-y-4">
                                    <p className="text-sm font-medium text-slate-300 leading-relaxed italic border-l-4 border-indigo-500 pl-4 py-1">
                                        "{aiBrief.summary || "Hệ thống hoạt động ổn định. Chưa phát hiện rủi ro nghiêm trọng."}"
                                    </p>
                                    <ul className="space-y-2 pl-5">
                                        {(aiBrief.insights || []).slice(0, 3).map((insight: string, i: number) => (
                                            <li key={i} className="text-xs text-slate-400 flex items-center gap-2">
                                                <span className="w-1 h-1 bg-slate-600 rounded-full"></span>
                                                {insight}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {(aiBrief.priority_actions || []).slice(0, 2).map((action: any, idx: number) => (
                                        <div
                                            key={idx}
                                            onClick={() => handleAction(action.action_link || 'dashboard')}
                                            className="group cursor-pointer bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 transition-all"
                                        >
                                            <div className="flex items-center justify-between mb-2">
                                                <div className={`p-2 rounded-lg ${action.type === 'risk' ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                                                    }`}>
                                                    <Icon name={action.type === 'risk' ? 'AlertTriangle' : 'TrendingUp'} className="w-4 h-4" />
                                                </div>
                                                <Icon name="ArrowRight" className="w-4 h-4 text-slate-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
                                            </div>
                                            <p className="font-bold text-sm text-slate-200 group-hover:text-white transition-colors">
                                                {action.text}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                <div className="pt-2">
                                    <button
                                        onClick={() => fetchAiBrief('deep')}
                                        className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 rounded-xl text-[10px] font-black uppercase tracking-widest text-indigo-400 transition-all hover:scale-105"
                                    >
                                        <Icon name="Zap" className="w-3 h-3" />
                                        Deep Strategic Audit
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="py-10 text-center">
                                <p className="text-slate-400 italic mb-4">Chưa có dữ liệu phân tích AI...</p>
                                <button
                                    onClick={() => fetchAiBrief()}
                                    className="px-6 py-3 bg-indigo-600 rounded-2xl font-black text-xs uppercase tracking-widest"
                                >
                                    Khởi chạy phân tích
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 3. KPI Overview Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Doanh thu tháng', value: displayKpis.revenue.formatted.collected, sub: `Dự kiến: ${displayKpis.revenue.formatted.expected}`, icon: 'DollarSign', color: 'text-emerald-600', bg: 'bg-emerald-50' },
                    { label: 'Phòng trống', value: `${displayKpis.occupancy.vacant} Phòng`, sub: `Tỷ lệ lấp đầy: ${displayKpis.occupancy.rate}%`, icon: 'Home', color: 'text-blue-600', bg: 'bg-blue-50' },
                    { label: 'Công nợ (AR)', value: displayKpis.ar.formatted, sub: `${displayKpis.overdue.count} khoản quá hạn`, icon: 'AlertCircle', color: 'text-amber-600', bg: 'bg-amber-50' },
                    { label: 'Bảo trì', value: `${displayKpis.maintenance.open} Tickets`, sub: `${displayKpis.maintenance.overdue} quá hạn`, icon: 'Wrench', color: 'text-rose-600', bg: 'bg-rose-50' },
                ].map((stat, idx) => (
                    <div key={idx} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group">
                        <div className="flex items-start justify-between mb-4">
                            <div className={`p-3 rounded-2xl ${stat.bg} ${stat.color} group-hover:scale-110 transition-transform shadow-sm`}>
                                <Icon name={stat.icon} className="w-6 h-6" />
                            </div>
                            {idx === 0 && <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-black rounded-lg uppercase">+12%</span>}
                        </div>
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                            <h3 className="text-2xl font-black text-slate-900 mt-1 tracking-tight">{stat.value}</h3>
                            <p className="text-xs font-medium text-slate-500 mt-2 bg-slate-50 inline-block px-2 py-1 rounded-lg">
                                {stat.sub}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* 4. Priority Workboard (Grid Layout) */}
            <div>
                <div className="flex items-center justify-between mb-6 px-2">
                    <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                        <Icon name="List" className="w-5 h-5 text-slate-400" />
                        Danh sách ưu tiên
                    </h3>
                    <button className="text-xs font-bold text-indigo-600 uppercase tracking-widest hover:bg-indigo-50 px-4 py-2 rounded-xl transition-colors">
                        Xem tất cả
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {(worklist || []).map((task: any, idx: number) => (
                        <div
                            key={idx}
                            onClick={() => handleAction(task.type)}
                            className="group bg-white rounded-[2rem] p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer relative overflow-hidden"
                        >
                            <div className={`absolute top-0 left-0 w-1.5 h-full ${task.priority === 'high' ? 'bg-rose-500' :
                                task.priority === 'medium' ? 'bg-amber-500' : 'bg-blue-500'
                                }`}></div>

                            <div className="flex justify-between items-start mb-4 pl-4">
                                <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg ${task.priority === 'high' ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-600'
                                    }`}>
                                    {task.room}
                                </span>
                                <Icon name="ArrowRight" className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 transition-colors" />
                            </div>

                            <div className="pl-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <Icon name={task.icon} className={`w-4 h-4 ${task.color}`} />
                                    <h4 className="font-bold text-slate-800 text-sm line-clamp-1">{task.task}</h4>
                                </div>
                                <p className="text-xs font-medium text-slate-400">
                                    {task.amount !== '-' ? `Cần thu: ${task.amount}` : 'Hành động ngay'}
                                </p>
                            </div>
                        </div>
                    ))}

                    {(!worklist || worklist.length === 0) && (
                        <div className="col-span-full py-12 text-center bg-slate-50/50 rounded-[2rem] border border-dashed border-slate-200">
                            <Icon name="CheckCircle" className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
                            <p className="font-bold text-slate-600">Tuyệt vời! Không có việc tồn đọng.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
