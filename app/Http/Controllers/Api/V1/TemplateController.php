<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Template;

class TemplateController extends Controller
{
    public function index(Request $request)
    {
        $query = Template::query();
        if ($request->has('type')) {
            $query->where('type', $request->type);
        }
        if ($request->has('language')) {
            $query->where('language', $request->language);
        }
        if ($request->has('property_id')) {
            $query->where('property_id', $request->property_id);
        }
        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'property_id' => 'nullable|exists:properties,id',
            'type' => 'required',
            'language' => 'required|in:vn,en',
            'name' => 'required',
            'content' => 'required',
            'tone' => 'nullable',
            'is_active' => 'boolean'
        ]);
        $template = Template::create($data);
        return response()->json($template, 201);
    }

    public function update(Request $request, Template $template)
    {
        $data = $request->validate([
           'name' => 'sometimes',
           'content' => 'sometimes',
           'is_active' => 'sometimes|boolean',
           'tone' => 'sometimes'
        ]);
        $template->update($data);
        return response()->json($template);
    }

    public function preview(Request $request, Template $template)
    {
        $data = $request->validate(['sample' => 'required|array']);
        $sample = $data['sample'];
        
        $content = $template->content;
        foreach ($sample as $key => $value) {
            $content = str_replace("{{{$key}}}", (string)$value, $content);
        }

        return response()->json([
            'rendered' => $content,
            'warnings' => []
        ]);
    }
}
