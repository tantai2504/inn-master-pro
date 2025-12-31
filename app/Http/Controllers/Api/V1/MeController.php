<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class MeController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
            ],
            'role' => $user->role,
            'preferences' => $user->preferences ?: ['language' => 'vn']
        ]);
    }

    public function update(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => 'sometimes|string',
            'phone' => 'sometimes|string|nullable'
        ]);
        $user->update($data);
        return $this->index($request);
    }

    public function updatePreferences(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'language' => 'required|in:vn,en'
        ]);
        
        $prefs = $user->preferences ?: [];
        $prefs['language'] = $data['language'];
        
        $user->preferences = $prefs;
        $user->save();
        
        return response()->json(['message' => 'Preferences updated']);
    }
}
