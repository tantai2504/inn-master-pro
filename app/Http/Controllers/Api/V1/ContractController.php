<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contract;
use App\Models\Property;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ContractController extends Controller
{
    public function index(Request $request, Property $property)
    {
        $q = $request->get('q');
        $query = Contract::whereHas('room', fn($q2) => $q2->where('property_id', $property->id));
        if ($q) {
            $query->whereHas('tenant', fn($t) => $t->where('full_name', 'like', "%{$q}%"));
        }
        $res = $query->with(['tenant', 'room'])->paginate($request->get('per_page', 15));
        return response()->json($res);
    }

    public function renew(Request $request, Contract $contract)
    {
        $data = $request->validate([
            'end_date' => 'required|date|after:'.$contract->start_date,
            'rent_amount' => 'nullable|numeric|min:0'
        ]);

        return DB::transaction(function () use ($contract, $data) {
            $contract->end_date = $data['end_date'];
            if (isset($data['rent_amount'])) {
                $contract->rent_amount = $data['rent_amount'];
            }
            $contract->save();
            return response()->json(['message' => 'Contract renewed', 'contract' => $contract]);
        });
    }

    public function end(Request $request, Contract $contract)
    {
        $data = $request->validate([
            'effective_date' => 'nullable|date'
        ]);

        return DB::transaction(function () use ($contract, $data) {
            $contract->status = 'ended';
            $contract->end_date = $data['effective_date'] ?? now()->toDateString();
            $contract->save();

            $room = $contract->room;
            if ($room) {
                $room->status = 'vacant';
                $room->save();
            }

            return response()->json(['message' => 'Contract ended', 'contract' => $contract]);
        });
    }
}
