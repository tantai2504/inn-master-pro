<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Room;
use App\Models\MaintenanceTicket;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Carbon\Carbon;

/**
 * AI Controller - Gemini-Powered Intelligence
 * 
 * FEATURES:
 * 1. CEO Brief - Strategic insights & recommendations
 * 2. Context-Aware Chat - Gemini 2.0 Flash integration
 * 3. Deep Data Analysis - Real-time DB queries
 * 4. Smart Actions - Actionable buttons for users
 * 5. Fallback System - Rule-based when Gemini unavailable
 * 
 * SETUP:
 * - Add VITE_GEMINI_API_KEY to .env
 * - Get key from: https://aistudio.google.com/apikey
 * 
 * USAGE:
 * - POST /api/v1/ceo/ai/brief - Get strategic brief
 * - POST /api/v1/ai/chat - Chat with context
 * 
 * CONTEXT TYPES:
 * - ceo: CEO Dashboard (KPIs, trends)
 * - billing: Billing & AR (invoices, debt)
 * - room: Room Management (occupancy, pricing)
 * - tenant: Tenant Management (contracts, renewals)
 * - ticket: Maintenance (issues, SLA)
 */
class AiController extends Controller
{
    /**
     * API 3 - AI Brief for CEO (Decision + 3 actions)
     * POST /api/v1/ceo/ai/brief
     */
    public function ceoBrief(Request $request)
    {
        $request->validate([
            'property_id' => 'nullable|exists:properties,id',
            'range' => 'nullable|in:7d,30d,90d',
            'mode' => 'nullable|in:quick,deep'
        ]);

        $propertyId = $request->property_id;
        $range = $request->range ?? '30d';
        $mode = $request->mode ?? 'quick';

        // Use DashboardController for consistent structure with the frontend useDashboard hook
        $dashboardController = new DashboardController();
        $kpis = $dashboardController->kpis($request)->getData();
        $workboard = $dashboardController->worklist($request)->getData();

        // Generate AI insights (MVP: rule-based, can integrate real AI later)
        $summary = $this->generateSummary($kpis, $workboard);
        $insights = $this->generateInsights($kpis, $workboard);
        $actions = $this->generateActions($kpis, $workboard);

        return response()->json([
            'summary' => $summary,
            'insights' => $insights,
            'priority_actions' => $actions
        ]);
    }

    private function generateSummary($kpis, $workboard)
    {
        $occupancy = $kpis->occupancy->rate ?? 0;
        $overdueCount = $kpis->overdue->count ?? 0;

        if ($overdueCount > 3) {
            return "Cảnh báo: Tỷ lệ nợ quá hạn đang ở mức cao. Cần ưu tiên thu hồi công nợ để đảm bảo dòng tiền.";
        }

        if ($occupancy < 60) {
            return "Hiệu suất lấp đầy đang thấp ($occupancy%). Đề xuất thực hiện chiến dịch giảm giá hoặc đẩy mạnh kênh OTA.";
        }

        return "Hoạt động kinh doanh ổn định. Tỷ lệ lấp đầy đạt $occupancy% với doanh thu kỳ vọng được đảm bảo.";
    }

    private function generateInsights($kpis, $workboard)
    {
        $insights = [];
        if (($kpis->occupancy->vacant ?? 0) > 3) {
            $insights[] = "Có " . $kpis->occupancy->vacant . " đơn vị phòng trống chưa có khách đặt.";
        }
        if (($kpis->overdue->count ?? 0) > 0) {
            $insights[] = "Ghi nhận " . $kpis->overdue->count . " khoản phải thu đã quá hạn thanh toán.";
        }
        if (($kpis->maintenance->overdue ?? 0) > 0) {
            $insights[] = "Tồn đọng " . $kpis->maintenance->overdue . " yêu cầu sửa chữa chưa hoàn thành.";
        }
        
        return $insights ?: ["Tất cả chỉ số vận hành đang nằm trong vùng an toàn."];
    }

