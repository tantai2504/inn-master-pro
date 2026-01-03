<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ZaloService
{
    protected $apiKey;
    protected $baseUrl = 'https://auto.sanwp.com/public-api/zalo';

    public function __construct()
    {
        $this->apiKey = Setting::get('zalo_api_key');
    }

    /**
     * Get Zalo profile by phone number
     */
    public function getProfileByPhone($phone)
    {
        if (!$this->apiKey) {
            return ['error' => 'Zalo API Key not configured'];
        }

        try {
            $response = Http::post("{$this->baseUrl}/ZaloApiGetProfileByPhone", [
                'api_key' => $this->apiKey,
                'phone' => $this->formatPhone($phone)
            ]);

            return $response->json();
        } catch (\Exception $e) {
            Log::error("Zalo getProfileByPhone Error: " . $e->getMessage());
            return ['error' => $e->getMessage()];
        }
    }

    /**
     * Send Zalo message to phone
     */
    public function sendMessageToPhone($phone, $message)
    {
        if (!$this->apiKey) {
            return ['error' => 'Zalo API Key not configured'];
        }

        try {
            $response = Http::post("{$this->baseUrl}/ZaloSendMessageToPhone", [
                'api_key' => $this->apiKey,
                'phone' => $this->formatPhone($phone),
                'message' => $message,
                'no_random' => 1
            ]);

            return $response->json();
        } catch (\Exception $e) {
            Log::error("Zalo sendMessageToPhone Error: " . $e->getMessage());
            return ['error' => $e->getMessage()];
        }
    }

    /**
     * Format phone number to satisfy API (e.g. 09... -> 09...)
     */
    protected function formatPhone($phone)
    {
        // Remove all non-numeric characters
        $phone = preg_replace('/\D/', '', $phone);
        
        // If it starts with 84, replace with 0 for this API (usually) 
        // or keep as is if API supports 0...
        if (str_starts_with($phone, '84')) {
            $phone = '0' . substr($phone, 2);
        }
        
        return $phone;
    }
}
