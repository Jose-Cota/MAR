import SwapHorizIcon from '@mui/icons-material/SwapHoriz';

export const ETAPA_ELABORACION = 'elaboracion';
export const ETAPA_SEGUIMIENTO = 'seguimiento';

const ETAPAS = [
  {
    clave: ETAPA_ELABORACION,
    titulo: 'Elaboración',
    descripcion: 'Captura y edición de riesgos, factores, controles e indicadores.',
    color: '#1F4E79',
    fondo: '#eff6ff',
  },
  {
    clave: ETAPA_SEGUIMIENTO,
    titulo: 'Seguimiento',
    descripcion: 'Captura trimestral del avance y evaluación de los riesgos.',
    color: '#15803d',
    fondo: '#f0fdf4',
  },
];

/**
 * Panel de la pestaña "Etapas" de la configuración del sistema.
 * Muestra un switch de dos lados (Elaboración / Seguimiento) para
 * definir la etapa que se encuentra activa.
 *
 * @param etapaActiva - Clave de la etapa activa ('elaboracion' | 'seguimiento')
 * @param guardando - Indica si se está persistiendo el cambio
 * @param deshabilitado - Indica si la sección está desactivada (p. ej. sistema deshabilitado)
 * @param onSeleccionar - Callback con la clave de la etapa elegida
 */
export default function EtapasConfigPanel({ etapaActiva, guardando, deshabilitado = false, onSeleccionar }) {
  const esSeguimiento = etapaActiva === ETAPA_SEGUIMIENTO;
  const etapaVigente = ETAPAS.find((etapa) => etapa.clave === etapaActiva) || ETAPAS[0];
  const bloqueado = guardando || deshabilitado;
  const cursorControl = deshabilitado ? 'not-allowed' : guardando ? 'wait' : 'pointer';

  const alternarEtapa = () => {
    if (bloqueado) return;
    onSeleccionar(esSeguimiento ? ETAPA_ELABORACION : ETAPA_SEGUIMIENTO);
  };

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <fieldset
        disabled={deshabilitado}
        aria-disabled={deshabilitado}
        style={{
          border: '1px solid #e2e8f0', borderRadius: '12px', padding: '24px',
          background: deshabilitado ? '#f8fafc' : '#ffffff',
          boxShadow: '0 2px 8px rgba(0,0,0,0.02)', height: '100%', boxSizing: 'border-box', margin: 0,
          opacity: deshabilitado ? 0.65 : 1, transition: 'all 0.25s ease',
        }}
      >
        <legend style={{ fontWeight: 'bold', color: '#1F4E79', padding: '0 10px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <SwapHorizIcon sx={{ fontSize: 22, color: '#1F4E79' }} />
          Etapa activa del sistema
        </legend>
        <p style={{ fontSize: '0.92rem', color: '#64748b', marginBottom: '22px', lineHeight: 1.5 }}>
          El sistema consta de dos etapas. Usa el switch para elegir cuál está activa.
        </p>

        <div
          role="group"
          aria-label="Selector de etapa activa"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '18px',
            padding: '24px 16px', borderRadius: '12px', marginBottom: '20px',
            background: etapaVigente.fondo, border: `1.5px solid ${etapaVigente.color}33`,
            transition: 'all 0.25s ease', flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={() => !bloqueado && onSeleccionar(ETAPA_ELABORACION)}
            aria-pressed={!esSeguimiento}
            disabled={bloqueado}
            style={{
              background: 'none', border: 'none', cursor: cursorControl,
              fontSize: '1.15rem', fontWeight: !esSeguimiento ? 800 : 500, padding: '8px 12px',
              color: !esSeguimiento ? '#1F4E79' : '#64748b', minHeight: '48px',
            }}
          >
            Elaboración
          </button>

          <label style={{ position: 'relative', display: 'inline-block', width: '74px', height: '40px', cursor: cursorControl, flexShrink: 0 }}>
            <input
              type="checkbox"
              role="switch"
              checked={esSeguimiento}
              onChange={alternarEtapa}
              disabled={bloqueado}
              aria-label="Alternar entre etapa de Elaboración y etapa de Seguimiento"
              style={{ opacity: 0, width: 0, height: 0 }}
            />
            <span style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: '40px',
              backgroundColor: deshabilitado ? '#94a3b8' : esSeguimiento ? '#16a34a' : '#1F4E79',
              transition: 'all 0.3s ease', outline: 'none',
            }}>
              <span style={{
                position: 'absolute', height: '32px', width: '32px', bottom: '4px',
                left: esSeguimiento ? '38px' : '4px', backgroundColor: '#ffffff', borderRadius: '50%',
                transition: 'all 0.3s ease', boxShadow: '0 2px 5px rgba(0,0,0,0.25)',
              }} />
            </span>
          </label>

          <button
            type="button"
            onClick={() => !bloqueado && onSeleccionar(ETAPA_SEGUIMIENTO)}
            aria-pressed={esSeguimiento}
            disabled={bloqueado}
            style={{
              background: 'none', border: 'none', cursor: cursorControl,
              fontSize: '1.15rem', fontWeight: esSeguimiento ? 800 : 500, padding: '8px 12px',
              color: esSeguimiento ? '#15803d' : '#64748b', minHeight: '48px',
            }}
          >
            Seguimiento
          </button>
        </div>

        <div style={{ padding: '16px 18px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>
          <strong style={{ color: etapaVigente.color }}>Etapa activa: {etapaVigente.titulo}</strong>
          <p style={{ margin: '4px 0 0' }}>{etapaVigente.descripcion}</p>
          {deshabilitado && (
            <p style={{ margin: '8px 0 0', color: '#991b1b', fontWeight: 500 }}>
              Sistema deshabilitado: la etapa se conserva, pero no se puede modificar hasta habilitar el acceso.
            </p>
          )}
          {guardando && (
            <p style={{ margin: '8px 0 0', fontStyle: 'italic', color: '#64748b' }}>Guardando en BD...</p>
          )}
        </div>
      </fieldset>
    </div>
  );
}
