<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tenant extends Model
{
    use HasFactory;

    protected $fillable = [
        'full_name',
        'phone',
        'id_number',
        'note',
    ];

    public function contracts()
    {
        return $this->hasMany(Contract::class);
    }
}
