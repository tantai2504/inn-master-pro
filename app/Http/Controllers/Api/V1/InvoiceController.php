<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use Illuminate\Http\Request;

class InvoiceController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'property_id' => 'required|exists:properties,id',
            'month' => 'nullable|date_format:Y-m',
            'room_id' => 'nullable|exists:rooms,id'
        ]);

        $query = Invoice::with(['room:id,code', 'tenant:id,full_name,phone'])
            ->where('property_id', $request->property_id);

        if ($request->month) {
            $query->where('month', $request->month);
        }

        if ($request->room_id) {
            $query->where('room_id', $request->room_id);
        }

        if ($status = $request->status) {
            $query->where('status', $status);
        }

        if ($request->filter === 'overdue') {
            $query->where('balance', '>', 0)
                  ->where('due_date', '<', now()->startOfDay());
        }

        if ($q = $request->q) {
            $query->where(function($sq) use ($q) {
                $sq->whereHas('room', function($r) use ($q) {
                    $r->where('code', 'like', "%{$q}%");
                })->orWhereHas('tenant', function($t) use ($q) {
                    $t->where('full_name', 'like', "%{$q}%")
                      ->orWhere('phone', 'like', "%{$q}%");
                });
            });
        }

        $sort = $request->get('sort', 'due_date_asc');
        if ($sort === 'due_date_asc') $query->orderBy('due_date', 'asc');
        elseif ($sort === 'balance_desc') $query->orderBy('balance', 'desc');
        elseif ($sort === 'room_code_asc') {
            $query->join('rooms', 'invoices.room_id', '=', 'rooms.id')
                  ->orderBy('rooms.code', 'asc')
                  ->select('invoices.*'); // Avoid column collision
        } else {
            $query->latest();
        }

        $invoices = $query->paginate($request->get('per_page', 50));

        // Transform for simple frontend consumption
        $invoices->getCollection()->transform(function($inv) {
            return [
                'id' => $inv->id,
                'room' => $inv->room ? ['id' => $inv->room->id, 'code' => $inv->room->code, 'last_meter_reading' => $inv->room->last_meter_reading] : null,
                'tenant' => $inv->tenant ? ['id' => $inv->tenant->id, 'name' => $inv->tenant->full_name, 'phone' => $inv->tenant->phone] : null,
                'period_start' => $inv->period_start->format('Y-m-d'),
                'period_end' => $inv->period_end->format('Y-m-d'),
                'due_date' => $inv->due_date->format('Y-m-d'),
                'status' => $inv->status,
                'total_amount' => (float)$inv->total_amount,
                'paid_amount' => (float)$inv->paid_amount,
                'balance_amount' => (float)$inv->balance,
                'overdue_days' => $inv->overdue_days,
                'last_reminder_at' => $inv->last_reminder_at,
            ];
        });

        return response()->json($invoices);
    }

    public function show(Invoice $invoice)
    {
        $invoice->load(['room:id,code', 'tenant:id,full_name,phone,id_number', 'contract', 'items', 'payments.creator', 'reminders.creator']);
        
        return response()->json([
            'data' => [
                'base' => [
                    'id' => $invoice->id,
                    'property_id' => $invoice->property_id,
                    'room' => $invoice->room,
                    'tenant' => $invoice->tenant,
                    'contract' => $invoice->contract
                ],
                'period_start' => $invoice->period_start->format('Y-m-d'),
                'period_end' => $invoice->period_end->format('Y-m-d'),
                'due_date' => $invoice->due_date->format('Y-m-d'),
                'status' => $invoice->status,
                'amounts' => [
                    'total' => (float)$invoice->total_amount,
                    'paid' => (float)$invoice->paid_amount,
                    'balance' => (float)$invoice->balance
                ],
                'items' => $invoice->items,
                'payments' => $invoice->payments,
                'reminders' => $invoice->reminders,
                'actions' => [
                    'can_record_payment' => $invoice->balance > 0 && $invoice->status !== 'void',
                    'can_remind' => $invoice->balance > 0,
                    'can_void' => $invoice->payments->isEmpty()
                ]
            ]
        ]);
    }
    public function recordUtilities(Request $request, Invoice $invoice)
    {
        $data = $request->validate([
            'electricity_new' => 'required|numeric',
            'electricity_old' => 'nullable|numeric',
            'water_new' => 'required|numeric',
            'water_old' => 'nullable|numeric',
        ]);
        
        $invoice->load('room');
        $room = $invoice->room;
        
        $elecPrice = $room->electricity_price ?? 3500;
        $waterPrice = $room->water_price ?? 15000;
        
        $lastReadings = is_string($room->last_meter_reading) ? json_decode($room->last_meter_reading, true) : ($room->last_meter_reading ?? []);
        
        $elecOld = $data['electricity_old'] ?? ($lastReadings['electricity'] ?? 0);
        $elecUsage = max(0, $data['electricity_new'] - $elecOld);
        $elecAmount = $elecUsage * $elecPrice;
        
        $waterOld = $data['water_old'] ?? ($lastReadings['water'] ?? 0);
        $waterUsage = max(0, $data['water_new'] - $waterOld);
        $waterAmount = $waterUsage * $waterPrice;
        
        $invoice->items()->updateOrCreate(
            ['type' => 'electricity', 'invoice_id' => $invoice->id],
            [
                'description' => "Điện: {$elecOld} - {$data['electricity_new']} ($elecUsage kWh)",
                'quantity' => $elecUsage,
                'unit_price' => $elecPrice,
                'amount' => $elecAmount
            ]
        );
        
        $invoice->items()->updateOrCreate(
            ['type' => 'water', 'invoice_id' => $invoice->id],
            [
                'description' => "Nước: {$waterOld} - {$data['water_new']} ($waterUsage m3)",
                'quantity' => $waterUsage,
                'unit_price' => $waterPrice,
                'amount' => $waterAmount
            ]
        );
        
        $total = $invoice->items()->sum('amount');
        $invoice->update([
            'total_amount' => $total,
            'balance' => $total - $invoice->paid_amount,
            'status' => ($total - $invoice->paid_amount) > 0 ? ($invoice->paid_amount > 0 ? 'partial' : 'unpaid') : 'paid'
        ]);
        
        $room->last_meter_reading = [
            'electricity' => $data['electricity_new'],
            'water' => $data['water_new'],
            'date' => now()->toIso8601String()
        ];
        $room->save();
        
        return response()->json([
            'message' => 'Cập nhật điện nước thành công',
            'data' => $invoice->load('items')
        ]);
    }
}
