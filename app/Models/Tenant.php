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

    protected $appends = ['debt'];

    public function contracts()
    {
        return $this->hasMany(Contract::class);
    }

    public function invoices()
    {
        return $this->hasMany(Invoice::class);
    }

    public function getDebtAttribute()
    {
        return (float) $this->invoices()->where('status', '!=', 'void')->where('balance', '>', 0)->sum('balance');
    }
}
