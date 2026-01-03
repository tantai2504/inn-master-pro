<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\MaintenanceTicket;
use App\Models\TicketEvent;
use App\Models\Room;
use Illuminate\Http\Request;

class TicketController extends Controller
{
    public function index(Request $request)
    {
        // 1. Base Query
        $query = MaintenanceTicket::with(['room:id,code', 'assignee:id,name', 'events.user:id,name']);

        // 2. Filter Logic
        if ($propId = $request->property_id) {
            $query->where('property_id', $propId);
        }

        if ($status = $request->get('status')) {
            $query->where('status', $status);
        }

        if ($request->filter === 'overdue') {
            $query->where('status', '!=', 'done')->where('sla_due_at', '<', now());
        }

        if ($q = $request->get('q')) {
            $query->where(function($group) use ($q) {
                $group->whereHas('room', function($sq) use ($q) {
                    $sq->where('code', 'like', "%{$q}%");
                })->orWhere('description', 'like', "%{$q}%");
            });
        }

        // 3. Sorting
        $sort = $request->get('sort', 'created_desc');
        if ($sort === 'sla_due_asc') $query->orderBy('sla_due_at', 'asc');
        else $query->latest(); // Default newest first

        // 4. Pagination & Transformation
        $tickets = $query->paginate($request->get('per_page', 15));
        
        $tickets->getCollection()->transform(function ($ticket) {
            return [
                'id' => $ticket->id,
                'room_name' => $ticket->room ? $ticket->room->code : 'N/A',
                'type' => $ticket->type,
                'priority' => $ticket->priority,
                'status' => $ticket->status,
                'description' => $ticket->description ?? '',
                'sla_due_at' => $ticket->sla_due_at,
                'created_at' => $ticket->created_at,
                'is_overdue' => $ticket->is_overdue, 
                'assignee_name' => $ticket->assignee ? $ticket->assignee->name : null,
                'assignee_id' => $ticket->assigned_to,
                // Giữ lại object room/assignee phòng trường hợp cần chi tiết sâu hơn
                'room' => $ticket->room,
                'assignee' => $ticket->assignee,
                'events' => $ticket->events
            ];
        });

        return response()->json($tickets);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'property_id' => 'required|exists:properties,id',
            'room_id' => 'required|exists:rooms,id',
            'type' => 'required|string',
            'priority' => 'required|in:low,medium,high',
            'description' => 'required|string',
            'assigned_to_user_id' => 'nullable|exists:users,id'
        ]);

        $slaHours = match($data['priority']) {
            'high' => 24,
            'low' => 72,
            default => 48
        };

        $ticket = MaintenanceTicket::create([
            'property_id' => $data['property_id'],
            'room_id' => $data['room_id'],
            'type' => $data['type'],
            'priority' => $data['priority'],
            'description' => $data['description'],
            'assigned_to' => $data['assigned_to_user_id'] ?? null,
            'created_by' => $request->user()->id,
            'status' => 'open',
            'sla_due_at' => now()->addHours($slaHours)
        ]);

        // Event
        TicketEvent::create([
            'maintenance_ticket_id' => $ticket->id,
            'user_id' => $request->user()->id,
            'event_type' => 'created',
            'note' => 'Ticket created'
        ]);
        
        // Update Room Stats
        $ticket->room->increment('open_ticket_count');
        $ticket->room->update(['has_open_ticket' => true]);

        return response()->json($ticket->load(['room', 'assignee']), 201);
    }

    public function show($id)
    {
        $ticket = MaintenanceTicket::with(['room', 'creator:id,name', 'assignee:id,name', 'events.user:id,name'])->findOrFail($id);
        return response()->json($ticket);
    }
}
