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
        Schema::create('maintenance_tickets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->foreignId('room_id')->constrained()->cascadeOnDelete();
            $table->string('type'); // electric, water, ac, etc
            $table->string('status')->default('open')->index(); // open, in_progress, done
            $table->string('priority')->default('medium'); // low, medium, high
            $table->text('description')->nullable();
            
            // Users
            $table->foreignId('created_by')->constrained('users');
            $table->foreignId('assigned_to')->nullable()->constrained('users');
            
            // Timing
            $table->dateTime('sla_due_at')->nullable();
            $table->dateTime('closed_at')->nullable();
            
            // Closing info
            $table->text('close_note')->nullable();
            $table->decimal('cost', 15, 2)->default(0);
            
            $table->timestamps();
        });

        Schema::create('ticket_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('maintenance_ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users'); // Nullable if system gen? But better restrict
            $table->string('event_type'); // created, status_change, assigned, commented, closed
            $table->text('note')->nullable();
            $table->timestamps();
        });

        // Add Denormalization fields to rooms
        Schema::table('rooms', function (Blueprint $table) {
            $table->boolean('has_open_ticket')->default(false);
            $table->integer('open_ticket_count')->default(0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rooms', function (Blueprint $table) {
            $table->dropColumn(['has_open_ticket', 'open_ticket_count']);
        });
        Schema::dropIfExists('ticket_events');
        Schema::dropIfExists('maintenance_tickets');
    }
};
