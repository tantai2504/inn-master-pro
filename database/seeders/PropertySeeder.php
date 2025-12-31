<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Property;

class PropertySeeder extends Seeder
{
    public function run(): void
    {
        // Create default property if not exists
        if (Property::count() === 0) {
            Property::create([
                'name' => 'Căn hộ dịch vụ Quận 1',
                'status' => 'active',
                'default_billing_day' => 1,
                'timezone' => 'Asia/Ho_Chi_Minh',
            ]);
        }
    }
}
