<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Property;
use Illuminate\Http\Request;

class PropertyController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        // Assume admin/owner sees all, others see assigned
        if (in_array($user->role, ['admin', 'owner'])) {
             return response()->json(Property::all());
        }
        return response()->json($user->properties);
    }

    public function show($id)
    {
        $property = Property::findOrFail($id);
        return response()->json($property);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required',
            'address' => 'nullable',
            'default_billing_day' => 'integer|nullable'
        ]);
        $property = Property::create($data);
        return response()->json($property, 201);
    }

    public function update(Request $request, Property $property)
    {
        $data = $request->validate([
             'name' => 'sometimes',
             'address' => 'nullable',
             'default_billing_day' => 'integer|nullable',
             'status' => 'sometimes' 
        ]);
        $property->update($data);
        return response()->json($property);
    }
}
