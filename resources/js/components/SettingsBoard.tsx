import React, { useState, useEffect, useRef } from 'react';
import { Icon } from './Icons';
import { SettingsActionModal } from './SettingsActionModal';
import { authApi, adminApi, propertyApi, templateApi, systemApi } from '../services/api';

interface SettingsBoardProps {
   currentUser?: any;
}

export const SettingsBoard: React.FC<SettingsBoardProps> = ({ currentUser }) => {
   const [activeTab, setActiveTab] = useState<'profile' | 'properties' | 'roles' | 'templates' | 'logs' | 'general'>('profile');

   // Modal State
   const [modalState, setModalState] = useState<{ isOpen: boolean; type: 'add-property' | 'edit-property' | 'manage-blocks' | 'add-user' | 'edit-user' | null; data?: any }>({
      isOpen: false,
      type: null,
      data: null
   });

   // API Data State
   const [profile, setProfile] = useState<any>(currentUser || {});
   const [properties, setProperties] = useState<any[]>([]);
   const [roles, setRoles] = useState<any[]>([]); // This stores users list
   const [templates, setTemplates] = useState<any[]>([]);
   const [logs, setLogs] = useState<any[]>([]);
   const [systemSettings, setSystemSettings] = useState<any>({});
   const [loading, setLoading] = useState(false);

   // Template Editor State
   const [selectedTemplateId, setSelectedTemplateId] = useState<string | number>('');
   const [editingTemplate, setEditingTemplate] = useState<any>(null);
   const [showPreview, setShowPreview] = useState(false);
   const textAreaRef = useRef<HTMLTextAreaElement>(null);

   // Fetch Initial Data
   useEffect(() => {
      const fetchData = async () => {
         setLoading(true);
         try {
            if (activeTab === 'profile') {
               const res = await authApi.getMe();
               if (res.data) {
                  setProfile({
                     ...res.data.data,
                     role: res.data.role,
                     preferences: res.data.preferences
                  });
               }
            } else if (activeTab === 'properties') {
               const res = await propertyApi.getAll();
               setProperties(res.data || []);
            } else if (activeTab === 'roles') {
               const [usersRes, propsRes] = await Promise.all([
                  adminApi.getUsers(),
                  propertyApi.getAll()
               ]);
               setRoles(usersRes.data || []);
               setProperties(propsRes.data || []);
            } else if (activeTab === 'templates') {
               const res = await templateApi.getAll();
               setTemplates(res.data || []);
               if (res.data && res.data.length > 0 && !selectedTemplateId) {
                  setSelectedTemplateId(res.data[0].id);
               }
            } else if (activeTab === 'logs') {
               const res = await adminApi.getLogs();
               setLogs(res.data?.data || []); // Paginated response usually has data field
            } else if (activeTab === 'general') {
               const res = await systemApi.getSettings();
               setSystemSettings(res.data.settings || {});
            }
         } catch (e) {
            console.error("Fetch error:", e);
         } finally {
            setLoading(false);
         }
      };
      fetchData();
   }, [activeTab]);

   // Sync Template Selection
   useEffect(() => {
      if (templates.length > 0) {
         const t = templates.find(t => t.id == selectedTemplateId);
         if (t) setEditingTemplate({ ...t });
         else if (!selectedTemplateId) setSelectedTemplateId(templates[0].id);
      } else {
         setEditingTemplate(null);
      }
   }, [selectedTemplateId, templates]);

   // Handlers
   const handleTemplateChange = (field: string, value: any) => {
      setEditingTemplate((prev: any) => ({ ...prev, [field]: value }));
   };

   const handleSaveTemplate = async () => {
      if (!editingTemplate) return;
      try {
         if (editingTemplate.id && !editingTemplate.id.toString().startsWith('temp_')) {
            await templateApi.update(editingTemplate.id, editingTemplate);
         } else {
            const res = await templateApi.create(editingTemplate);
            const list = await templateApi.getAll();
            setTemplates(list.data);
            setSelectedTemplateId(res.data.id);
         }
         alert("Đã lưu mẫu tin!");
         const fresh = await templateApi.getAll();
         setTemplates(fresh.data);
      } catch (e) {
         alert("Lỗi lưu mẫu tin");
         console.error(e);
      }
   };

   const handleCreateTemplate = () => {
      const newId = `temp_${Date.now()}`;
      const newTemplate = { id: newId, name: 'Mẫu tin mới', content: 'Chào bạn {{tenantName}}...', type: 'payment_reminder', language: 'vn', is_active: true };
      setTemplates([...templates, newTemplate]);
      setSelectedTemplateId(newId);
   };

   const handleDeleteTemplate = async () => {
      if (!editingTemplate) return;
      if (confirm("Muốn xóa mẫu này?")) {
         try {
            if (editingTemplate.id && !editingTemplate.id.toString().startsWith('temp_')) {
               await templateApi.update(editingTemplate.id, { is_active: false });
               const res = await templateApi.getAll();
               setTemplates(res.data);
            } else {
               const remaining = templates.filter(t => t.id !== editingTemplate.id);
               setTemplates(remaining);
               if (remaining.length > 0) setSelectedTemplateId(remaining[0].id);
               else { setEditingTemplate(null); setSelectedTemplateId(''); }
            }
         } catch (e) { console.error(e); }
      }
   };

   const insertVariable = (variable: string) => {
      const textarea = textAreaRef.current;
      if (textarea) {
         const start = textarea.selectionStart;
         const end = textarea.selectionEnd;
         const text = editingTemplate?.content || '';
         const newText = text.substring(0, start) + variable + text.substring(end);
         handleTemplateChange('content', newText);
         setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + variable.length, start + variable.length);
         }, 0);
      }
   };

   const getPreviewContent = () => {
      if (!editingTemplate) return "";
      let content = editingTemplate.content || "";
      const mockData: any = {
         '{{tenantName}}': 'Nguyễn Văn A',
         '{{room}}': 'P.302',
         '{{amount}}': '3,500,000đ',
         '{{dueDate}}': '05/06/2024',
         '{{bankInfo}}': 'VCB 1234567890',
         '{{agingDays}}': '3'
      };
      for (const key in mockData) {
         content = content.replaceAll(key, mockData[key]);
      }
      return content;
   };

   const handleOpenModal = (type: any, data?: any) => {
      setModalState({ isOpen: true, type, data });
   };

   const handleModalSubmit = async (formData: any) => {
      try {
         if (modalState.type === 'add-property') {
            await propertyApi.create(formData);
            const res = await propertyApi.getAll();
            setProperties(res.data);
         } else if (modalState.type === 'edit-property') {
            await propertyApi.update(modalState.data.id, formData);
            const res = await propertyApi.getAll();
            setProperties(res.data);
         } else if (modalState.type === 'add-user') {
            await adminApi.createUser({ ...formData, property_ids: [] });
            const res = await adminApi.getUsers();
            setRoles(res.data);
         } else if (modalState.type === 'edit-user') {
            await adminApi.updateUser(modalState.data.id, formData);
            if (formData.role && formData.role !== modalState.data.role) {
               await adminApi.updateRole(modalState.data.id, formData.role);
            }
            const res = await adminApi.getUsers();
            setRoles(res.data);
         }
         setModalState({ ...modalState, isOpen: false });
         alert("Thành công!");
      } catch (e: any) {
         alert("Lỗi: " + (e.response?.data?.message || e.message));
      }
   };

   const handleDeleteUser = async (user: any) => {
      if (confirm(`Bạn có chắc chắn muốn xóa nhân sự ${user.name}?`)) {
         try {
            await adminApi.deleteUser(user.id);
            alert("Đã xóa nhân sự!");
            const res = await adminApi.getUsers();
            setRoles(res.data || []);
         } catch (e: any) {
            alert("Lỗi: " + (e.response?.data?.message || 'Không thể xóa'));
         }
      }
   };

   return (
      <div className="flex flex-col h-full space-y-6 animate-in fade-in duration-500 relative">
         <div className="flex flex-wrap gap-2 p-2 bg-white rounded-[2rem] border border-slate-100 shadow-sm w-fit">
            {[
               { id: 'profile', label: 'Hồ sơ', icon: 'UserCheck' },
               { id: 'properties', label: 'Cơ sở', icon: 'Home' },
               ...(currentUser?.role === 'admin' || profile?.role === 'admin' ? [{ id: 'roles', label: 'Phân quyền', icon: 'Users' }] : []),
               { id: 'templates', label: 'Mẫu tin', icon: 'Send' },
               ...(currentUser?.role === 'admin' || profile?.role === 'admin' ? [{ id: 'logs', label: 'Lịch sử', icon: 'History' }] : []),
               { id: 'general', label: 'Cấu hình', icon: 'Settings' },
            ].map(tab => (
               <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-2xl transition-all text-[10px] font-black uppercase tracking-widest ${activeTab === tab.id
                     ? 'bg-slate-900 text-white shadow-lg'
                     : 'bg-transparent text-slate-400 hover:bg-slate-50'
                     }`}
               >
                  <Icon name={tab.icon} className="w-4 h-4" />
                  <span>{tab.label}</span>
               </button>
            ))}
         </div>

         <div className="flex-1 bg-white rounded-[2.5rem] border border-slate-100 p-8 shadow-sm overflow-y-auto">
            {loading && <div className="text-center p-4">Loading...</div>}

            {!loading && activeTab === 'profile' && (
               <div className="max-w-2xl">
                  <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-6">Thông tin tài khoản</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     <div className="space-y-4">
                        <div className="flex items-center space-x-4 mb-6">
                           <div className="w-20 h-20 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-black text-3xl ring-4 ring-indigo-50">
                              {profile.name ? profile.name.charAt(0).toUpperCase() : 'U'}
                           </div>
                           <div>
                              <p className="font-black text-lg text-slate-800">{profile.name}</p>
                              <p className="text-xs font-bold text-slate-400 uppercase">{profile.role}</p>
                           </div>
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Email</label>
                           <input type="text" value={profile.email || ''} readOnly className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-400 border-none" />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Họ tên hiển thị</label>
                           <input type="text" value={profile.name || ''} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-indigo-500" />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Số điện thoại</label>
                           <input type="text" value={profile.phone || ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-indigo-500" />
                        </div>
                        <button
                           onClick={async () => {
                              try { await authApi.updateMe({ name: profile.name, phone: profile.phone }); alert('Đã cập nhật!'); }
                              catch (e) { alert('Lỗi update'); }
                           }}
                           className="w-full py-4 bg-slate-900 text-white font-black rounded-xl uppercase text-xs tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-200">
                           Lưu thay đổi
                        </button>
                     </div>
                  </div>
               </div>
            )}

            {!loading && activeTab === 'properties' && (
               <div>
                  <div className="flex justify-between items-center mb-6">
                     <div>
                        <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Quản lý Cơ sở</h3>
                        <p className="text-xs font-bold text-slate-400">Danh sách chi nhánh ({properties.length})</p>
                     </div>
                     <button onClick={() => handleOpenModal('add-property')} className="px-6 py-3 bg-blue-600 text-white font-black rounded-xl uppercase text-[10px] tracking-widest hover:bg-blue-700 shadow-lg shadow-blue-200 flex items-center space-x-2">
                        <Icon name="Plus" className="w-4 h-4" /> <span>Thêm cơ sở</span>
                     </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                     {properties.map(prop => (
                        <div key={prop.id} className="p-6 bg-slate-50 border border-slate-100 rounded-3xl hover:border-blue-200 transition-all group flex flex-col justify-between h-full">
                           <div>
                              <div className="flex justify-between items-start mb-4">
                                 <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-blue-600 shadow-sm border border-slate-100">
                                    <Icon name="Home" className="w-6 h-6" />
                                 </div>
                              </div>
                              <h4 className="text-lg font-black text-slate-800 mb-1 leading-tight">{prop.name}</h4>
                              <p className="text-xs font-bold text-slate-400 mb-4">{prop.address}</p>
                              <div className="flex items-center space-x-2 mb-4">
                                 <span className="px-3 py-1 bg-slate-200 rounded-lg text-[10px] font-bold text-slate-600">{prop.rooms_count || 0} Phòng</span>
                              </div>
                           </div>
                           <div className="flex space-x-2 border-t border-slate-200 pt-4 mt-auto">
                              <button onClick={() => handleOpenModal('edit-property', prop)} className="flex-1 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black text-slate-600 uppercase tracking-widest hover:text-blue-600 hover:border-blue-200 transition-all">Sửa</button>
                              <button onClick={() => handleOpenModal('manage-blocks', prop)} className="flex-1 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black text-slate-600 uppercase tracking-widest hover:text-blue-600 hover:border-blue-200 transition-all">Cấu trúc</button>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            )}

            {!loading && activeTab === 'roles' && (
               <div>
                  <div className="flex justify-between items-center mb-6">
                     <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Nhân sự & Phân quyền</h3>
                     <button onClick={() => handleOpenModal('add-user')} className="px-6 py-3 bg-indigo-600 text-white font-black rounded-xl uppercase hover:bg-indigo-700 shadow-lg shadow-indigo-200 flex items-center space-x-2 text-[10px] tracking-widest">
                        <Icon name="UserPlus" className="w-4 h-4" /> <span>Thêm nhân sự</span>
                     </button>
                  </div>
                  <div className="overflow-hidden border border-slate-100 rounded-3xl shadow-sm">
                     <table className="w-full text-left">
                        <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                           <tr><th className="px-6 py-5">Tên</th><th className="px-6 py-5">Email</th><th className="px-6 py-5">Vai trò</th><th className="px-6 py-5 text-right">Thao tác</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                           {roles.map(user => (
                              <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                                 <td className="px-6 py-5 font-bold text-slate-800 text-sm">{user.name}</td>
                                 <td className="px-6 py-5 text-[10px] text-slate-400 font-medium">{user.email}</td>
                                 <td className="px-6 py-5">
                                    <span className="px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest bg-slate-100 text-slate-600">{user.role}</span>
                                 </td>
                                 <td className="px-6 py-5 text-right">
                                    <button onClick={() => handleOpenModal('edit-user', user)} className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-[10px] font-black text-slate-500 uppercase hover:text-blue-600 hover:border-blue-200 transition-all">Sửa</button>
                                    <button onClick={() => handleDeleteUser(user)} className="ml-2 px-4 py-2 bg-rose-50 border border-rose-100 rounded-lg text-[10px] font-black text-rose-500 uppercase hover:text-white hover:bg-rose-500 hover:border-transparent transition-all">Xóa</button>
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </div>
            )}

            {!loading && activeTab === 'templates' && (
               <div className="flex flex-col md:flex-row gap-8 h-full">
                  <div className="w-full md:w-1/3 space-y-4 border-r border-slate-100 pr-6 flex flex-col">
                     <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Danh sách mẫu</span>
                        <button onClick={handleCreateTemplate} className="text-[10px] font-bold text-blue-600 hover:underline flex items-center bg-blue-50 px-3 py-1.5 rounded-lg">
                           <Icon name="Plus" className="w-3 h-3 mr-1" /> Mới
                        </button>
                     </div>
                     <div className="flex-1 overflow-y-auto space-y-3">
                        {templates.map((t) => (
                           <div key={t.id} onClick={() => setSelectedTemplateId(t.id)} className={`p-4 rounded-2xl cursor-pointer transition-all border group ${selectedTemplateId === t.id ? 'bg-slate-900 text-white shadow-lg border-transparent' : 'bg-white text-slate-600 border-slate-100 hover:border-blue-200 hover:bg-slate-50'}`}>
                              <p className="text-xs font-black uppercase tracking-wide truncate pb-1">{t.name}</p>
                              <p className={`text-[10px] line-clamp-2 ${selectedTemplateId === t.id ? 'text-slate-300' : 'text-slate-400'}`}>{t.content}</p>
                           </div>
                        ))}
                     </div>
                  </div>
                  {editingTemplate ? (
                     <div className="flex-1 space-y-5 flex flex-col h-full">
                        <div>
                           <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-2">Tên mẫu tin</label>
                           <input type="text" value={editingTemplate.name} onChange={(e) => handleTemplateChange('name', e.target.value)} className="w-full p-4 bg-slate-50 rounded-xl font-bold text-slate-800 border-none focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <div className="flex-1 flex flex-col">
                           <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-2">Nội dung</label>
                           <textarea ref={textAreaRef} value={editingTemplate.content} onChange={(e) => handleTemplateChange('content', e.target.value)} className="flex-1 w-full p-4 bg-slate-50 rounded-2xl font-medium text-slate-800 border-none focus:ring-2 focus:ring-blue-500 text-sm leading-relaxed resize-none" />
                        </div>
                        <div>
                           <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Biến tự động</p>
                           <div className="flex flex-wrap gap-2">
                              {['{{tenantName}}', '{{room}}', '{{amount}}', '{{dueDate}}', '{{bankInfo}}', '{{agingDays}}'].map(v => (
                                 <button key={v} onClick={() => insertVariable(v)} className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-bold cursor-pointer hover:bg-indigo-100 transition-colors border border-indigo-100">
                                    {v}
                                 </button>
                              ))}
                           </div>
                        </div>
                        <div className="flex space-x-4 pt-4 border-t border-slate-50">
                           <button onClick={handleSaveTemplate} className="px-8 py-3 bg-slate-900 text-white font-black rounded-xl uppercase text-[10px] tracking-widest hover:bg-slate-800 shadow-lg shadow-slate-200 transition-all flex items-center"><Icon name="CheckCircle" className="w-4 h-4 mr-2" /> Lưu</button>
                           <button onClick={() => setShowPreview(true)} className="px-8 py-3 bg-white border border-slate-200 text-slate-600 font-black rounded-xl uppercase text-[10px] tracking-widest hover:bg-slate-50 transition-all flex items-center"><Icon name="Search" className="w-4 h-4 mr-2" /> Xem trước</button>
                           <button onClick={handleDeleteTemplate} className="ml-auto px-4 py-3 text-red-500 font-black uppercase text-[10px] tracking-widest hover:bg-red-50 rounded-xl transition-all flex items-center"><Icon name="Trash" className="w-4 h-4 mr-2" /> Xóa</button>
                        </div>
                     </div>
                  ) : (
                     <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                        <Icon name="FileText" className="w-16 h-16 mb-4" /><p className="text-sm font-bold uppercase tracking-widest">Chưa chọn mẫu tin</p>
                     </div>
                  )}
               </div>
            )}

            {!loading && activeTab === 'logs' && (
               <div>
                  <div className="flex justify-between items-center mb-6">
                     <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Lịch sử hệ thống</h3>
                     <button className="px-4 py-2 bg-slate-100 rounded-xl text-[10px] font-bold text-slate-400 uppercase">Xuất Excel</button>
                  </div>
                  <div className="overflow-hidden border border-slate-100 rounded-3xl shadow-sm">
                     <table className="w-full text-left">
                        <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                           <tr>
                              <th className="px-6 py-5">Thời gian</th>
                              <th className="px-6 py-5">Người thực hiện</th>
                              <th className="px-6 py-5">Hành động</th>
                              <th className="px-6 py-5">Chi tiết</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                           {logs.map((log) => (
                              <tr key={log.id} className="hover:bg-slate-50/50">
                                 <td className="px-6 py-4 text-xs font-bold text-slate-500">
                                    {new Date(log.created_at).toLocaleString('vi-VN')}
                                 </td>
                                 <td className="px-6 py-4">
                                    <span className="font-bold text-slate-800 text-sm">{log.user?.name || 'Hệ thống'}</span>
                                 </td>
                                 <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${log.action === 'create' ? 'bg-emerald-100 text-emerald-600' :
                                       log.action === 'update' ? 'bg-blue-100 text-blue-600' :
                                          log.action === 'delete' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500'
                                       }`}>
                                       {log.action}
                                    </span>
                                    <span className="ml-2 text-xs font-medium text-slate-500">{log.target_name}</span>
                                 </td>
                                 <td className="px-6 py-4 text-xs text-slate-500 font-mono max-w-xs truncate" title={JSON.stringify(log.details)}>
                                    {JSON.stringify(log.details)}
                                 </td>
                              </tr>
                           ))}
                           {logs.length === 0 && (
                              <tr><td colSpan={4} className="p-8 text-center text-slate-400 text-xs">Chưa có dữ liệu lịch sử</td></tr>
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>
            )}

            {!loading && activeTab === 'general' && (
               <div className="max-w-3xl">
                  <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-6">Cấu hình hệ thống</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     {/* System Info */}
                     <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                        <h4 className="font-bold text-slate-800 mb-4 flex items-center">
                           <Icon name="Settings" className="w-5 h-5 mr-2 text-slate-400" />
                           Thông tin hệ thống
                        </h4>
                        <div className="space-y-3">
                           <div>
                              <label className="text-[10px] font-black uppercase text-slate-400">Tên hệ thống</label>
                              <input
                                 type="text"
                                 value={systemSettings.system_name || 'Hệ thống quản lý nhà trọ'}
                                 onChange={(e) => setSystemSettings({ ...systemSettings, system_name: e.target.value })}
                                 className="w-full p-3 mt-1 bg-white rounded-xl border border-slate-200 text-sm font-bold"
                              />
                           </div>
                           <div>
                              <label className="text-[10px] font-black uppercase text-slate-400">Đơn vị tiền tệ</label>
                              <select
                                 value={systemSettings.currency || 'VND'}
                                 onChange={(e) => setSystemSettings({ ...systemSettings, currency: e.target.value })}
                                 className="w-full p-3 mt-1 bg-white rounded-xl border border-slate-200 text-sm font-bold"
                              >
                                 <option value="VND">VND (đ)</option>
                                 <option value="USD">USD ($)</option>
                              </select>
                           </div>
                        </div>
                     </div>

                     {/* Zalo API Config */}
                     <div className="p-6 bg-blue-50/50 rounded-3xl border border-blue-100">
                        <h4 className="font-bold text-blue-800 mb-4 flex items-center">
                           <Icon name="Send" className="w-5 h-5 mr-2 text-blue-500" />
                           Cấu hình Zalo Auto
                        </h4>
                        <div className="space-y-3">
                           <div>
                              <label className="text-[10px] font-black uppercase text-blue-400">Zalo API Key (auto.sanwp.com)</label>
                              <input
                                 type="password"
                                 value={systemSettings.zalo_api_key || ''}
                                 onChange={(e) => setSystemSettings({ ...systemSettings, zalo_api_key: e.target.value })}
                                 placeholder="Nhập API Key ở đây..."
                                 className="w-full p-3 mt-1 bg-white rounded-xl border border-blue-200 text-sm font-bold focus:ring-2 focus:ring-blue-500"
                              />
                           </div>
                           <p className="text-[10px] text-blue-500 italic mt-2">
                              * Dùng để tự động nhắc nợ và lấy thông tin khách thuê qua số điện thoại.
                           </p>
                        </div>
                     </div>
                  </div>
                  <div className="mt-6 flex justify-end">
                     <button
                        onClick={async () => {
                           try {
                              await systemApi.updateSettings(systemSettings);
                              alert("Đã lưu cấu hình thành công!");
                           } catch (e) {
                              alert("Lỗi khi lưu cấu hình");
                           }
                        }}
                        className="px-8 py-4 bg-slate-900 text-white font-black rounded-2xl uppercase text-xs tracking-widest shadow-xl hover:bg-slate-800 transition-all flex items-center"
                     >
                        <Icon name="CheckCircle" className="w-4 h-4 mr-2" />
                        Lưu cấu hình
                     </button>
                  </div>
               </div>
            )}
         </div>

         {showPreview && editingTemplate && (
            <div className="absolute inset-0 z-50 bg-slate-900/10 backdrop-blur-sm flex items-center justify-center p-4">
               <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 border border-slate-200">
                  <div className="flex justify-between items-center mb-6">
                     <h4 className="text-lg font-black text-slate-900">Xem trước</h4>
                     <button onClick={() => setShowPreview(false)}><Icon name="Plus" className="rotate-45 w-6 h-6 text-slate-500" /></button>
                  </div>
                  <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100">
                     <p className="text-sm font-medium text-slate-800 leading-relaxed whitespace-pre-wrap">{getPreviewContent()}</p>
                  </div>
               </div>
            </div>
         )}

         <SettingsActionModal
            isOpen={modalState.isOpen}
            type={modalState.type}
            data={modalState.data}
            onClose={() => setModalState({ ...modalState, isOpen: false })}
            onSubmit={handleModalSubmit}
            availableProperties={properties}
         />
      </div>
   );
};
