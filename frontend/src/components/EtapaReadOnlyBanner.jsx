import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

/**
 * Aviso estilizado de modo solo lectura según la etapa activa del sistema.
 *
 * @param mensaje - Texto explicativo del motivo por el cual el módulo está en solo lectura
 */
export default function EtapaReadOnlyBanner({ mensaje }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '12px 16px',
        marginBottom: '16px',
        borderRadius: '8px',
        backgroundColor: '#fef3c7',
        border: '1px solid #fcd34d',
        color: '#92400e',
        fontSize: '0.9rem',
        fontWeight: 500,
      }}
    >
      <LockOutlinedIcon fontSize="small" sx={{ color: '#b45309', flexShrink: 0 }} />
      <span>{mensaje}</span>
    </div>
  );
}
