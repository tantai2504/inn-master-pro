<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Block extends Model
{
    use HasFactory;

    protected $fillable = ['property_id', 'name', 'sort_order'];

    public function property()
    {
        return $this->belongsTo(Property::class);
    }
}
