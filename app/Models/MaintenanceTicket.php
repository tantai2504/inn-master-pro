<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MaintenanceTicket extends Model
{
    use HasFactory;
    
    protected $guarded = [];
    
    protected $casts = [
        'sla_due_at' => 'datetime', 
        'closed_at' => 'datetime',
        'cost' => 'decimal:2'
    ];
    
    protected $appends = ['is_overdue'];

    public function room() 
    { 
        return $this->belongsTo(Room::class); 
    }
    
    public function creator() 
    { 
        return $this->belongsTo(User::class, 'created_by'); 
    }
    
    public function assignee() 
    { 
        return $this->belongsTo(User::class, 'assigned_to'); 
    }
    
    public function events() 
    { 
        return $this->hasMany(TicketEvent::class)->latest(); 
    }

    public function getIsOverdueAttribute()
    {
        if ($this->status === 'done') return false;
        return $this->sla_due_at && now()->gt($this->sla_due_at);
    }
}
