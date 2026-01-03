<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\InvoiceReminder;
use Illuminate\Http\Request;

class ReminderController extends Controller
{
    public function store(Request $request, Invoice $invoice, \App\Services\ZaloService $zalo)
    {
        $data = $request->validate([
            'channel' => 'required|string', // copy, zalo, zns...
            'content' => 'required|string',
        ]);

        $statusMessage = 'Đã lưu lịch sử nhắc nợ.';
        $zaloResult = null;

        // If channel is zalo, attempt to send real message
        if (in_array($data['channel'], ['zalo', 'zns'])) {
            $phone = $invoice->tenant?->phone;
            if ($phone) {
                $zaloResult = $zalo->sendMessageToPhone($phone, $data['content']);
                if (isset($zaloResult['status']) && $zaloResult['status'] == true) {
                    $statusMessage = 'Đã gửi tin nhắn Zalo thành công!';
                } else {
                    $statusMessage = 'Đã lưu lịch sử, nhưng gửi Zalo thất bại: ' . ($zaloResult['error'] ?? 'Lỗi không xác định');
                }
            } else {
                $statusMessage = 'Đã lưu lịch sử, nhưng khách hàng không có số điện thoại để gửi Zalo.';
            }
        }

        $reminder = InvoiceReminder::create([
            'invoice_id' => $invoice->id,
            'channel' => $data['channel'],
            'content' => $data['content'],
            'sent_at' => now(),
            'created_by' => $request->user()->id,
            'note' => $zaloResult ? json_encode($zaloResult) : null
        ]);

        $invoice->update(['last_reminder_at' => now()]);

        return response()->json([
            'message' => $statusMessage,
            'reminder' => $reminder,
            'zalo_result' => $zaloResult
        ]);
    }
}
