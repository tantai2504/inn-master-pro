
import React, { useState } from 'react';
import { Icon } from '../components/Icons';
import axios from 'axios';

interface LoginPageProps {
    onLoginSuccess: (token: string, user: any) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Using /api/v1/auth/login directly or via configured axios
            const response = await axios.post('/api/v1/auth/login', { email, password });
            onLoginSuccess(response.data.access_token, response.data.user);
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.message || 'Đăng nhập thất bại. Kiểm tra email/mật khẩu.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
            <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-xl p-10 border border-slate-100 animate-in fade-in zoom-in duration-500">
                <div className="flex justify-center mb-8">
                    <div className="w-20 h-20 bg-slate-900 rounded-3xl flex items-center justify-center shadow-lg shadow-slate-200">
                        <Icon name="Home" className="w-10 h-10 text-white" />
                    </div>
                </div>
                <h2 className="text-3xl font-black text-center text-slate-800 mb-2 uppercase tracking-tighter">Inn Master</h2>
                <p className="text-center text-slate-400 font-bold text-[10px] uppercase tracking-[0.2em] mb-10">Quản lý trọ thông minh</p>

                <form onSubmit={handleLogin} className="space-y-5">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Email</label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300">
                                <Icon name="User" className="w-4 h-4" />
                            </span>
                            <input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                className="w-full pl-11 pr-4 py-4 bg-slate-50 rounded-2xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-slate-900 transition-all text-sm"
                                placeholder="admin@inn.vn"
                                required
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Mật khẩu</label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300">
                                <Icon name="Lock" className="w-4 h-4" />
                            </span>
                            <input
                                type="password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                className="w-full pl-11 pr-4 py-4 bg-slate-50 rounded-2xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-slate-900 transition-all text-sm"
                                placeholder="••••••••"
                                required
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="p-4 bg-rose-50 rounded-2xl flex items-center space-x-3 border border-rose-100">
                            <Icon name="AlertCircle" className="w-5 h-5 text-rose-500" />
                            <p className="text-xs font-bold text-rose-600">{error}</p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl uppercase text-[10px] tracking-[0.2em] hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 disabled:opacity-50 disabled:cursor-not-allowed mt-4 group"
                    >
                        <span className="group-hover:scale-105 inline-block transition-transform">
                            {loading ? 'Đang xử lý...' : 'Đăng nhập hệ thống'}
                        </span>
                    </button>
                </form>
            </div>
        </div>
    );
};
