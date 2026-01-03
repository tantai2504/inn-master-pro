<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Room;
use App\Models\Invoice;
use App\Models\MaintenanceTicket;
use App\Models\Contract;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /**
     * Get dashboard KPIs
     */
    public function kpis(Request $request)
    {
        $propertyId = $request->property_id;
        
        // Occupancy Rate
        $totalRooms = Room::when($propertyId, fn($q) => $q->where('property_id', $propertyId))->count();
        $occupiedRooms = Room::when($propertyId, fn($q) => $q->where('property_id', $propertyId))
            ->where('status', 'occupied')->count();
        $occupancyRate = $totalRooms > 0 ? round(($occupiedRooms / $totalRooms) * 100, 1) : 0;
        $vacantRooms = $totalRooms - $occupiedRooms;

        // Revenue (current month)
        $currentMonth = Carbon::now()->format('Y-m');
        $invoices = Invoice::when($propertyId, function($q) use ($propertyId) {
                return $q->whereHas('room', fn($rq) => $rq->where('property_id', $propertyId));
            })
            ->where('month', $currentMonth)
            ->get();
        
        $expectedRevenue = $invoices->sum('total_amount');
        $collectedRevenue = $invoices->sum('paid_amount');
        $revenueRate = $expectedRevenue > 0 ? round(($collectedRevenue / $expectedRevenue) * 100, 1) : 0;

        // Overdue invoices
        $overdueInvoices = Invoice::when($propertyId, function($q) use ($propertyId) {
                return $q->whereHas('room', fn($rq) => $rq->where('property_id', $propertyId));
            })
            ->where('balance', '>', 0)
            ->where('due_date', '<', now()->startOfDay())
            ->count();

        // AR Aging
        $arTotal = Invoice::when($propertyId, function($q) use ($propertyId) {
                return $q->whereHas('room', fn($rq) => $rq->where('property_id', $propertyId));
            })
            ->where('balance', '>', 0)
            ->sum('balance');

        // Maintenance tickets
        $openTickets = MaintenanceTicket::when($propertyId, function($q) use ($propertyId) {
                return $q->whereHas('room', fn($rq) => $rq->where('property_id', $propertyId));
            })
            ->whereIn('status', ['open', 'in_progress'])
            ->count();
        
        $overdueTickets = MaintenanceTicket::when($propertyId, function($q) use ($propertyId) {
                return $q->whereHas('room', fn($rq) => $rq->where('property_id', $propertyId));
            })
            ->where('status', 'open')
            ->where('priority', 'high')
            ->where('created_at', '<', Carbon::now()->subDays(2))
            ->count();

        return response()->json([
            'occupancy' => [
                'rate' => $occupancyRate,
                'occupied' => $occupiedRooms,
                'vacant' => $vacantRooms,
                'total' => $totalRooms
            ],
            'revenue' => [
                'expected' => $expectedRevenue,
                'collected' => $collectedRevenue,
                'rate' => $revenueRate,
                'formatted' => [
                    'expected' => number_format($expectedRevenue / 1000000, 0) . 'M',
                    'collected' => number_format($collectedRevenue / 1000000, 0) . 'M'
                ]
            ],
            'overdue' => [
                'count' => $overdueInvoices,
                'trend' => '+5.4%' // TODO: Calculate real trend
            ],
            'ar' => [
                'total' => $arTotal,
                'formatted' => number_format($arTotal / 1000000, 0) . 'M'
            ],
            'maintenance' => [
                'open' => $openTickets,
                'overdue' => $overdueTickets
            ]
        ]);
    }

    /**
     * Get today's worklist
     */
    public function worklist(Request $request)
    {
        $propertyId = $request->property_id;
        $tasks = [];

        // 1. Overdue invoices
        $overdueInvoices = Invoice::with(['room', 'tenant'])
            ->when($propertyId, function($q) use ($propertyId) {
                return $q->whereHas('room', fn($rq) => $rq->where('property_id', $propertyId));
            })
            ->where('balance', '>', 0)
            ->where('due_date', '<', now()->startOfDay())
            ->orderBy('due_date', 'asc')
            ->limit(3)
            ->get();

        foreach ($overdueInvoices as $invoice) {
            $daysOverdue = Carbon::parse($invoice->due_date)->diffInDays(Carbon::now());
            $tasks[] = [
                'task' => "Thu tiền: Quá hạn {$daysOverdue} ngày",
                'room' => $invoice->room->code ?? 'N/A',
                'amount' => number_format($invoice->balance / 1000000, 1) . 'M',
                'type' => 'billing-ar',
                'icon' => 'Receipt',
                'color' => 'text-amber-600',
                'priority' => 'high'
            ];
        }

        // 2. Expiring contracts (within 10 days)
        $expiringContracts = Contract::with(['room', 'tenant'])
            ->when($propertyId, function($q) use ($propertyId) {
                return $q->whereHas('room', fn($rq) => $rq->where('property_id', $propertyId));
            })
            ->where('status', 'active')
            ->whereBetween('end_date', [Carbon::now(), Carbon::now()->addDays(10)])
            ->orderBy('end_date', 'asc')
            ->limit(2)
            ->get();

        foreach ($expiringContracts as $contract) {
            $daysLeft = Carbon::now()->diffInDays(Carbon::parse($contract->end_date));
            $tasks[] = [
                'task' => "Nhắc hợp đồng: Hết hạn ({$daysLeft}d)",
                'room' => $contract->room->code ?? 'N/A',
                'amount' => '-',
                'type' => 'tenant-mgmt',
                'icon' => 'Clock',
                'color' => 'text-indigo-600',
                'priority' => 'medium'
            ];
        }

        // 3. Overdue maintenance tickets
        $overdueTickets = MaintenanceTicket::with('room')
            ->when($propertyId, function($q) use ($propertyId) {
                return $q->whereHas('room', fn($rq) => $rq->where('property_id', $propertyId));
            })
            ->where('status', 'open')
            ->where('priority', 'high')
            ->where('created_at', '<', Carbon::now()->subDays(1))
            ->orderBy('created_at', 'asc')
            ->limit(2)
            ->get();

        foreach ($overdueTickets as $ticket) {
            $tasks[] = [
                'task' => 'Bảo trì: Ticket quá hạn',
                'room' => $ticket->room->code ?? 'N/A',
                'amount' => '-',
                'type' => 'maintenance-sl',
                'icon' => 'Wrench',
                'color' => 'text-rose-600',
                'priority' => 'high'
            ];
        }

        return response()->json([
            'tasks' => array_slice($tasks, 0, 5),
            'total' => count($tasks)
        ]);
    }

    /**
     * Get revenue trend (last 30 days)
     */
    public function revenueTrend(Request $request)
    {
        $propertyId = $request->property_id;
        $days = $request->days ?? 30;

        $trend = [];
        $startDate = Carbon::now()->subDays($days);

        for ($i = 0; $i < $days; $i += 5) {
            $date = $startDate->copy()->addDays($i);
            $dateStr = $date->format('d/m');

            // Get invoices up to this date
            $invoices = Invoice::when($propertyId, function($q) use ($propertyId) {
                    return $q->whereHas('room', fn($rq) => $rq->where('property_id', $propertyId));
                })
                ->where('created_at', '<=', $date)
                ->where('month', '>=', $date->copy()->subMonth()->format('Y-m'))
                ->get();

            $trend[] = [
                'name' => $dateStr,
                'collected' => $invoices->sum('paid_amount'),
                'expected' => $invoices->sum('total_amount')
            ];
        }

        return response()->json($trend);
    }
}
