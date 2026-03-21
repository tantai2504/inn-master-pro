
import { GoogleGenAI, Type } from "@google/genai";
import { AISmartResponse } from "../types";

export class GeminiService {
    private ai: GoogleGenAI;
    private readonly MODEL_NAME = 'gemini-2.5-flash';

    constructor() {
        this.ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || '' });
    }

    private minifyContext(context: any) {
        if (!context) return null;
        
        // Truncate large data arrays or unnecessary fields
        const minified = { ...context };
        
        if (minified.data) {
            if (Array.isArray(minified.data)) {
                // If it's a list, only keep top 10 and essential fields
                minified.data = minified.data.slice(0, 10).map((item: any) => ({
                    id: item.id,
                    name: item.name || item.full_name || item.code,
                    status: item.status,
                    amount: item.total_amount || item.amount || item.price,
                    date: item.created_at || item.due_date
                }));
            } else {
                // If it's a single object, remove heavy relations like logs, events, etc.
                const clean: any = { ...minified.data };
                delete clean.logs;
                delete clean.events;
                delete clean.history;
                delete clean.updated_at;
                delete clean.created_at;
                
                // Deep clean relations if they exist
                if (clean.contracts) clean.contracts = clean.contracts.slice(0, 3);
                if (clean.items) clean.items = clean.items.slice(0, 5);
                if (clean.payments) clean.payments = clean.payments.slice(0, 3);
                
                minified.data = clean;
            }
        }
        
        return minified;
    }

    private getSystemPrompt() {
        return `Bạn là InnMaster AI - Trợ lý phân tích dữ liệu thông minh.

NHIỆM VỤ: PHÂN TÍCH SÂU và ĐƯA RA HÀNH ĐỘNG CỤ THỂ

QUY TẮC BẮT BUỘC:
1. TRẢ LỜI BẰNG TIẾNG VIỆT.
2. Summary: 1 câu tóm tắt vấn đề (max 100 ký tự). KHÔNG được lặp lại từ ngữ vô nghĩa.
3. Details: BẮT BUỘC 3 điểm phân tích CỤ THỂ với SỐ LIỆU thực tế từ CONTEXT.
4. Actions: BẮT BUỘC 2-3 nút hành động CỤ THỂ.
5. Message: Câu mở đầu ngắn gọn, thân thiện (max 50 ký tự).
6. KHÔNG sinh ra các dãy số hoặc ký tự lặp lại (ví dụ: 010203...).
7. LUÔN LUÔN trả về JSON hợp lệ theo schema.

CASUAL MODE (chat thường):
- Dùng khi: Chào hỏi, cảm ơn
- Format: { "mode": "casual", "message": "Chào bạn! 😊" }

STRUCTURED MODE (phân tích):
- Dùng khi: "Phân tích dữ liệu", "Tìm bất thường", "Phòng nào có vấn đề?"
- BẮT BUỘC đầy đủ: summary + 3 details + 2-3 actions

VÍ DỤ PHÂN TÍCH TỐT:
{
  "mode": "structured",
  "message": "Phân tích xong! 📊",
  "summary": "Phòng 101 có 4 tickets, cần ưu tiên xử lý ngay",
  "details": [
    "1 ticket nước ưu tiên cao đã quá hạn 2 ngày",
    "3 tickets điện chưa phân công, đang chờ",
    "Khách Nguyễn Tấn Tài đã phản ánh 2 lần"
  ],
  "actions": [
    {
      "label": "Xem chi tiết Phòng 101",
      "type": "navigate",
      "payload": { "moduleId": "room-grid" },
      "icon": "Home"
    },
    {
      "label": "Xem tickets bảo trì",
      "type": "navigate",
      "payload": { "moduleId": "maintenance-sl" },
      "icon": "Wrench"
    },
    {
      "label": "Liên hệ khách thuê",
      "type": "modal",
      "payload": { "moduleId": "tenant-mgmt", "modalType": "contact" },
      "icon": "Phone"
    }
  ]
}

MODULE IDs: "ceo-command", "billing-ar", "room-grid", "tenant-mgmt", "maintenance-sl"
ICONS: Home, DollarSign, AlertTriangle, Send, Wrench, Users, Phone, FileText, Eye, Edit

PHÂN TÍCH CỤ THỂ (có số liệu):
✅ "Tổng nợ 5.2M, tăng 15% so với tháng trước"
✅ "Phòng A301 trống 45 ngày, mất 5.25M doanh thu"
❌ "Có vấn đề cần xử lý" (quá chung chung)`;
    }

    async chat(messages: Array<{ role: string, content: string }>, context: any): Promise<any> {
        try {
            this.ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || '' });

            const lastMsg = messages[messages.length - 1];
            const prompt = `${this.getSystemPrompt()}\n\nCONTEXT: ${JSON.stringify(this.minifyContext(context))}\n\nUSER QUERY: ${lastMsg.content}`;

            const response = await this.ai.models.generateContent({
                model: this.MODEL_NAME,
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                config: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            mode: {
                                type: Type.STRING,
                                enum: ['casual', 'structured']
                            },
                            message: { type: Type.STRING },
                            summary: { type: Type.STRING },
                            details: {
                                type: Type.ARRAY,
                                items: { type: Type.STRING },
                                minItems: 3,
                                maxItems: 3
                            },
                            actions: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        label: { type: Type.STRING },
                                        type: { type: Type.STRING },
                                        payload: {
                                            type: Type.OBJECT,
                                            properties: {
                                                moduleId: { type: Type.STRING },
                                                filter: { type: Type.STRING },
                                                modalType: { type: Type.STRING }
                                            },
                                            required: ["moduleId"]
                                        },
                                        icon: { type: Type.STRING }
                                    },
                                    required: ["label", "type", "payload", "icon"]
                                },
                                minItems: 2,
                                maxItems: 3
                            }
                        },
                        required: ["mode", "message"]
                    },
                    systemInstruction: this.getSystemPrompt(),
                }
            });

            const jsonText = response.text;
            if (!jsonText) throw new Error("Empty response");

            let cleanText = jsonText;
            if (cleanText.includes('```')) {
                cleanText = cleanText.replace(/```json\n?/g, '').replace(/```/g, '').trim();
            }

            let parsed;
            try {
                parsed = JSON.parse(cleanText);
            } catch (parseError) {
                console.error("JSON Parse Error:", parseError);
                console.error("Raw response:", jsonText);
                throw new Error("Invalid JSON from AI");
            }

            if (!parsed.mode) parsed.mode = 'casual';
            if (!parsed.message) parsed.message = parsed.summary || "Đã nhận";

            if (parsed.actions) {
                parsed.actions = parsed.actions.map((action: any) => {
                    if (!action.payload?.moduleId) {
                        action.payload = {
                            moduleId: context?.currentModule || 'ceo-command',
                            ...action.payload
                        };
                    }
                    return action;
                });
            }

            return parsed;

        } catch (error: any) {
            console.error("Gemini AI Error:", error);
            return {
                mode: 'casual',
                message: "Xin lỗi, tôi đang gặp sự cố 😅 Thử lại nhé!"
            };
        }
    }
}

export const geminiService = new GeminiService();
