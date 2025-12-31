<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\InvoiceReminder;
use Illuminate\Http\Request;

class ReminderController extends Controller
{
    public function store(Request $request, Invoice $invoice)
    {
        $data = $request->validate([
            'channel' => 'required|string', // copy, zns...
            'content' => 'required|string',
        ]);

        $reminder = InvoiceReminder::create([
            'invoice_id' => $invoice->id,
            'channel' => $data['channel'],
            'content' => $data['content'],
            'sent_at' => now(),
            'created_by' => $request->user()->id
        ]);

        $invoice->update(['last_reminder_at' => now()]);

        return response()->json([
            'message' => 'Đã lưu lịch sử nhắc nợ.',
            'reminder' => $reminder
        ]);
    }
}
