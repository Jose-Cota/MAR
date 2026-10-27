<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Models\Setting;
use Illuminate\Support\Facades\Schema;

class CheckSystemAvailability
{
    /**
     * Valida si el sistema está habilitado para todos los usuarios o solo para administradores.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Permitir siempre la ruta de logout
        if ($request->is('api/logout')) {
            return $next($request);
        }

        try {
            if (!Schema::hasTable('settings')) {
                return $next($request);
            }

            $sistemaHabilitado = Setting::where('key', 'sistema_habilitado')->value('value');
            $isSystemDisabled = ($sistemaHabilitado === '0' || $sistemaHabilitado === 'false');

            if (!$isSystemDisabled) {
                return $next($request);
            }

            $user = $request->user();
            if (!$user) {
                return $next($request);
            }

            // Verificar si el usuario es Administrador o Super Administrador
            $isAdmin = false;
            if (method_exists($user, 'hasRole') && ($user->hasRole('Administrador') || $user->hasRole('Super Administrador'))) {
                $isAdmin = true;
            }
            if (!$isAdmin && isset($user->roles)) {
                $isAdmin = $user->roles->contains(function ($r) {
                    return in_array($r->name, ['Administrador', 'Super Administrador']);
                });
            }
            if (!$isAdmin && isset($user->nivel) && (int)$user->nivel >= 3) {
                $isAdmin = true;
            }

            if (!$isAdmin) {
                return response()->json([
                    'success' => false,
                    'codigo' => 'SISTEMA_NO_DISPONIBLE',
                    'message' => 'El sistema se encuentra temporalmente deshabilitado. En este momento el acceso está reservado exclusivamente para usuarios con rol de Administrador.',
                ], 403);
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Error en CheckSystemAvailability middleware: ' . $e->getMessage());
        }

        return $next($request);
    }
}
