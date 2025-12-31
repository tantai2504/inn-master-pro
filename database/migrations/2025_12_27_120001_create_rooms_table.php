<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->onDelete('cascade');
            $table->string('code');
            $table->string('block_name')->nullable();
            $table->integer('floor')->nullable();
            $table->string('status')->default('vacant'); // vacant, occupied, maintenance, reserved
            $table->decimal('price_month', 10, 2);
            $table->decimal('electricity_price', 10, 2)->nullable();
            $table->decimal('water_price', 10, 2)->nullable();
            $table->string('type')->nullable();
            $table->text('note')->nullable();
            $table->timestamps();

            $table->unique(['property_id', 'code']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rooms');
    }
};
