<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AdminUserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::query()->with('properties:id,name');
        
        if ($request->q) {
            $query->where('name', 'like', "%{$request->q}%")
                  ->orWhere('email', 'like', "%{$request->q}%");
        }
        
        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required',
            'email' => 'required|email|unique:users',
            'role' => 'required|in:admin,manager,staff',
            'phone' => 'nullable',
            'property_ids' => 'array',
            'password' => 'required|min:6'
        ]);
        
        $data['password'] = Hash::make($data['password']);
        
        $user = User::create($data);
        
        if (!empty($data['property_ids'])) {
            $user->properties()->sync($data['property_ids']);
        }

        \App\Models\SystemLog::create([
            'user_id' => $request->user()->id,
            'action' => 'create',
            'module' => 'users',
            'target_name' => $user->name,
            'details' => ['role' => $user->role, 'properties' => $data['property_ids'] ?? []],
            'ip_address' => $request->ip()
        ]);

        return response()->json($user->load('properties'), 201);
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'name' => 'sometimes',
            'phone' => 'nullable',
            'status' => 'sometimes',
            'role' => 'sometimes|in:admin,manager,staff',
            'property_ids' => 'sometimes|array',
            'password' => 'nullable|min:6'
        ]);

        if (!empty($data['password'])) {
             $data['password'] = Hash::make($data['password']);
        } else {
             unset($data['password']); // Don't nullify password
        }
        
        $user->update($data);

        if (isset($data['property_ids'])) {
            $user->properties()->sync($data['property_ids']);
        }

        \App\Models\SystemLog::create([
            'user_id' => $request->user()->id,
            'action' => 'update',
            'module' => 'users',
            'target_name' => $user->name,
            'details' => $data,
            'ip_address' => $request->ip()
        ]);

        return response()->json($user->load('properties'));
    }
    
    public function updateRole(Request $request, User $user) 
    {
         $data = $request->validate(['role' => 'required|string']);
         $user->update(['role' => $data['role']]);
         
         \App\Models\SystemLog::create([
            'user_id' => $request->user()->id,
            'action' => 'update_role',
            'module' => 'users',
            'target_name' => $user->name,
            'details' => ['new_role' => $data['role']],
            'ip_address' => $request->ip()
        ]);
        
         return response()->json($user);
    }

    public function updateProperties(Request $request, User $user)
    {
         $data = $request->validate(['property_ids' => 'required|array']);
         $user->properties()->sync($data['property_ids']);
         
         \App\Models\SystemLog::create([
            'user_id' => $request->user()->id,
            'action' => 'update_access',
            'module' => 'users',
            'target_name' => $user->name,
            'details' => ['properties' => $data['property_ids']],
            'ip_address' => $request->ip()
         ]);

         return response()->json($user->load('properties'));
    }

    public function destroy(Request $request, User $user)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Cannot delete yourself'], 422);
        }
        
        $name = $user->name;
        $user->delete();
        
        \App\Models\SystemLog::create([
            'user_id' => $request->user()->id,
            'action' => 'delete',
            'module' => 'users',
            'target_name' => $name,
            'details' => ['deleted_id' => $user->id],
            'ip_address' => $request->ip()
        ]);

        return response()->json(['message' => 'User deleted']);
    }
}
