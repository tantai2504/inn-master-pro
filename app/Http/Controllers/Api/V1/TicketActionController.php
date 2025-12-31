<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\MaintenanceTicket;
use App\Models\TicketEvent;
use Illuminate\Http\Request;

class TicketActionController extends Controller
{
    public function assign(Request $request, $id)
    {
        $ticket = MaintenanceTicket::findOrFail($id);
        
        // Authorization: Owner/Manager only (can implement Gate/Policy later)
        if (!in_array($request->user()->role, ['admin', 'manager', 'owner'])) {
             return response()->json(['message' => 'Unauthorized'], 403);
        }

        $userId = $request->input('assigned_to_user_id');
        if ($request->input('me')) {
            $userId = $request->user()->id;
        }

        $ticket->update(['assigned_to' => $userId]);

        TicketEvent::create([
            'maintenance_ticket_id' => $ticket->id,
            'user_id' => $request->user()->id,
            'event_type' => 'assigned',
            'note' => 'Assigned to user ID ' . $userId
        ]);

        return response()->json($ticket->load('assignee'));
    }

    public function setStatus(Request $request, $id)
    {
        $ticket = MaintenanceTicket::findOrFail($id);
        $data = $request->validate([
            'status' => 'required|in:open,in_progress,done',
            'note' => 'nullable|string'
        ]);

        $oldStatus = $ticket->status;
        $ticket->update(['status' => $data['status']]);

        TicketEvent::create([
            'maintenance_ticket_id' => $ticket->id,
            'user_id' => $request->user()->id,
            'event_type' => 'status_change',
            'note' => "Changed status from $oldStatus to {$data['status']}. " . ($data['note'] ?? '')
        ]);
        
        $this->updateRoomStats($ticket);

        return response()->json($ticket);
    }

    public function close(Request $request, $id)
    {
        $ticket = MaintenanceTicket::findOrFail($id);
        $data = $request->validate([
            'close_note' => 'required|string',
            'cost_amount' => 'nullable|numeric'
        ]);

        $ticket->update([
            'status' => 'done',
            'closed_at' => now(),
            'close_note' => $data['close_note'],
            'cost' => $data['cost_amount'] ?? 0
        ]);

        TicketEvent::create([
            'maintenance_ticket_id' => $ticket->id,
            'user_id' => $request->user()->id,
            'event_type' => 'closed',
            'note' => 'Closed ticket. ' . $data['close_note']
        ]);
        
        $this->updateRoomStats($ticket);

        return response()->json($ticket);
    }

    private function updateRoomStats($ticket) 
    {
        $room = $ticket->room;
        // Recount open tickets
        $count = MaintenanceTicket::where('room_id', $room->id)->where('status', '!=', 'done')->count();
        $room->update([
            'open_ticket_count' => $count,
            'has_open_ticket' => $count > 0
        ]);
    }
}
