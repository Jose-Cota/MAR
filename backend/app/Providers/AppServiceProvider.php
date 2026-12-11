<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (filter_var(env('DB_LOG_QUERIES', false), FILTER_VALIDATE_BOOLEAN)) {
            \Illuminate\Support\Facades\DB::listen(function ($query) {
                \Log::info('SQL: ' . $query->sql, ['bindings' => $query->bindings]);
            });
        }
    }
}
