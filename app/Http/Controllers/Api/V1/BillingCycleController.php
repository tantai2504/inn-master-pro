<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contract;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Room;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BillingCycleController extends Controller
{
    public function generate(Request $request)
    {
        $data = $request->validate([
            'property_id' => 'required|exists:properties,id',
            'month' => 'required|date_format:Y-m',
            'include_rent' => 'boolean',
            'dry_run' => 'boolean'
        ]);

        $month = $data['month'];
        $propId = $data['property_id'];
        $dryRun = $request->boolean('dry_run', true);
        
        $startOfMonth = Carbon::parse($month)->startOfMonth();
        $endOfMonth = Carbon::parse($month)->endOfMonth();

        // 1. Get Room IDs in this property
        $roomIds = Room::where('property_id', $propId)->pluck('id');

        // 2. Find Active Contracts
        $contracts = Contract::whereIn('room_id', $roomIds)
            ->where('status', 'active')
            ->where('start_date', '<=', $endOfMonth)
            ->where(function($q) use ($startOfMonth) {
                $q->whereNull('end_date')
                  ->orWhere('end_date', '>=', $startOfMonth);
            })
            ->with(['room', 'tenant'])
            ->get();

        $createCount = 0;
        $skipCount = 0;
        $warnings = [];
        $createdIds = [];
        $totalExpected = 0;

        foreach ($contracts as $contract) {
            // Check if invoice exists
            $exists = Invoice::where('contract_id', $contract->id)->where('month', $month)->exists();
            if ($exists) {
                $skipCount++;
                continue;
            }
            
            $rentAmount = $contract->rent_amount;
            $dueDay = min($contract->billing_day ?? 1, $endOfMonth->daysInMonth);
            $dueDate = Carbon::parse($month)->day($dueDay);
            if ($dueDate < $startOfMonth) $dueDate = $startOfMonth; 

            if ($dryRun) {
                $createCount++;
                $totalExpected += $rentAmount;
                if ($rentAmount <= 0) $warnings[] = "Contract #{$contract->id} (Room {$contract->room->code}) has 0 rent.";
            } else {
                DB::transaction(function() use ($contract, $propId, $month, $startOfMonth, $endOfMonth, $dueDate, $rentAmount, &$createdIds) {
                    $inv = Invoice::create([
                        'property_id' => $propId,
                        'room_id' => $contract->room_id,
                        'tenant_id' => $contract->tenant_id,
                        'contract_id' => $contract->id,
                        'month' => $month,
                        'period_start' => $startOfMonth,
                        'period_end' => $endOfMonth,
                        'due_date' => $dueDate,
                        'status' => 'unpaid',
                        'total_amount' => 0, 
                        'balance' => 0
                    ]);
                    
                    if ($rentAmount > 0) {
                        $item = InvoiceItem::create([
                            'invoice_id' => $inv->id,
                            'type' => 'rent',
                            'description' => "Tiền phòng tháng $month",
                            'amount' => $rentAmount,
                            'unit_price' => $rentAmount,
                            'quantity' => 1
                        ]);
                    }
                    
                    $total = $inv->items()->sum('amount');
                    $inv->update([
                        'total_amount' => $total,
                        'balance' => $total, 
                        'status' => $total > 0 ? 'unpaid' : 'paid' 
                    ]);
                    
                    $createdIds[] = $inv->id;
                });
                $createCount++;
            }
        }

        if ($dryRun) {
            return response()->json([
                'would_create_count' => $createCount,
                'total_amount' => $totalExpected,
                'skipped_count' => $skipCount,
                'warnings' => $warnings
            ]);
        } else {
            return response()->json([
                'created_count' => $createCount,
                'invoice_ids' => $createdIds,
                'message' => "Đã tạo $createCount hóa đơn."
            ]);
        }
    }
}
