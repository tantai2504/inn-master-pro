<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Room;
use App\Models\MaintenanceTicket;
use App\Models\Property;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class CeoController extends Controller
{
    /**
     * API 1 - CEO Overview (KPI + cards)
     * GET /api/v1/ceo/overview
     */
    public function overview(Request $request)
    {
        $request->validate([
            'property_id' => 'nullable|exists:properties,id',
            'range' => 'nullable|in:7d,30d,90d'
        ]);

        $propertyId = $request->property_id;
        $range = $request->range ?? '30d';
        
        // Calculate date range
        $days = (int) str_replace('d', '', $range);
        $startDate = Carbon::now()->subDays($days);

        // Base queries
        $roomsQuery = Room::query();
        $invoicesQuery = Invoice::query();
        $ticketsQuery = MaintenanceTicket::query();

        if ($propertyId) {
            $roomsQuery->where('property_id', $propertyId);
            $invoicesQuery->where('property_id', $propertyId);
            $ticketsQuery->where('property_id', $propertyId);
        }

        // KPI 1: Occupancy Rate
        $totalRooms = (clone $roomsQuery)->count();
        $occupiedRooms = (clone $roomsQuery)->where('status', 'occupied')->count();
        $occupancyRate = $totalRooms > 0 ? round(($occupiedRooms / $totalRooms) * 100, 1) : 0;

        // KPI 2-4: Financial metrics (in range)
        $invoicesInRange = (clone $invoicesQuery)
            ->where('period_start', '>=', $startDate)
            ->get();

        $expectedTotal = $invoicesInRange->sum('total_amount');
        $collectedTotal = $invoicesInRange->sum('paid_amount');
        $balanceTotal = $invoicesInRange->sum('balance');

        // KPI 5: Overdue invoices count
        $overdueCount = (clone $invoicesQuery)
            ->where('balance', '>', 0)
            ->where('due_date', '<', now())
            ->count();

        // KPI 6: Overdue tickets count
        $ticketsOverdueCount = (clone $ticketsQuery)
            ->where('status', '!=', 'done')
            ->where('sla_due_at', '<', now())
            ->count();

        return response()->json([
            'kpis' => [
                'occupancy_rate' => $occupancyRate,
                'expected_total' => (float) $expectedTotal,
                'collected_total' => (float) $collectedTotal,
                'balance_total' => (float) $balanceTotal,
                'overdue_count' => $overdueCount,
                'tickets_overdue_count' => $ticketsOverdueCount,
            ],
            'updated_at' => now()->toIso8601String()
        ]);
    }

    /**
     * API 2 - CEO Workboard (3 priority lists)
     * GET /api/v1/ceo/workboard
     */
    public function workboard(Request $request)
    {
        $request->validate([
            'property_id' => 'nullable|exists:properties,id',
            'limit' => 'nullable|integer|min:1|max:50'
        ]);

        $propertyId = $request->property_id;
        $limit = $request->limit ?? 10;

        // List 1: Overdue Invoices
        $overdueInvoicesQuery = Invoice::with(['room:id,code', 'tenant:id,full_name'])
            ->where('balance', '>', 0)
            ->where('due_date', '<', now())
            ->orderBy('due_date', 'asc');

        if ($propertyId) {
            $overdueInvoicesQuery->where('property_id', $propertyId);
        }

        $overdueInvoices = $overdueInvoicesQuery->limit($limit)->get()->map(function($inv) {
            $overdueDays = Carbon::parse($inv->due_date)->diffInDays(now(), false);
            return [
                'invoice_id' => $inv->id,
                'room_code' => $inv->room?->code ?? 'N/A',
                'tenant_name' => $inv->tenant?->full_name ?? 'N/A',
                'balance_amount' => (float) $inv->balance,
                'overdue_days' => abs($overdueDays),
                'cta' => [
                    'label' => 'Mở hóa đơn',
                    'to' => "/billing?invoice={$inv->id}"
                ]
            ];
        });

        // List 2: Vacant Rooms (long-term)
        $vacantRoomsQuery = Room::where('status', 'vacant')
            ->orderBy('updated_at', 'asc');

        if ($propertyId) {
            $vacantRoomsQuery->where('property_id', $propertyId);
        }

        $vacantRooms = $vacantRoomsQuery->limit($limit)->get()->map(function($room) {
            $vacancyDays = Carbon::parse($room->updated_at)->diffInDays(now());
            return [
                'room_id' => $room->id,
                'room_code' => $room->code,
                'vacancy_days' => $vacancyDays,
                'cta' => [
                    'label' => 'Xem phòng',
                    'to' => "/rooms?room={$room->id}"
                ]
            ];
        });

        // List 3: Overdue Tickets
        $overdueTicketsQuery = MaintenanceTicket::with(['room:id,code'])
            ->where('status', '!=', 'done')
            ->where('sla_due_at', '<', now())
            ->orderBy('sla_due_at', 'asc');

        if ($propertyId) {
            $overdueTicketsQuery->where('property_id', $propertyId);
        }

        $overdueTickets = $overdueTicketsQuery->limit($limit)->get()->map(function($ticket) {
            $overdueHours = Carbon::parse($ticket->sla_due_at)->diffInHours(now(), false);
            return [
                'ticket_id' => $ticket->id,
                'room_code' => $ticket->room?->code ?? 'N/A',
                'type' => $ticket->type,
                'priority' => $ticket->priority,
                'overdue_hours' => abs($overdueHours),
                'cta' => [
                    'label' => 'Xử lý ngay',
                    'to' => "/maintenance?ticket={$ticket->id}"
                ]
            ];
        });

        return response()->json([
            'overdue_invoices' => $overdueInvoices,
            'vacant_rooms' => $vacantRooms,
            'overdue_tickets' => $overdueTickets
        ]);
    }
}
