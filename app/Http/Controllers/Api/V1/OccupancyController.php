<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Room;
use App\Models\Tenant;
use App\Models\Contract;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;

class OccupancyController extends Controller
{
    public function checkIn(Request $request, Room $room)
    {
        $data = $request->validate([
            'tenant_id' => 'nullable|integer|exists:tenants,id',
            'tenant' => 'nullable|array',
            'tenant.full_name' => 'required_without:tenant_id|string|max:255',
            'tenant.phone' => 'required_without:tenant_id|string|max:50', // Phone is mandatory in DB
            'tenant.id_number' => 'nullable|string|max:100',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'rent_amount' => 'required|numeric|min:0',
            'deposit_amount' => 'nullable|numeric|min:0',
            'duration_months' => 'nullable|integer|min:1',
            'electricity' => 'nullable|numeric|min:0',
            'water' => 'nullable|numeric|min:0',
            'note' => 'nullable|string'
        ]);

        if ($room->status !== 'vacant') {
            return response()->json(['message' => 'Room is not vacant'], 422);
        }

        return DB::transaction(function () use ($data, $room) {
            if (!empty($data['tenant_id'])) {
                $tenant = Tenant::find($data['tenant_id']);
            } else {
                $t = $data['tenant'] ?? [];
                $tenant = Tenant::create([
                    'full_name' => $t['full_name'] ?? 'Unknown',
                    'phone' => $t['phone'] ?? null,
                    'id_number' => $t['id_number'] ?? null,
                    'note' => $t['note'] ?? null,
                ]);
            }

            $start = isset($data['start_date']) ? Carbon::parse($data['start_date']) : Carbon::today();
            $end = isset($data['end_date']) ? Carbon::parse($data['end_date']) : null;
            
            if (!$end && !empty($data['duration_months'])) {
                $end = $start->copy()->addMonths($data['duration_months']);
            }

            $note = $data['note'] ?? '';
            if (isset($data['electricity'])) $note .= "\nChỉ số điện đầu: " . $data['electricity'];
            if (isset($data['water'])) $note .= "\nChỉ số nước đầu: " . $data['water'];

            $contract = Contract::create([
                'room_id' => $room->id,
                'tenant_id' => $tenant->id,
                'start_date' => $start->toDateString(),
                'end_date' => $end?->toDateString(),
                'billing_day' => now()->day,
                'rent_amount' => $data['rent_amount'],
                'deposit_amount' => $data['deposit_amount'] ?? 0,
                'status' => 'active',
                'note' => trim($note) ?: null,
            ]);

            $room->status = 'occupied';
            $room->save();

            return response()->json([
                'message' => 'Checked in',
                'contract' => $contract,
                'room' => $room->fresh()->load('property')
            ], 201);
        });
    }

    public function checkOut(Request $request, Room $room)
    {
        $data = $request->validate([
            'contract_id' => 'nullable|integer|exists:contracts,id',
            'checkout_date' => 'nullable|date',
            'electricity_end' => 'nullable|numeric|min:0',
            'water_end' => 'nullable|numeric|min:0',
        ]);

        return DB::transaction(function () use ($data, $room) {
            $contract = null;
            if (!empty($data['contract_id'])) {
                $contract = Contract::find($data['contract_id']);
            } else {
                $contract = Contract::where('room_id', $room->id)->where('status', 'active')->latest()->first();
            }

            if ($contract) {
                $contract->status = 'ended';
                $contract->end_date = $data['checkout_date'] ?? now()->toDateString();
                
                $note = $contract->note ?? '';
                $date = $data['checkout_date'] ?? now()->toDateString();
                if (isset($data['electricity_end'])) $note .= "\n[$date] Chỉ số điện cuối: " . $data['electricity_end'];
                if (isset($data['water_end'])) $note .= "\n[$date] Chỉ số nước cuối: " . $data['water_end'];
                
                $contract->note = trim($note);
                $contract->save();
            }

            $room->status = 'vacant';
            $room->save();

            return response()->json(['message' => 'Checked out', 'contract' => $contract, 'room' => $room], 200);
        });
    }

    public function moveRoom(Request $request, Contract $contract)
    {
        $data = $request->validate([
            'to_room_id' => 'required|integer|exists:rooms,id',
            'effective_date' => 'nullable|date'
        ]);

        $toRoom = Room::find($data['to_room_id']);

        if ($toRoom->status !== 'vacant') {
            return response()->json(['message' => 'Destination room is not vacant'], 422);
        }

        return DB::transaction(function () use ($contract, $toRoom, $data) {
            $fromRoom = $contract->room;

            // end old contract
            $contract->status = 'moved';
            $contract->end_date = $data['effective_date'] ?? now()->toDateString();
            $contract->save();

            // create new contract for new room
            $new = Contract::create([
                'room_id' => $toRoom->id,
                'tenant_id' => $contract->tenant_id,
                'start_date' => $data['effective_date'] ?? now()->toDateString(),
                'end_date' => null,
                'billing_day' => $contract->billing_day,
                'rent_amount' => $contract->rent_amount,
                'deposit_amount' => $contract->deposit_amount,
                'status' => 'active',
            ]);

            $fromRoom->status = 'vacant';
            $fromRoom->save();

            $toRoom->status = 'occupied';
            $toRoom->save();

            return response()->json(['message' => 'Moved', 'from' => $fromRoom, 'to' => $toRoom, 'contract' => $new], 200);
        });
    }
}
