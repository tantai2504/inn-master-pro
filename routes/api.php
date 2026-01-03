<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\PropertyController;
use App\Http\Controllers\Api\V1\RoomController;
use App\Http\Controllers\Api\V1\OccupancyController;
use App\Http\Controllers\Api\V1\TenantController;
use App\Http\Controllers\Api\V1\ContractController;
use App\Http\Controllers\Api\V1\TicketController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\AdminUserController;
use App\Http\Controllers\Api\V1\SystemLogController;
use App\Http\Controllers\Api\V1\TicketStatsController;
use App\Http\Controllers\Api\V1\TicketActionController;

Route::prefix('v1')->group(function () {

    // Auth - Public route
    Route::post('/auth/login', [App\Http\Controllers\Api\V1\AuthController::class, 'login']);

    // All other routes require authentication
    Route::middleware('auth:sanctum')->group(function() {
        // S1: Profile
        Route::get('/me', [App\Http\Controllers\Api\V1\MeController::class, 'index']);
        Route::patch('/me', [App\Http\Controllers\Api\V1\MeController::class, 'update']);
        Route::patch('/me/preferences', [App\Http\Controllers\Api\V1\MeController::class, 'updatePreferences']);

        // S2: Properties & Blocks
        Route::get('/properties', [PropertyController::class, 'index']);
        Route::get('/properties/{property}', [PropertyController::class, 'show']);
        Route::post('/properties', [PropertyController::class, 'store']);
        Route::patch('/properties/{property}', [PropertyController::class, 'update']);

        Route::get('/properties/{property}/blocks', [App\Http\Controllers\Api\V1\BlockController::class, 'index']);
        Route::post('/properties/{property}/blocks', [App\Http\Controllers\Api\V1\BlockController::class, 'store']);
        Route::patch('/blocks/{block}', [App\Http\Controllers\Api\V1\BlockController::class, 'update']);

        // S3: Users & Permissions
        Route::apiResource('users', AdminUserController::class);
        Route::put('users/{user}/role', [AdminUserController::class, 'updateRole']);
        Route::put('users/{user}/properties', [AdminUserController::class, 'updateProperties']);

        // S4: Logs
        Route::get('logs', [SystemLogController::class, 'index']);

        // S5: Templates
        Route::get('/templates', [App\Http\Controllers\Api\V1\TemplateController::class, 'index']);
        Route::post('/templates', [App\Http\Controllers\Api\V1\TemplateController::class, 'store']);
        Route::patch('/templates/{template}', [App\Http\Controllers\Api\V1\TemplateController::class, 'update']);
        Route::post('/templates/{template}/preview', [App\Http\Controllers\Api\V1\TemplateController::class, 'preview']);

        // S6: Maintenance Tickets
        Route::get('/tickets', [TicketController::class, 'index']);
        Route::post('/tickets', [TicketController::class, 'store']);
        Route::get('/tickets/stats', [TicketStatsController::class, 'show']);
        Route::get('/tickets/{ticket}', [TicketController::class, 'show']);
        Route::post('/tickets/{ticket}/assign', [TicketActionController::class, 'assign']);
        Route::post('/tickets/{ticket}/status', [TicketActionController::class, 'setStatus']);
        Route::post('/tickets/{ticket}/close', [TicketActionController::class, 'close']);


        // S7: Billing & Invoices
        Route::get('/invoices', [App\Http\Controllers\Api\V1\InvoiceController::class, 'index']);
        Route::get('/invoices/stats', [App\Http\Controllers\Api\V1\InvoiceStatsController::class, 'show']);
        Route::get('/invoices/{invoice}', [App\Http\Controllers\Api\V1\InvoiceController::class, 'show']);
        
        Route::post('/billing-cycles/generate', [App\Http\Controllers\Api\V1\BillingCycleController::class, 'generate']);
        
        Route::post('/invoices/{invoice}/payments', [App\Http\Controllers\Api\V1\PaymentController::class, 'store']);
        Route::post('/invoices/{invoice}/reminders', [App\Http\Controllers\Api\V1\ReminderController::class, 'store']);
        Route::post('/invoices/{invoice}/utilities', [App\Http\Controllers\Api\V1\InvoiceController::class, 'recordUtilities']);

        // S8: CEO Command Center
        Route::get('/ceo/overview', [App\Http\Controllers\Api\V1\CeoController::class, 'overview']);
        Route::get('/ceo/workboard', [App\Http\Controllers\Api\V1\CeoController::class, 'workboard']);
        
        // S9: Dashboard
        Route::get('/dashboard/kpis', [App\Http\Controllers\Api\V1\DashboardController::class, 'kpis']);
        Route::get('/dashboard/worklist', [App\Http\Controllers\Api\V1\DashboardController::class, 'worklist']);
        Route::get('/dashboard/revenue-trend', [App\Http\Controllers\Api\V1\DashboardController::class, 'revenueTrend']);
        
        // S9: AI Assistant
        Route::post('/ceo/ai/brief', [App\Http\Controllers\Api\V1\AiController::class, 'ceoBrief']);
        Route::post('/ai/chat', [App\Http\Controllers\Api\V1\AiController::class, 'chat']);

        // Batch 1: Room Directory
        Route::get('/properties/{property}/rooms', [RoomController::class, 'index']);
        Route::post('/rooms', [RoomController::class, 'store']);
        Route::patch('/rooms/{room}', [RoomController::class, 'update']);
        Route::delete('/rooms/{room}', [RoomController::class, 'destroy']);
        Route::get('/rooms/{room}', [RoomController::class, 'show']);

        // Batch 2: Occupancy Management
        Route::post('/rooms/{room}/check-in', [OccupancyController::class, 'checkIn']);
        Route::post('/rooms/{room}/check-out', [OccupancyController::class, 'checkOut']);
        Route::post('/contracts/{contract}/move-room', [OccupancyController::class, 'moveRoom']);

        // Batch 3: Tenant Directory
        Route::get('/tenants', [TenantController::class, 'index']);
        Route::get('/tenants/{tenant}', [TenantController::class, 'show']);
        Route::post('/tenants', [TenantController::class, 'store']);
        Route::patch('/tenants/{tenant}', [TenantController::class, 'update']);

        // Batch 4: Contract Ops
        Route::get('/properties/{property}/contracts', [ContractController::class, 'index']);
        Route::post('/contracts/{contract}/renew', [ContractController::class, 'renew']);
        Route::post('/contracts/{contract}/end', [ContractController::class, 'end']);

        // Batch 5: Room Status
        Route::post('/rooms/{room}/set-status', [RoomController::class, 'setStatus']);

        // Batch 6: AI Optimization Endpoints
        Route::get('/properties/{property}/rental-summary', [DashboardController::class, 'rentalSummary']);
        Route::get('/properties/{property}/rental-worklist', [DashboardController::class, 'rentalWorklist']);

        // System Settings
        Route::get('/settings', [App\Http\Controllers\Api\V1\SystemSettingController::class, 'index']);
        Route::post('/settings', [App\Http\Controllers\Api\V1\SystemSettingController::class, 'update']);
        
        // Zalo API
        Route::post('/zalo/profile', function(Request $request, \App\Services\ZaloService $zalo) {
            return $zalo->getProfileByPhone($request->phone);
        });
    });
});
