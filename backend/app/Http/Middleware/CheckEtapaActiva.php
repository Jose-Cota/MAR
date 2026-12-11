<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Restringe operaciones de escritura según la etapa activa del sistema
 * ('elaboracion' o 'seguimiento'). Las lecturas (GET/HEAD) siempre se permiten.
 */
class CheckEtapaActiva
{
    public function handle(Request $request, Closure $next, string $etapaRequerida): Response
    {
        if ($request->isMethodSafe()) {
            return $next($request);
        }

        $etapaActiva = Setting::where('key', 'etapa_activa')->value('value') ?: 'elaboracion';

        if ($etapaActiva !== $etapaRequerida) {
            $nombreRequerida = $etapaRequerida === 'seguimiento' ? 'Seguimiento' : 'Elaboración';
            $nombreActiva = $etapaActiva === 'seguimiento' ? 'Seguimiento' : 'Elaboración';

            return response()->json([
                'success' => false,
                'codigo' => 'ETAPA_SOLO_LECTURA',
                'message' => "Acción no permitida: el módulo está en modo solo lectura porque la etapa activa es {$nombreActiva} (se requiere {$nombreRequerida}).",
            ], 403);
        }

        return $next($request);
    }
}
