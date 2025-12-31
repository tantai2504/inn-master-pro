<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Property;
use App\Models\Block;

class BlockController extends Controller
{
    public function index(Property $property)
    {
        return response()->json($property->blocks()->orderBy('sort_order')->get());
    }

    public function store(Request $request, Property $property)
    {
        $data = $request->validate([
            'name' => 'required',
            'sort_order' => 'integer'
        ]);
        $block = $property->blocks()->create($data);
        return response()->json($block, 201);
    }

    public function update(Request $request, Block $block)
    {
        $data = $request->validate([
            'name' => 'sometimes|string',
            'sort_order' => 'sometimes|integer'
        ]);
        $block->update($data);
        return response()->json($block);
    }
}
