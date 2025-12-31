<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Property extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'status',
        'default_billing_day',
        'timezone',
    ];

    public function rooms()
    {
        return $this->hasMany(Room::class);
    }
}