    private function generateActions($kpis, $workboard)
    {
        $actions = [];
        
        if (($kpis->overdue->count ?? 0) > 0) {
            $actions[] = [
                'type' => 'risk',
                'text' => 'Gửi thông báo nhắc nợ hàng loạt',
                'action_link' => 'billing-ar'
            ];
        }

        if (($kpis->occupancy->vacant ?? 0) > 0) {
            $actions[] = [
                'type' => 'opportunity',
                'text' => 'Tăng cường hiển thị phòng trống',
                'action_link' => 'room-grid'
            ];
        }

        if (($kpis->maintenance->overdue ?? 0) > 0) {
            $actions[] = [
                'type' => 'risk',
                'text' => 'Điều phối nhân sự bảo trì',
                'action_link' => 'maintenance-sl'
            ];
        }

        return $actions ?: [[
            'type' => 'opportunity',
            'text' => 'Xem báo cáo chi tiết tháng',
            'action_link' => 'dashboard'
        ]];
    }

    /**
     * API 4 - AI Chat with context (Gemini-powered)
     * POST /api/v1/ai/chat
     */
    public function chat(Request $request)
    {
        $request->validate([
            'context' => 'required|array',
            'context.type' => 'required|in:ceo,billing,room,tenant,ticket',
            'context.id' => 'nullable|integer',
            'context.property_id' => 'nullable|exists:properties,id',
            'message' => 'required|string|max:1000',
            'mode' => 'nullable|in:quick,deep'
        ]);

        $context = $request->context;
        $message = $request->message;
        $mode = $request->mode ?? 'quick';

        // Get context data with rich details
        $contextData = $this->getEnrichedContextData($context);

        // Call Gemini AI
        $aiResponse = $this->callGeminiAI($message, $context, $contextData, $mode);

        return response()->json($aiResponse);
    }

    // ========== HELPER METHODS ==========

    private function callGeminiAI($message, $context, $contextData, $mode)
    {
        $apiKey = env('VITE_GEMINI_API_KEY');
        
        if (!$apiKey) {
            return $this->getFallbackResponse($message, $context, $contextData);
        }

        try {
            // Build system prompt
            $systemPrompt = $this->buildSystemPrompt($context['type']);
            
            // Build context summary
            $contextSummary = $this->buildContextSummary($context, $contextData);
            
            // Prepare Gemini request (using header for API key)
            $url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent";
            
            $payload = [
                'contents' => [
                    [
                        'parts' => [
                            ['text' => $systemPrompt],
                            ['text' => "CONTEXT DATA:\n" . $contextSummary],
                            ['text' => "USER QUERY: " . $message]
                        ]
                    ]
                ],
                'generationConfig' => [
                    'temperature' => $mode === 'deep' ? 0.7 : 0.4,
                    'topK' => 40,
                    'topP' => 0.95,
                    'maxOutputTokens' => 1024,
                    'responseMimeType' => 'application/json',
                    'responseSchema' => [
                        'type' => 'object',
                        'properties' => [
                            'summary' => ['type' => 'string'],
                            'details' => [
                                'type' => 'array',
                                'items' => ['type' => 'string']
                            ],
                            'actions' => [
                                'type' => 'array',
                                'items' => [
                                    'type' => 'object',
                                    'properties' => [
                                        'label' => ['type' => 'string'],
                                        'type' => ['type' => 'string'],
                                        'payload' => ['type' => 'object'],
                                        'icon' => ['type' => 'string']
                                    ]
                                ]
                            ]
                        ],
                        'required' => ['summary', 'details', 'actions']
                    ]
                ]
            ];

            $response = Http::timeout(10)
                ->withHeaders([
                    'x-goog-api-key' => $apiKey,
                    'Content-Type' => 'application/json'
                ])
                ->post($url, $payload);

            if ($response->successful()) {
                $data = $response->json();
                $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? null;
                
                if ($text) {
                    $parsed = json_decode($text, true);
                    return [
                        'answer' => $parsed['summary'] ?? 'AI response received',
                        'structured' => $parsed
                    ];
                }
            }

            // Fallback if API fails
            return $this->getFallbackResponse($message, $context, $contextData);

        } catch (\Exception $e) {
            \Log::error('Gemini AI Error: ' . $e->getMessage());
            return $this->getFallbackResponse($message, $context, $contextData);
        }
    }

