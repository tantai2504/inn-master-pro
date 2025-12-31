<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\User; // Assuming User model is in App\Models

class SystemLog extends Model
{
    use HasFactory;

    protected $fillable = ['user_id', 'action', 'module', 'target_name', 'details', 'ip_address'];

    protected $casts = [
        'details' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
