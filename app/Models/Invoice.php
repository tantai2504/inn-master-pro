<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Invoice extends Model
{
    use HasFactory;

    protected $guarded = [];

    protected $casts = [
        'due_date' => 'date',
        'period_start' => 'date',
        'period_end' => 'date',
        'last_reminder_at' => 'datetime',
        'total_amount' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'balance' => 'decimal:2',
    ];

    protected $appends = ['is_overdue', 'overdue_days'];

    public function items()
    {
        return $this->hasMany(InvoiceItem::class);
    }

    public function payments()
    {
        return $this->hasMany(InvoicePayment::class);
    }

    public function reminders()
    {
        return $this->hasMany(InvoiceReminder::class);
    }

    public function room()
    {
        return $this->belongsTo(Room::class);
    }

    public function tenant()
    {
        return $this->belongsTo(Tenant::class);
    }

    public function contract()
    {
        return $this->belongsTo(Contract::class);
    }

    public function getIsOverdueAttribute()
    {
        return $this->balance > 0 && $this->due_date < now()->startOfDay();
    }

    public function getOverdueDaysAttribute()
    {
        if ($this->balance <= 0) return 0;
        if ($this->due_date >= now()->startOfDay()) return 0;
        return (int) now()->startOfDay()->diffInDays($this->due_date);
    }
}