    private function buildSystemPrompt($contextType)
    {
        $basePrompt = "Bạn là InnMaster AI - Trợ lý thông minh cho quản lý nhà trọ.\n\n";
        $basePrompt .= "NHIỆM VỤ: Phân tích dữ liệu và đưa ra khuyến nghị hành động cụ thể.\n\n";
        $basePrompt .= "QUY TẮC:\n";
        $basePrompt .= "1. Trả lời bằng tiếng Việt, ngắn gọn, đi thẳng vào vấn đề\n";
        $basePrompt .= "2. 'summary': Kết luận chính (1 câu)\n";
        $basePrompt .= "3. 'details': Tối đa 3 điểm phân tích quan trọng\n";
        $basePrompt .= "4. 'actions': 1-3 hành động cụ thể người dùng có thể thực hiện\n\n";

        switch ($contextType) {
            case 'ceo':
                $basePrompt .= "CONTEXT: CEO Dashboard - Tổng quan chiến lược\n";
                $basePrompt .= "FOCUS: KPIs, xu hướng, rủi ro, cơ hội tăng trưởng\n";
                break;
            case 'billing':
                $basePrompt .= "CONTEXT: Billing & AR - Quản lý công nợ\n";
                $basePrompt .= "FOCUS: Hóa đơn quá hạn, dòng tiền, thu nợ\n";
                break;
            case 'room':
                $basePrompt .= "CONTEXT: Room Management - Quản lý phòng\n";
                $basePrompt .= "FOCUS: Tỷ lệ lấp đầy, phòng trống, giá thuê\n";
                break;
            case 'tenant':
                $basePrompt .= "CONTEXT: Tenant Management - Quản lý khách thuê\n";
                $basePrompt .= "FOCUS: Hợp đồng, gia hạn, khách tiềm năng\n";
                break;
            case 'ticket':
                $basePrompt .= "CONTEXT: Maintenance - Bảo trì sửa chữa\n";
                $basePrompt .= "FOCUS: Sự cố, SLA, chi phí bảo trì\n";
                break;
        }

        $basePrompt .= "\nACTION TYPES:\n";
        $basePrompt .= "- navigate: Chuyển module (payload: {moduleId: string})\n";
        $basePrompt .= "- filter: Lọc dữ liệu (payload: {moduleId: string, filter: string})\n";
        $basePrompt .= "- modal: Mở modal (payload: {modalType: string})\n";
        $basePrompt .= "- copy: Copy text (payload: {text: string})\n";

        return $basePrompt;
    }

    private function buildContextSummary($context, $contextData)
    {
        $summary = "Type: " . $context['type'] . "\n";
        
        if ($context['type'] === 'ceo' && isset($contextData->kpis)) {
            $kpis = $contextData->kpis;
            $summary .= "KPIs:\n";
            $summary .= "- Occupancy: {$kpis->occupancy_rate}%\n";
            $summary .= "- Expected Revenue: " . number_format($kpis->expected_total) . "đ\n";
            $summary .= "- Collected: " . number_format($kpis->collected_total) . "đ\n";
            $summary .= "- Balance: " . number_format($kpis->balance_total) . "đ\n";
            $summary .= "- Overdue Invoices: {$kpis->overdue_count}\n";
            $summary .= "- Overdue Tickets: {$kpis->tickets_overdue_count}\n";
        } elseif ($context['type'] === 'room' && $contextData) {
            $summary .= "Room: {$contextData->code}\n";
            $summary .= "Status: {$contextData->status}\n";
            $summary .= "Price: " . number_format($contextData->price_month) . "đ/month\n";
            if ($contextData->contracts) {
                $summary .= "Active Contracts: " . $contextData->contracts->where('status', 'active')->count() . "\n";
            }
        } elseif ($context['type'] === 'billing' && $contextData) {
            $summary .= "Invoice ID: {$contextData->id}\n";
            $summary .= "Total: " . number_format($contextData->total_amount) . "đ\n";
            $summary .= "Paid: " . number_format($contextData->paid_amount) . "đ\n";
            $summary .= "Balance: " . number_format($contextData->balance) . "đ\n";
            $summary .= "Status: {$contextData->status}\n";
        } elseif ($context['type'] === 'ticket' && $contextData) {
            $summary .= "Ticket ID: {$contextData->id}\n";
            $summary .= "Type: {$contextData->type}\n";
            $summary .= "Priority: {$contextData->priority}\n";
            $summary .= "Status: {$contextData->status}\n";
        }

        return $summary;
    }

