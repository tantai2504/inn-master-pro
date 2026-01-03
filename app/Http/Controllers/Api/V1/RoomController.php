<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Room;
use App\Models\Property;
use App\Models\Contract;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class RoomController extends Controller
{
    public function index(Request $request, Property $property)
    {
        $query = Room::where('property_id', $property->id)->with(['contracts.tenant', 'tickets' => function($q) {
            $q->orderBy('created_at', 'desc');
        }]);

        if ($q = $request->get('q')) {
            $query->where(function($q2) use ($q) {
                $q2->where('code', 'like', "%{$q}%")
                    ->orWhere('block_name', 'like', "%{$q}%");
            });
        }

        if ($status = $request->get('status')) {
            $query->where('status', $status);
        }

        if ($type = $request->get('type')) {
            $query->where('type', $type);
        }

        if ($min = $request->get('min_price')) {
            $query->where('price_month', '>=', (float) $min);
        }
        if ($max = $request->get('max_price')) {
            $query->where('price_month', '<=', (float) $max);
        }

        $sort = $request->get('sort', 'code');
        $dir = $request->get('dir', 'asc');

        $perPage = (int) $request->get('per_page', 15);

        $res = $query->with('property')->orderBy($sort, $dir)->paginate($perPage);

        return response()->json($res);
    }

    public function store(Request $request)
    {
        if (!in_array($request->user()->role, ['admin', 'manager'])) {
            return response()->json(['message' => 'Unauthorized. Only admin and manager can create rooms.'], 403);
        }
        $data = $request->validate([
            'property_id' => 'required|integer|exists:properties,id',
            'code' => ['required','string','max:100'],
            'block_name' => 'nullable|string|max:100',
            'floor' => 'nullable|integer',
            'status' => ['nullable','in:vacant,occupied,maintenance,reserved'],
            'price_month' => 'required|numeric|min:0',
            'electricity_price' => 'nullable|numeric|min:0',
            'water_price' => 'nullable|numeric|min:0',
            'type' => 'nullable|string|max:50',
            'note' => 'nullable|string',
            'current_electricity' => 'nullable|numeric|min:0',
            'current_water' => 'nullable|numeric|min:0',
        ]);

        // unique code per property
        $exists = Room::where('property_id', $data['property_id'])->where('code', $data['code'])->exists();
        if ($exists) {
            return response()->json(['message' => 'Room code already exists for this property'], 422);
        }

        if (isset($data['current_electricity']) || isset($data['current_water'])) {
            $data['last_meter_reading'] = [
                'electricity' => $data['current_electricity'] ?? 0,
                'water' => $data['current_water'] ?? 0,
                'date' => now()->toIso8601String()
            ];
        }

        $room = Room::create($data);
        return response()->json(['message' => 'Room created', 'room' => $room], 201);
    }

    public function show(Room $room)
    {
        $room->load(['property', 'contracts', 'tickets']);
        return response()->json($room);
    }

    public function update(Request $request, Room $room)
    {
        if (!in_array($request->user()->role, ['admin', 'manager'])) {
            return response()->json(['message' => 'Unauthorized. Only admin and manager can update rooms.'], 403);
        }
        $data = $request->validate([
            'code' => ['sometimes','required','string','max:100'],
            'block_name' => 'nullable|string|max:100',
            'floor' => 'nullable|integer',
            'status' => ['nullable','in:vacant,occupied,maintenance,reserved'],
            'price_month' => 'nullable|numeric|min:0',
            'electricity_price' => 'nullable|numeric|min:0',
            'water_price' => 'nullable|numeric|min:0',
            'type' => 'nullable|string|max:50',
            'note' => 'nullable|string',
            'current_electricity' => 'nullable|numeric|min:0',
            'current_water' => 'nullable|numeric|min:0',
        ]);

        if (isset($data['code']) && $data['code'] !== $room->code) {
            $exists = Room::where('property_id', $room->property_id)->where('code', $data['code'])->where('id', '!=', $room->id)->exists();
            if ($exists) {
                return response()->json(['message' => 'Room code already exists for this property'], 422);
            }
        }

        if (isset($data['current_electricity']) || isset($data['current_water'])) {
            $data['last_meter_reading'] = [
                'electricity' => $data['current_electricity'] ?? ($room->last_meter_reading['electricity'] ?? 0),
                'water' => $data['current_water'] ?? ($room->last_meter_reading['water'] ?? 0),
                'date' => now()->toIso8601String()
            ];
        }

        $room->update($data);
        return response()->json(['message' => 'Room updated', 'room' => $room]);
    }

    public function destroy(Request $request, Room $room)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Unauthorized. Only admin can delete rooms.'], 403);
        }
        // prevent deletion if active contracts exist
        $active = Contract::where('room_id', $room->id)->where('status', 'active')->exists();
        if ($active) {
            return response()->json(['message' => 'Room has active contract(s) and cannot be deleted'], 422);
        }

        $room->delete();
        return response()->json(['message' => 'Room deleted']);
    }

    public function setStatus(Request $request, Room $room)
    {
        $data = $request->validate([
            'status' => ['required','in:vacant,occupied,maintenance,reserved']
        ]);

        $room->status = $data['status'];
        $room->save();

        return response()->json(['message' => 'Status updated', 'room' => $room]);
    }
}
