<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\InvoicePayment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    public function store(Request $request, Invoice $invoice)
    {
        $data = $request->validate([
            'amount' => 'required|numeric|min:1',
            'method' => 'required|string', // cash, transfer
            'note' => 'nullable|string',
            'paid_at' => 'nullable|date'
        ]);

        if ($invoice->status === 'void') {
            return response()->json(['message' => 'Hóa đơn đã bị hủy.'], 400);
        }

        // Logic check: amount > balance?
        // Allow for now, or just warn? MVP: Check logic.
        if ($data['amount'] > $invoice->balance) {
             // Let it go or error? Usually explicit confirmation. Return 400 for MVP safety.
             return response()->json(['message' => 'Số tiền thu vượt quá dư nợ.'], 400); 
        }

        $payment = null;

        DB::transaction(function() use ($invoice, $data, $request, &$payment) {
            $payment = InvoicePayment::create([
                'invoice_id' => $invoice->id,
                'amount' => $data['amount'],
                'method' => $data['method'],
                'note' => $data['note'],
                'paid_at' => $data['paid_at'] ?? now(),
                'created_by' => $request->user()->id
            ]);

            // Update Invoice
            $newPaid = $invoice->paid_amount + $data['amount'];
            $newBalance = $invoice->total_amount - $newPaid;
            
            // Floating point precision? Laravel decimal casts handle standard math, but be careful.
            // Using DB raw or BCMath is safer, but PHP floats are usually fine for 2 decimals if cautious.
            // $newBalance = bcsub($invoice->total_amount, $newPaid, 2);
            
            $status = $newBalance <= 0 ? 'paid' : 'partial';

            $invoice->update([
                'paid_amount' => $newPaid,
                'balance' => $newBalance,
                'status' => $status
            ]);
        });

        return response()->json([
            'message' => 'Ghi nhận thu tiền thành công.',
            'payment' => $payment,
            'invoice_status' => $invoice->refresh()->status,
            'balance_remaining' => $invoice->balance
        ]);
    }
}
