import React, { useState, useEffect } from "react";
import { Sidebar } from "../components/Sidebar";
import { Dashboard } from "../components/Dashboard";
import { ModuleDetail } from "../components/ModuleDetail";
import { AIChatWindow } from "../components/AIChatWindow";
import { FunctionModal } from "../components/FunctionModal";
import { MODULES } from "../constants";
import { Icon } from "../components/Icons";
import { SubFunction, AIAction } from "../types";
import { storageService } from "../services/storage";
import { Head } from '@inertiajs/react';

import { LoginPage } from "./LoginPage";
import api, { propertyApi } from "../services/api";

const App: React.FC = () => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('auth_token'));
  const [currentUser, setCurrentUser] = useState<any>(JSON.parse(localStorage.getItem('auth_user') || 'null'));

  // Global Context State
  const [properties, setProperties] = useState<any[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | number | null>(() => localStorage.getItem('selected_property_id'));
  const [isPropertyDropdownOpen, setIsPropertyDropdownOpen] = useState(false);

  const [activeModuleId, setActiveModuleId] = useState<string | null>(() => storageService.getState("active_module", null));
  const [selectedSubFunction, setSelectedSubFunction] = useState<SubFunction | null>(null);
  const [isAIChatOpen, setIsAIChatOpen] = useState(() => storageService.getState("is_chat_open", false));
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => storageService.getState("is_sidebar_collapsed", false));

  const [initialAIQuery, setInitialAIQuery] = useState("");
  const [aiContextData, setAIContextData] = useState<any>(null);
  const [pendingAIAction, setPendingAIAction] = useState<AIAction | null>(null);

  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete api.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Auth Handlers
  const handleLoginSuccess = (newToken: string, user: any) => {
    localStorage.setItem('auth_token', newToken);
    localStorage.setItem('auth_user', JSON.stringify(user));

    // Force reload to ensure clean state, headers, and property fetching
    window.location.href = '/';
  };

  const handleLogout = () => {
    if (confirm("Đăng xuất khỏi hệ thống?")) {
      storageService.clearAll();
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      localStorage.removeItem('selected_property_id'); // Clear selected property too
      setToken(null);
      setCurrentUser(null);

      // Force reload to clear all in-memory state (preventing conflicts)
      window.location.href = '/';
    }
  };

  if (!token) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  // Effect Syncs
  useEffect(() => {
    storageService.saveState("active_module", activeModuleId);
  }, [activeModuleId]);

  useEffect(() => {
    storageService.saveState("is_chat_open", isAIChatOpen);
  }, [isAIChatOpen]);

  useEffect(() => {
    storageService.saveState("is_sidebar_collapsed", isSidebarCollapsed);
  }, [isSidebarCollapsed]);

  // Fetch Properties on Load
  useEffect(() => {
    if (token) {
      propertyApi.getAll()
        .then(res => {
          const list = res.data || [];
          setProperties(list);
          if (list.length > 0) {
            const exists = list.find((p: any) => String(p.id) === String(selectedPropertyId));
            if (!selectedPropertyId || !exists) {
              setSelectedPropertyId(list[0].id);
              localStorage.setItem('selected_property_id', String(list[0].id));
            }
          }
        })
        .catch(err => console.error("Properties fetch error", err));
    }
  }, [token, currentUser]);

  const handleSelectProperty = (id: string | number) => {
    setSelectedPropertyId(id);
    localStorage.setItem('selected_property_id', String(id));
    setIsPropertyDropdownOpen(false);
  };

  const currentProperty = properties.find(p => String(p.id) === String(selectedPropertyId)) || properties[0];

  const activeModule = MODULES.find((m) => m.id === activeModuleId);

  const openAIChat = (query: string = "", context?: any) => {
    setInitialAIQuery(query);
    if (context) setAIContextData(context);
    setIsAIChatOpen(true);
  };

  const handleAIAction = (action: AIAction) => {
    console.log("🤖 AI Action triggered:", action);

    // Close AI chat window after action
    setIsAIChatOpen(false);

    if (action.type === "navigate") {
      // Navigate to module
      const moduleId = action.payload?.moduleId || action.payload;
      if (moduleId) {
        console.log("→ Navigating to module:", moduleId);
        setActiveModuleId(moduleId);
      }
    } else if (action.type === "filter") {
      // Navigate to module with filter
      const moduleId = action.payload?.moduleId;
      const filter = action.payload?.filter;

      if (moduleId) {
        console.log("→ Navigating to module with filter:", moduleId, filter);
        setActiveModuleId(moduleId);

        // Set pending action for filter
        if (filter) {
          setTimeout(() => {
            setPendingAIAction(action);
          }, 300);
        }
      }
    } else if (action.type === "modal") {
      // Open modal
      const modalType = action.payload?.modalType;
      const moduleId = action.payload?.moduleId;

      console.log("→ Opening modal:", modalType, "in module:", moduleId);

      if (moduleId && moduleId !== activeModuleId) {
        setActiveModuleId(moduleId);
        setTimeout(() => setPendingAIAction(action), 500);
      } else {
        setPendingAIAction(action);
      }
    } else if (action.type === "copy") {
      // Copy text to clipboard
      const text = action.payload?.text || action.payload;
      if (text) {
        navigator.clipboard.writeText(text);
        alert("✅ Đã sao chép vào bộ nhớ tạm!");
      }
    } else {
      console.warn("⚠️ Unknown action type:", action.type);
    }
  };

  const handleContextUpdate = (data: any) => {
    setAIContextData(data);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-blue-100">
      <Head title="Trang chủ" />
      <Sidebar
        activeModuleId={activeModuleId}
        onSelectModule={setActiveModuleId}
        onLogout={handleLogout}
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        currentUser={currentUser}
      />

      <main className={`transition-all duration-300 p-6 md:p-10 lg:p-16 pt-8 max-w-[1600px] mx-auto ${isSidebarCollapsed ? "lg:ml-20" : "lg:ml-72"}`}>
        {/* Global Header Bar */}
        <header className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-6 bg-white/50 p-4 rounded-[2.5rem] backdrop-blur-sm border border-white sticky top-4 z-40 shadow-sm">
          <div className="flex items-center space-x-6">
            {/* Property Select Dropdown */}
            <div className="relative">
              <div
                onClick={() => setIsPropertyDropdownOpen(!isPropertyDropdownOpen)}
                className="flex items-center space-x-3 bg-white px-6 py-3 rounded-2xl border border-slate-100 shadow-sm cursor-pointer hover:bg-slate-50 transition-colors"
                title="Click để đổi cơ sở"
              >
                <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                  <Icon name="Home" className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Cơ sở hiện tại</p>
                  <p className="text-sm font-black text-slate-800 tracking-tight leading-none truncate max-w-[150px]">
                    {currentProperty ? currentProperty.name : 'Đang tải...'}
                  </p>
                </div>
                <Icon name="ChevronDown" className={`w-4 h-4 text-slate-300 ml-4 transition-transform ${isPropertyDropdownOpen ? 'rotate-180' : ''}`} />
              </div>

              {isPropertyDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50 animate-in fade-in zoom-in-95 duration-200">
                  {properties.length > 0 ? properties.map(p => (
                    <button
                      key={p.id}
                      onClick={() => handleSelectProperty(p.id)}
                      className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-between ${String(selectedPropertyId) === String(p.id)
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                      <span className="truncate">{p.name}</span>
                      {String(selectedPropertyId) === String(p.id) && <Icon name="CheckCircle" className="w-3 h-3" />}
                    </button>
                  )) : (
                    <div className="p-4 text-center text-xs text-slate-400">Chưa có dữ liệu</div>
                  )}
                  <div className="border-t border-slate-50 mt-2 pt-2">
                    <button
                      onClick={() => { setActiveModuleId('settings'); setIsPropertyDropdownOpen(false); }}
                      className="w-full text-left px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-blue-600 hover:bg-slate-50 transition-all flex items-center"
                    >
                      <Icon name="Plus" className="w-3 h-3 mr-2" /> Quản lý cơ sở
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="hidden md:block w-px h-10 bg-slate-200"></div>

            <div className="relative group max-w-sm flex-1">
              <span className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300">
                <Icon name="Search" className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Tìm nhanh: P.302, Nguyễn Văn A..."
                className="w-full pl-14 pr-6 py-4 bg-white border border-slate-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all font-medium text-xs shadow-sm"
              />
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* AI Chat Toggle Button */}
            <button
              onClick={() => setIsAIChatOpen(!isAIChatOpen)}
              className={`relative p-3 rounded-xl transition-all ${isAIChatOpen
                  ? 'bg-gradient-to-br from-purple-600 to-blue-600 text-white shadow-lg shadow-purple-200'
                  : 'bg-white hover:bg-purple-50 text-purple-600 border border-purple-200'
                }`}
              title="AI Assistant"
            >
              <Icon name="Sparkles" className="w-5 h-5" />
              {!isAIChatOpen && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-purple-600 rounded-full animate-pulse"></span>
              )}
            </button>

            <div className="hidden md:flex flex-col items-end mr-2">
              <span className="text-xs font-black text-slate-800">{currentUser?.name}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-100 px-2 py-0.5 rounded-md">{currentUser?.role}</span>
            </div>
            <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-black text-sm border-2 border-white shadow-sm">
              {currentUser?.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {!activeModuleId ? (
          <Dashboard onModuleSelect={setActiveModuleId} />
        ) : (
          activeModule && (
            <ModuleDetail
              module={activeModule}
              onBack={() => setActiveModuleId(null)}
              onNavigate={setActiveModuleId}
              onSubFunctionClick={setSelectedSubFunction}
              onAskAI={openAIChat}
              onUpdateContext={handleContextUpdate}
              pendingAction={pendingAIAction}
              onActionComplete={() => setPendingAIAction(null)}
              currentUser={currentUser}
              selectedPropertyId={selectedPropertyId}
            />
          )
        )}
      </main>

      {selectedSubFunction && <FunctionModal subFunction={selectedSubFunction} onClose={() => setSelectedSubFunction(null)} />}

      {isAIChatOpen && <AIChatWindow initialQuery={initialAIQuery} onClose={() => setIsAIChatOpen(false)} contextData={aiContextData} currentModuleId={activeModuleId} onAIAction={handleAIAction} />}
    </div>
  );
};

export default App;
