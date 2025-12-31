<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use Illuminate\Http\Request;

class InvoiceStatsController extends Controller
{
    public function show(Request $request)
    {
        $request->validate([
            'property_id' => 'required',
            'month' => 'required|date_format:Y-m',
        ]);

        $query = Invoice::where('property_id', $request->property_id)
                        ->where('month', $request->month);
        
        $stats = [
            'expected_total' => (float) $query->sum('total_amount'),
            'collected_total' => (float) $query->sum('paid_amount'),
            'balance_total' => (float) $query->sum('balance'),
            'counts' => [
                'unpaid_count' => (int) (clone $query)->where('status', 'unpaid')->count(),
                'partial_count' => (int) (clone $query)->where('status', 'partial')->count(),
                'paid_count' => (int) (clone $query)->where('status', 'paid')->count(),
                'overdue_count' => (int) (clone $query)->where('balance', '>', 0)->where('due_date', '<', now()->startOfDay())->count(),
            ]
        ];

        return response()->json($stats);
    }
}