    private function getEnrichedContextData($context)
    {
        $type = $context['type'];
        $id = $context['id'] ?? null;
        $propertyId = $context['property_id'] ?? null;

        switch ($type) {
            case 'ceo':
                $overviewController = new CeoController();
                $req = new Request(['property_id' => $propertyId, 'range' => '30d']);
                return $overviewController->overview($req)->getData();

            case 'room':
                return $id ? Room::with(['contracts.tenant', 'tickets'])->find($id) : null;

            case 'billing':
                return $id ? Invoice::with(['room', 'tenant', 'items', 'payments'])->find($id) : null;

            case 'ticket':
                return $id ? MaintenanceTicket::with(['room', 'assignee', 'events'])->find($id) : null;

            case 'tenant':
                return $id ? \App\Models\Tenant::with(['contracts.room'])->find($id) : null;

            default:
                return null;
        }
    }

    private function getFallbackResponse($message, $context, $contextData)
    {
        // Rule-based fallback when Gemini is unavailable
        $lowerMessage = strtolower($message);
        $type = $context['type'];

        if (str_contains($lowerMessage, 'doanh thu') || str_contains($lowerMessage, 'revenue')) {
            if ($type === 'ceo' && isset($contextData->kpis)) {
                return [
                    'answer' => "Doanh thu đã thu: " . number_format($contextData->kpis->collected_total) . "đ / " . 
                                number_format($contextData->kpis->expected_total) . "đ dự kiến.",
                    'structured' => [
                        'summary' => "Tỷ lệ thu đạt " . round(($contextData->kpis->collected_total / max($contextData->kpis->expected_total, 1)) * 100, 1) . "%",
                        'details' => [
                            "Đã thu: " . number_format($contextData->kpis->collected_total) . "đ",
                            "Còn lại: " . number_format($contextData->kpis->balance_total) . "đ",
                            "Quá hạn: {$contextData->kpis->overdue_count} hóa đơn"
                        ],
                        'actions' => [
                            [
                                'label' => 'Xem công nợ',
                                'type' => 'navigate',
                                'payload' => ['moduleId' => 'billing-ar'],
                                'icon' => 'DollarSign'
                            ]
                        ]
                    ]
                ];
            }
        }

        if (str_contains($lowerMessage, 'phòng trống') || str_contains($lowerMessage, 'vacant')) {
            return [
                'answer' => "Hệ thống đang phân tích dữ liệu phòng trống.",
                'structured' => [
                    'summary' => "Cần xem danh sách phòng trống để tối ưu lấp đầy",
                    'details' => [
                        "Phòng trống lâu = mất doanh thu",
                        "Nên marketing hoặc giảm giá",
                        "Ưu tiên phòng trống > 30 ngày"
                    ],
                    'actions' => [
                        [
                            'label' => 'Xem phòng trống',
                            'type' => 'navigate',
                            'payload' => ['moduleId' => 'room-grid'],
                            'icon' => 'Home'
                        ]
                    ]
                ]
            ];
        }

        // Default response
        return [
            'answer' => "Tôi đã phân tích dữ liệu. Bạn có thể hỏi cụ thể hơn về: doanh thu, phòng trống, công nợ, hoặc sự cố.",
            'structured' => [
                'summary' => "Sẵn sàng hỗ trợ phân tích dữ liệu",
                'details' => [
                    "Hỏi về KPIs và xu hướng",
                    "Phân tích công nợ và dòng tiền",
                    "Tối ưu vận hành và bảo trì"
                ],
                'actions' => []
            ]
        ];
    }
}
