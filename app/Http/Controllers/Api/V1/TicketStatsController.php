<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\MaintenanceTicket;
use Illuminate\Http\Request;

class TicketStatsController extends Controller
{
    public function show(Request $request)
    {
        $propId = $request->get('property_id');
        
        $query = MaintenanceTicket::query();
        if ($propId) $query->where('property_id', $propId);

        $stats = [
            'open_count' => (clone $query)->where('status', 'open')->count(),
            'overdue_count' => (clone $query)->where('status', '!=', 'done')->where('sla_due_at', '<', now())->count(),
            'high_priority_open_count' => (clone $query)->where('status', '!=', 'done')->where('priority', 'high')->count(),
            'done_count' => (clone $query)->where('status', 'done')->count(),
        ];

        return response()->json($stats);
    }
}
