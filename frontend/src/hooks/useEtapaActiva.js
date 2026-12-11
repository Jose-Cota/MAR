import useGlobalStore from '../stores/useGlobalStore';

export const ETAPA_ELABORACION = 'elaboracion';
export const ETAPA_SEGUIMIENTO = 'seguimiento';

/**
 * Devuelve la etapa activa del sistema y banderas de solo lectura
 * para los módulos de elaboración y seguimiento.
 */
export default function useEtapaActiva() {
  const settings = useGlobalStore((state) => state.settings) || {};
  const sistemaHabilitado =
    settings.sistema_habilitado !== '0' &&
    settings.sistema_habilitado !== false &&
    settings.sistema_habilitado !== 0;
  const etapaActiva =
    settings.etapa_activa === ETAPA_SEGUIMIENTO
      ? ETAPA_SEGUIMIENTO
      : ETAPA_ELABORACION;

  return {
    sistemaHabilitado,
    etapaActiva,
    esElaboracion: etapaActiva === ETAPA_ELABORACION,
    esSeguimiento: etapaActiva === ETAPA_SEGUIMIENTO,
    elaboracionSoloLectura: !sistemaHabilitado || etapaActiva !== ETAPA_ELABORACION,
    seguimientoSoloLectura: !sistemaHabilitado || etapaActiva !== ETAPA_SEGUIMIENTO,
  };
}
