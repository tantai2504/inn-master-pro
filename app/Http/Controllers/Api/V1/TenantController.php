<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use Illuminate\Http\Request;

class TenantController extends Controller
{
    public function index(Request $request)
    {
        $q = $request->get('q');
        $propertyId = $request->get('property_id');
        
        $query = Tenant::with(['contracts.room']);
        
        if ($q) {
            $query->where('full_name', 'like', "%{$q}%")->orWhere('phone', 'like', "%{$q}%");
        }
        
        // Filter by property through contracts
        if ($propertyId) {
            $query->whereHas('contracts.room', function($q) use ($propertyId) {
                $q->where('property_id', $propertyId);
            });
        }
        
        $perPage = (int) $request->get('per_page', 15);
        $res = $query->paginate($perPage);
        return response()->json($res);
    }

    public function show(Tenant $tenant)
    {
        $tenant->load(['contracts.room.property', 'invoices' => function($q) {
            $q->orderBy('month', 'desc');
        }, 'invoices.payments']);
        return response()->json($tenant);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'full_name' => 'required|string|max:255',
            'phone' => 'nullable|string|max:50',
            'id_number' => 'nullable|string|max:100',
            'note' => 'nullable|string'
        ]);

        $tenant = Tenant::create($data);
        return response()->json(['message' => 'Tenant created', 'tenant' => $tenant], 201);
    }

    public function update(Request $request, Tenant $tenant)
    {
        $data = $request->validate([
            'full_name' => 'sometimes|required|string|max:255',
            'phone' => 'nullable|string|max:50',
            'id_number' => 'nullable|string|max:100',
            'note' => 'nullable|string'
        ]);

        $tenant->update($data);
        return response()->json(['message' => 'Tenant updated', 'tenant' => $tenant]);
    }
    public function destroy(Request $request, Tenant $tenant)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Unauthorized. Only admin can delete tenants.'], 403);
        }
        
        // Check active contracts
        if ($tenant->contracts()->where('status', 'active')->exists()) {
             return response()->json(['message' => 'Cannot delete tenant with active contracts'], 422);
        }
        
        $tenant->delete();
        return response()->json(['message' => 'Tenant deleted']);
    }
}
