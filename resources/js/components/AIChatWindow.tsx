
import React, { useState, useEffect, useRef } from 'react';
import { Icon } from './Icons';
import { geminiService } from '../services/gemini';
import { storageService } from '../services/storage';
import { AISmartResponse, AIAction } from '../types';

interface Message {
  role: 'user' | 'ai';
  content: string | AISmartResponse;
  timestamp: number;
}

interface AIChatWindowProps {
  initialQuery?: string;
  onClose: () => void;
  contextData?: any;
  currentModuleId?: string | null;
  onAIAction?: (action: AIAction) => void;
}

export const AIChatWindow: React.FC<AIChatWindowProps> = ({ initialQuery, onClose, contextData, currentModuleId, onAIAction }) => {
  const [messages, setMessages] = useState<Message[]>(() =>
    storageService.getState('ai_messages_v2', [
      {
        role: 'ai',
        content: {
          summary: 'Chào Nhà Quản Trị! Tôi là InnMaster AI.',
          details: ['Tôi đã phân tích xong dữ liệu hệ thống.', 'Sẵn sàng hỗ trợ tối ưu vận hành 80/20.', 'Hãy chọn một tác vụ bên dưới.'],
          actions: []
        },
        timestamp: Date.now()
      }
    ])
  );
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    storageService.saveState('ai_messages_v2', messages);
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (initialQuery && initialQuery !== "") {
      handleSend(initialQuery);
    }
  }, [initialQuery]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  const handleSend = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Message = { role: 'user', content: text, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      // Build conversation history for Gemini
      const conversationHistory = [...messages, userMsg].map(msg => {
        let content = '';

        if (typeof msg.content === 'string') {
          content = msg.content;
        } else if (msg.content.mode === 'casual') {
          content = msg.content.message;
        } else if (msg.content.mode === 'structured') {
          content = msg.content.message || msg.content.summary;
        } else {
          // Legacy format
          content = msg.content.summary || msg.content.message || 'No content';
        }

        return {
          role: msg.role,
          content: content || 'No content' // Ensure never empty
        };
      }).filter(msg => msg.content && msg.content.trim() !== ''); // Remove empty messages

      // Enrich context with real data
      const fullContext = {
        currentModule: currentModuleId || 'dashboard',
        data: contextData // Real data from parent component
      };

      // Call Gemini with full conversation history
      const response = await geminiService.chat(conversationHistory, fullContext);

      setMessages(prev => [...prev, { role: 'ai', content: response, timestamp: Date.now() }]);
    } catch (error) {
      console.error('AI Chat Error:', error);
      setMessages(prev => [...prev, {
        role: 'ai',
        content: {
          summary: 'Có lỗi xảy ra',
          details: ['Không thể kết nối với AI', 'Vui lòng thử lại sau'],
          actions: [],
          mode: 'structured'
        },
        timestamp: Date.now()
      }]);
    }

    setIsLoading(false);
  };

  const clearHistory = () => {
    if (confirm("Xóa toàn bộ lịch sử trò chuyện?")) {
      setMessages([]);
      storageService.saveState('ai_messages_v2', []);
    }
  };

  const getQuickPrompts = () => {
    if (!currentModuleId || currentModuleId === 'dashboard') {
      return ["Hôm nay cần làm gì?", "Rủi ro lớn nhất?", "Tăng doanh thu thế nào?"];
    }
    if (currentModuleId === 'room-grid') return ["Phòng trống lâu nhất?", "Gợi ý giá phòng?", "Khách nào sắp check-out?"];
    if (currentModuleId === 'billing-ar') return ["Ai nợ quá hạn?", "Soạn tin nhắc nợ", "Tổng thu dự kiến?"];
    if (currentModuleId === 'maintenance-sl') return ["Ticket ưu tiên?", "Lỗi hay gặp nhất?", "Phòng nào hay hỏng?"];
    return ["Phân tích dữ liệu", "Tìm điểm bất thường"];
  };

  const renderSmartCard = (data: AISmartResponse) => {
    if (data.mode === 'casual') {
      // Casual chat - just show message with nice formatting
      return (
        <div className="text-slate-700 leading-relaxed whitespace-pre-line text-sm font-medium">
          {data.message}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {/* Summary Header */}
        <div>
          <h3 className="text-base font-black text-slate-900 leading-snug">{data.summary}</h3>
          {data.message && data.message !== data.summary && (
            <p className="text-xs text-slate-500 mt-1">{data.message}</p>
          )}
        </div>

        {/* Details Grid */}
        {data.details && data.details.length > 0 && (
          <div className="space-y-2">
            {data.details.map((detail, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="mt-1 min-w-[6px] h-[6px] rounded-full bg-blue-500 shadow-sm shadow-blue-200"></div>
                <p className="text-sm font-medium text-slate-600 leading-normal">{detail}</p>
              </div>
            ))}
          </div>
        )}

        {/* Quick Actions */}
        {data.actions && data.actions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 mt-3">
            {data.actions.map((action, idx) => (
              <button
                key={idx}
                onClick={() => {
                  if (onAIAction) onAIAction(action);
                  if (onClose && window.innerWidth < 768) onClose(); // Close on mobile
                }}
                className="group flex-1 min-w-[140px] px-4 py-3 bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 rounded-xl transition-all shadow-sm flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-blue-100 text-blue-600 rounded-lg group-hover:bg-blue-500 group-hover:text-white transition-colors">
                    <Icon name={action.icon as any || 'ArrowRight'} className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-700 group-hover:text-blue-700">{action.label}</span>
                </div>
                <Icon name="ChevronRight" className="w-3 h-3 text-slate-300 group-hover:text-blue-400 group-hover:translate-x-1 transition-transform" />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full md:w-[450px] bg-slate-50/50 backdrop-blur-md shadow-[-10px_0_30px_rgba(0,0,0,0.1)] z-[60] flex flex-col animate-in slide-in-from-right duration-300 border-l border-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white/80 border-b border-slate-100 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Icon name="Sparkles" className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">InnMaster AI</h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Online • Gemini 2.0 Flash</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={clearHistory}
            title="Xóa lịch sử"
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-colors"
          >
            <Icon name="Trash" className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 transition-colors"
          >
            <Icon name="X" className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth"
      >
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-500`}>
            {msg.role === 'ai' && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-white to-slate-100 border border-slate-200 shadow-sm flex items-center justify-center mr-3 mt-1 flex-shrink-0">
                <Icon name="Zap" className="w-4 h-4 text-indigo-500" />
              </div>
            )}

            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 shadow-sm relative ${msg.role === 'user'
                ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-tr-none'
                : 'bg-white border border-slate-100 text-slate-800 rounded-tl-none ring-1 ring-slate-900/5'
                }`}
            >
              {typeof msg.content === 'string' ? (
                <p className="text-sm font-medium leading-relaxed whitespace-pre-line">{msg.content}</p>
              ) : (
                renderSmartCard(msg.content)
              )}
            </div>

            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center ml-3 mt-1 flex-shrink-0 overflow-hidden">
                <Icon name="User" className="w-5 h-5 text-slate-500" />
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-white to-slate-100 border border-slate-200 shadow-sm flex items-center justify-center mr-3 flex-shrink-0">
              <Icon name="Zap" className="w-4 h-4 text-indigo-500 opacity-50" />
            </div>
            <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-none p-4 shadow-sm flex items-center gap-2">
              <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-0"></span>
              <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-150"></span>
              <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-300"></span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-slate-100">
        {/* Quick Prompts */}
        <div className="flex space-x-2 overflow-x-auto pb-4 scrollbar-hide">
          {getQuickPrompts().map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(prompt)}
              className="flex-shrink-0 px-3 py-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 rounded-lg text-[10px] font-black uppercase tracking-widest border border-slate-100 transition-all whitespace-nowrap"
            >
              {prompt}
            </button>
          ))}
        </div>
        <div className="relative flex items-center gap-2 bg-slate-50 p-1.5 rounded-[1.5rem] border border-slate-200 focus-within:ring-2 focus-within:ring-blue-100 focus-within:border-blue-400 transition-all shadow-inner">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend(input)}
            placeholder="Hỏi InnMaster (VD: Doanh thu tháng này thế nào?)"
            className="flex-1 bg-transparent border-none focus:ring-0 px-4 py-2.5 text-sm font-medium text-slate-700 placeholder:text-slate-400"
            disabled={isLoading}
          />
          <button
            onClick={() => handleSend(input)}
            disabled={!input.trim() || isLoading}
            className={`p-3 rounded-full transition-all shadow-md ${!input.trim() || isLoading
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-105 active:scale-95'
              }`}
          >
            <Icon name={isLoading ? "Loader" : "ArrowUp"} className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
        <p className="text-center text-[10px] font-bold text-slate-300 uppercase tracking-widest mt-3">
          Powered by Google Gemini 2.0 Flash
        </p>
      </div>
    </div>
  );
};
