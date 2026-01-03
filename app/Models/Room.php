<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Room extends Model
{
    use HasFactory;

    protected $fillable = [
        'property_id',
        'code',
        'block_name',
        'floor',
        'status',
        'price_month',
        'type',
        'electricity_price',
        'water_price',
        'note',
        'has_open_ticket',
        'open_ticket_count',
        'last_meter_reading',
    ];

    protected $casts = [
        'last_meter_reading' => 'array',
        'has_open_ticket' => 'boolean',
    ];

    protected $appends = ['lastReading', 'debt'];

    public function getLastReadingAttribute()
    {
        return $this->last_meter_reading;
    }

    public function getDebtAttribute()
    {
        return (float) $this->invoices()->where('status', '!=', 'void')->where('balance', '>', 0)->sum('balance');
    }

    public function property()
    {
        return $this->belongsTo(Property::class);
    }

    public function contracts()
    {
        return $this->hasMany(Contract::class);
    }

    public function tickets()
    {
        return $this->hasMany(MaintenanceTicket::class);
    }

    public function invoices()
    {
        return $this->hasMany(Invoice::class);
    }
}
