<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SystemLog;
use Illuminate\Http\Request;

class SystemLogController extends Controller
{
    public function index(Request $request)
    {
        $query = SystemLog::with('user:id,name')->latest();
        
        if ($request->module) {
            $query->where('module', $request->module);
        }

        // Limit 50 for now or pagination
        return response()->json($query->paginate(50));
    }
}
