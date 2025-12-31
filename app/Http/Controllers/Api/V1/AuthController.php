<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Tài khoản hoặc mật khẩu không đúng.'],
            ]);
        }

        // Using Sanctum
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user
        ]);
    }

    public function me(Request $request) 
    {
        return response()->json($request->user());
    }

    // List Users
    public function index()
    {
        return response()->json(User::all());
    }
    
    // Create User
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required',
            'email' => 'required|email|unique:users',
            'password' => 'required|min:6',
            'role' => 'required|in:admin,manager',
        ]);

        $data['password'] = Hash::make($data['password']);
        
        $user = User::create($data);

        return response()->json($user);
    }

    // Update User
    public function update(Request $request, User $user)
    {
        $data = $request->validate([
           'name' => 'sometimes',
           'email' => 'sometimes|email|unique:users,email,'.$user->id,
           'role' => 'sometimes|in:admin,manager',
           'password' => 'sometimes|nullable|min:6'
        ]);
        
        if (isset($data['password']) && $data['password']) {
            $data['password'] = Hash::make($data['password']);
        } else {
            unset($data['password']);
        }

        $user->update($data);
        return response()->json($user);
    }

    public function destroy(User $user)
    {
        $user->delete();
        return response()->json(['message' => 'User deleted']);
    }
}
