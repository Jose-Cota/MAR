import { useState, useEffect } from 'react';
import axios from '../../utils/axios';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import EtapasConfigPanel, { ETAPA_ELABORACION, ETAPA_SEGUIMIENTO } from './EtapasConfigPanel';
import useGlobalStore from '../../stores/useGlobalStore';

function Dialog({ open, type = 'confirm', title, message, onConfirm, onCancel, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar' }) {
  if (!open) return null;

  const palette = {
    confirm: { bg: '#1a73e8', icon: <HelpOutlineIcon sx={{ fontSize: 48, color: '#1a73e8' }} />, bar: '#1a73e8' },
    success: { bg: '#34a853', icon: <CheckCircleOutlineIcon sx={{ fontSize: 48, color: '#34a853' }} />, bar: '#34a853' },
    warning: { bg: '#f9ab00', icon: <WarningAmberIcon sx={{ fontSize: 48, color: '#f9ab00' }} />, bar: '#f9ab00' },
    error:   { bg: '#d93025', icon: <ErrorOutlineIcon sx={{ fontSize: 48, color: '#d93025' }} />, bar: '#d93025' },
  };
  const p = palette[type] || palette.confirm;
  const isInfo = type === 'success' || type === 'error';

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center',
      backdropFilter: 'blur(3px)', padding: '20px'
    }}>
      <div style={{
        background: '#fff', borderRadius: '16px', maxWidth: '440px', width: '100%',
        boxShadow: '0 24px 64px rgba(0,0,0,0.22)', overflow: 'hidden',
        animation: 'dialogIn 0.18s ease'
      }}>
        <style>{`@keyframes dialogIn { from { opacity:0; transform:scale(0.92); } to { opacity:1; transform:scale(1); } }`}</style>
        <div style={{ height: '5px', background: p.bar }} />
        <div style={{ padding: '32px 28px 24px', textAlign: 'center' }}>
          <div style={{ marginBottom: '16px' }}>{p.icon}</div>
          <h3 style={{ margin: '0 0 10px', fontSize: '1.2rem', color: '#17324d', fontWeight: 700 }}>{title}</h3>
          <p style={{ margin: '0 0 28px', fontSize: '0.97rem', color: '#5b6773', lineHeight: 1.5 }}>{message}</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            {!isInfo && (
              <button onClick={onCancel} style={{
                padding: '10px 24px', borderRadius: '8px', border: '1.5px solid #d8e0e8',
                background: '#f4f6f8', color: '#5b6773', fontWeight: 600, cursor: 'pointer',
                fontSize: '0.95rem', transition: 'background 0.15s'
              }}>{cancelLabel}</button>
            )}
            <button onClick={onConfirm} style={{
              padding: '10px 28px', borderRadius: '8px', border: 'none',
              background: p.bg, color: '#fff', fontWeight: 700, cursor: 'pointer',
              fontSize: '0.95rem', boxShadow: `0 4px 14px ${p.bg}55`, transition: 'opacity 0.15s'
            }}>{isInfo ? 'Aceptar' : confirmLabel}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ConfiguracionPage() {
  const fetchGlobalSettings = useGlobalStore((state) => state.fetchSettings);
  const [activeTab, setActiveTab] = useState('acceso');
  const [settings, setSettings] = useState({
    sistema_habilitado: '1',
    etapa_activa: ETAPA_ELABORACION,
    print_date_type: 'actual', // actual, fija, ninguna
    print_fixed_date: '',
    mail_host: 'smtp.office365.com',
    mail_port: '587',
    mail_username: 'recursos.financieros@tecdmx.org.mx',
    mail_password: 'F1n@nC13r0S',
    mail_encryption: 'tls',
    mail_from_address: 'recursos.financieros@tecdmx.org.mx',
    mail_from_name: 'Sistema MAR TECDMX'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testingMail, setTestingMail] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState({ open: false, type: 'success', title: '', message: '' });

  const showDialog = (config) => setDialog({ open: true, ...config });
  const closeDialog = () => setDialog(d => ({ ...d, open: false }));

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await axios.get('/settings');
      if (res.data.data) {
        setSettings(prev => ({
          ...prev,
          ...res.data.data,
          sistema_habilitado: res.data.data.sistema_habilitado !== undefined ? String(res.data.data.sistema_habilitado) : '1',
          etapa_activa: res.data.data.etapa_activa === ETAPA_SEGUIMIENTO ? ETAPA_SEGUIMIENTO : ETAPA_ELABORACION,
          mail_host: res.data.data.mail_host || prev.mail_host,
          mail_port: res.data.data.mail_port || prev.mail_port,
          mail_username: res.data.data.mail_username || prev.mail_username,
          mail_password: res.data.data.mail_password || prev.mail_password,
          mail_encryption: res.data.data.mail_encryption || prev.mail_encryption,
          mail_from_address: res.data.data.mail_from_address || prev.mail_from_address,
          mail_from_name: res.data.data.mail_from_name || prev.mail_from_name
        }));
      }
    } catch (e) {
      console.error(e);
      showDialog({ type: 'error', title: 'Error', message: 'Error al cargar la configuración.', onConfirm: closeDialog });
    }
  };

  const isSystemEnabled = settings.sistema_habilitado !== '0' && settings.sistema_habilitado !== false && settings.sistema_habilitado !== 0;

  const persistSystemStatus = async (newVal) => {
    setLoading(true);
    try {
      setSettings(prev => ({ ...prev, sistema_habilitado: newVal }));
      await axios.post('/settings', { sistema_habilitado: newVal });
      await fetchGlobalSettings();
      showDialog({
        type: 'success',
        title: 'Estado Actualizado',
        message: newVal === '1'
          ? 'El sistema ha sido habilitado en la base de datos con éxito para todos los usuarios.'
          : 'El sistema ha sido deshabilitado en la base de datos. El acceso está restringido únicamente a usuarios con rol Administrador.',
        onConfirm: closeDialog
      });
    } catch (e) {
      console.error(e);
      // Revertir estado si falló
      setSettings(prev => ({ ...prev, sistema_habilitado: newVal === '1' ? '0' : '1' }));
      showDialog({
        type: 'error',
        title: 'Error',
        message: 'No fue posible guardar el estado del sistema en la base de datos.',
        onConfirm: closeDialog
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSystemEnabled = () => {
    if (isSystemEnabled) {
      showDialog({
        type: 'warning',
        title: '¿Deshabilitar acceso al sistema?',
        message: 'Al apagar este switch, únicamente los usuarios con rol de Administrador podrán acceder. El resto de usuarios verán un aviso estilizado indicando que el sistema no está disponible. ¿Deseas continuar?',
        confirmLabel: 'Sí, deshabilitar',
        cancelLabel: 'Cancelar',
        onConfirm: () => {
          closeDialog();
          persistSystemStatus('0');
        },
        onCancel: closeDialog
      });
    } else {
      persistSystemStatus('1');
    }
  };

  const persistEtapaActiva = async (nuevaEtapa) => {
    const etapaAnterior = settings.etapa_activa;
    const nombreEtapa = nuevaEtapa === ETAPA_SEGUIMIENTO ? 'Seguimiento' : 'Elaboración';
    setLoading(true);
    try {
      setSettings(prev => ({ ...prev, etapa_activa: nuevaEtapa }));
      await axios.post('/settings', { etapa_activa: nuevaEtapa });
      await fetchGlobalSettings();
      showDialog({
        type: 'success',
        title: 'Etapa actualizada',
        message: `La etapa activa del sistema ahora es ${nombreEtapa}.`,
        onConfirm: closeDialog
      });
    } catch (e) {
      console.error(e);
      setSettings(prev => ({ ...prev, etapa_activa: etapaAnterior }));
      showDialog({
        type: 'error',
        title: 'Error',
        message: 'No fue posible guardar la etapa activa en la base de datos.',
        onConfirm: closeDialog
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSeleccionarEtapa = (nuevaEtapa) => {
    if (!isSystemEnabled || nuevaEtapa === settings.etapa_activa) return;
    const nombreEtapa = nuevaEtapa === ETAPA_SEGUIMIENTO ? 'Seguimiento' : 'Elaboración';
    showDialog({
      type: 'warning',
      title: `¿Activar la etapa de ${nombreEtapa}?`,
      message: `Se cambiará la etapa activa del sistema a ${nombreEtapa} para todos los usuarios. ¿Deseas continuar?`,
      confirmLabel: 'Sí, cambiar etapa',
      cancelLabel: 'Cancelar',
      onConfirm: () => {
        closeDialog();
        persistEtapaActiva(nuevaEtapa);
      },
      onCancel: closeDialog
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleTestMail = async () => {
    if (!testEmail) {
      showDialog({ type: 'warning', title: 'Campo requerido', message: 'Por favor ingresa un correo para realizar la prueba.', onConfirm: closeDialog });
      return;
    }
    setTestingMail(true);
    try {
      const res = await axios.post('/configuracion/mailing/test', { email: testEmail });
      showDialog({ type: 'success', title: 'Éxito', message: res.data.message || 'Correo de prueba enviado correctamente.', onConfirm: closeDialog });
    } catch (err) {
      const msg = err.response?.data?.message || 'Error al enviar correo de prueba.';
      showDialog({ type: 'error', title: 'Error', message: msg, onConfirm: closeDialog });
    } finally {
      setTestingMail(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await axios.post('/settings', settings);
      showDialog({ type: 'success', title: 'Éxito', message: 'Configuración guardada correctamente.', onConfirm: closeDialog });
    } catch (e) {
      console.error(e);
      showDialog({ type: 'error', title: 'Error', message: 'Ocurrió un problema al guardar la configuración.', onConfirm: closeDialog });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Dialog
        open={dialog.open}
        type={dialog.type}
        title={dialog.title}
        message={dialog.message}
        onConfirm={dialog.onConfirm}
        onCancel={dialog.onCancel}
      />
      <div className="page-head">
        <div>
          <h1>Configuración del Sistema</h1>
          <p>Ajustes generales, impresión y correo electrónico.</p>
        </div>
        <div>
          {activeTab !== 'acceso' && (
            <button className="btn primary" onClick={handleSave} disabled={loading}>
              {loading ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          )}
        </div>
      </div>

      <div className="tabs" style={{ display: 'flex', gap: '20px', borderBottom: '1px solid #cbd5e1', marginBottom: '20px' }}>
        <button 
          onClick={() => setActiveTab('acceso')}
          style={{ 
            background: 'none', border: 'none', padding: '10px 15px', cursor: 'pointer',
            fontSize: '1rem', fontWeight: activeTab === 'acceso' ? 'bold' : 'normal',
            borderBottom: activeTab === 'acceso' ? '3px solid #1F4E79' : '3px solid transparent',
            color: activeTab === 'acceso' ? '#1F4E79' : '#64748b',
            display: 'inline-flex', alignItems: 'center', gap: '8px'
          }}
        >
          <AdminPanelSettingsOutlinedIcon sx={{ fontSize: 20 }} />
          Acceso al sistema
        </button>
        <button 
          onClick={() => setActiveTab('impresion')}
          style={{ 
            background: 'none', border: 'none', padding: '10px 15px', cursor: 'pointer',
            fontSize: '1rem', fontWeight: activeTab === 'impresion' ? 'bold' : 'normal',
            borderBottom: activeTab === 'impresion' ? '3px solid #1F4E79' : '3px solid transparent',
            color: activeTab === 'impresion' ? '#1F4E79' : '#64748b'
          }}
        >
          Impresión
        </button>
        <button 
          onClick={() => setActiveTab('mailing')}
          style={{ 
            background: 'none', border: 'none', padding: '10px 15px', cursor: 'pointer',
            fontSize: '1rem', fontWeight: activeTab === 'mailing' ? 'bold' : 'normal',
            borderBottom: activeTab === 'mailing' ? '3px solid #1F4E79' : '3px solid transparent',
            color: activeTab === 'mailing' ? '#1F4E79' : '#64748b'
          }}
        >
          Mailing
        </button>
      </div>

      <div className="card" style={{ padding: '24px' }}>
        {activeTab === 'acceso' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '24px', alignItems: 'stretch' }}>
            <fieldset style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '24px', background: '#ffffff', boxShadow: '0 2px 8px rgba(0,0,0,0.02)', height: '100%', boxSizing: 'border-box', margin: 0 }}>
              <legend style={{ fontWeight: 'bold', color: '#1F4E79', padding: '0 10px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AdminPanelSettingsOutlinedIcon sx={{ fontSize: 22, color: '#1F4E79' }} />
                Acceso al Sistema
              </legend>
              <p style={{ fontSize: '0.92rem', color: '#64748b', marginBottom: '22px', lineHeight: 1.5 }}>
                Define la disponibilidad global de la plataforma para los usuarios del Tribunal Electoral. Puedes restringir el acceso temporalmente para realizar tareas de mantenimiento, actualizaciones o revisiones institucionales.
              </p>

              {/* Card interactiva con el switch */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '20px',
                borderRadius: '12px',
                background: isSystemEnabled ? '#f0fdf4' : '#fff1f2',
                border: `1.5px solid ${isSystemEnabled ? '#bbf7d0' : '#fecdd3'}`,
                transition: 'all 0.25s ease',
                marginBottom: '20px',
                gap: '16px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: isSystemEnabled ? '#dcfce7' : '#fee2e2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isSystemEnabled ? '#15803d' : '#b91c1c',
                    flexShrink: 0
                  }}>
                    {isSystemEnabled ? (
                      <CheckCircleOutlineIcon sx={{ fontSize: 30 }} />
                    ) : (
                      <LockOutlinedIcon sx={{ fontSize: 30 }} />
                    )}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '1.12rem', fontWeight: 700, color: '#17324d' }}>
                        Sistema Habilitado
                      </span>
                      <span style={{
                        padding: '3px 10px',
                        borderRadius: '20px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        letterSpacing: 0.3,
                        textTransform: 'uppercase',
                        background: isSystemEnabled ? '#16a34a' : '#e11d48',
                        color: '#ffffff'
                      }}>
                        {isSystemEnabled ? 'Activo' : 'Apagado'}
                      </span>
                      {loading && (
                        <span style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>
                          Guardando en BD...
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '0.88rem', color: isSystemEnabled ? '#166534' : '#9f1239', fontWeight: 500, lineHeight: 1.4, display: 'block' }}>
                      {isSystemEnabled
                        ? 'El sistema puede ser utilizado por todos los usuarios autorizados.'
                        : 'Solo el usuario con rol Administrador puede entrar.'}
                    </span>
                  </div>
                </div>

                {/* Control Switch */}
                <label style={{ position: 'relative', display: 'inline-block', width: '62px', height: '34px', cursor: 'pointer', flexShrink: 0 }}>
                  <input
                    type="checkbox"
                    checked={isSystemEnabled}
                    onChange={handleToggleSystemEnabled}
                    style={{ opacity: 0, width: 0, height: 0 }}
                  />
                  <span style={{
                    position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: isSystemEnabled ? '#10b981' : '#cbd5e1',
                    borderRadius: '34px',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: isSystemEnabled ? '0 0 14px rgba(16, 185, 129, 0.45)' : 'none'
                  }}>
                    <span style={{
                      position: 'absolute', content: '""', height: '26px', width: '26px',
                      left: isSystemEnabled ? '32px' : '4px', bottom: '4px',
                      backgroundColor: 'white', borderRadius: '50%',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.25)'
                    }} />
                  </span>
                </label>
              </div>

              {/* Panel de estado y descripción detallada */}
              <div style={{
                padding: '16px 18px',
                borderRadius: '8px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                fontSize: '0.88rem',
                color: '#475569',
                lineHeight: 1.5,
                marginBottom: '20px'
              }}>
                {isSystemEnabled ? (
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>🟢</span>
                    <div>
                      <strong style={{ color: '#1e293b' }}>Modo Normal (Acceso Abierto):</strong>
                      <p style={{ margin: '4px 0 0', color: '#64748b' }}>
                        Todos los usuarios autorizados (Capturistas, Validadores y Administradores) pueden ingresar con sus credenciales y trabajar en sus respectivos módulos con total normalidad.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>🔒</span>
                    <div>
                      <strong style={{ color: '#991b1b' }}>Modo Restringido (Mantenimiento):</strong>
                      <p style={{ margin: '4px 0 0', color: '#7f1d1d' }}>
                        Únicamente los usuarios con rol de <strong>Administrador</strong> tienen permitido el acceso al sistema. Los demás usuarios que intenten ingresar verán un aviso estilizado indicando que el sistema no se encuentra disponible.
                      </p>
                    </div>
                  </div>
                )}
              </div>


            </fieldset>

            <EtapasConfigPanel
              etapaActiva={settings.etapa_activa}
              guardando={loading}
              deshabilitado={!isSystemEnabled}
              onSeleccionar={handleSeleccionarEtapa}
            />
          </div>
        )}
        {activeTab === 'impresion' && (
          <div style={{ maxWidth: '600px' }}>
            <fieldset style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px' }}>
              <legend style={{ fontWeight: 'bold', color: '#1F4E79', padding: '0 10px' }}>Fechas de Impresión</legend>
              <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '15px' }}>
                Esta configuración definirá la fecha que se muestre cuando se imprima el mapa y la MAR.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="print_date_type" 
                    value="actual" 
                    checked={settings.print_date_type === 'actual'} 
                    onChange={handleChange} 
                  />
                  <span>Fecha actual (Día de la impresión)</span>
                </label>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                    <input 
                      type="radio" 
                      name="print_date_type" 
                      value="fija" 
                      checked={settings.print_date_type === 'fija'} 
                      onChange={handleChange} 
                    />
                    <span>Fecha Fija:</span>
                  </label>
                  {settings.print_date_type === 'fija' && (
                    <input 
                      type="date" 
                      className="input" 
                      name="print_fixed_date" 
                      value={settings.print_fixed_date || ''} 
                      onChange={handleChange} 
                    />
                  )}
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="print_date_type" 
                    value="ninguna" 
                    checked={settings.print_date_type === 'ninguna'} 
                    onChange={handleChange} 
                  />
                  <span>Sin fecha</span>
                </label>
              </div>
            </fieldset>
          </div>
        )}

        {activeTab === 'mailing' && (
          <div style={{ maxWidth: '600px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <p style={{ fontSize: '0.9rem', color: '#64748b' }}>
              Configura los datos del servidor SMTP para el envío de correos electrónicos del sistema.
            </p>
            
            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontWeight: 'bold' }}>
              Servidor SMTP (Host):
              <input type="text" className="input" name="mail_host" value={settings.mail_host || ''} onChange={handleChange} placeholder="ej. smtp.office365.com" />
            </label>
            
            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontWeight: 'bold' }}>
              Puerto:
              <input type="text" className="input" name="mail_port" value={settings.mail_port || ''} onChange={handleChange} placeholder="ej. 587" />
            </label>
            
            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontWeight: 'bold' }}>
              Usuario:
              <input type="text" className="input" name="mail_username" value={settings.mail_username || ''} onChange={handleChange} placeholder="ej. recursos.financieros@tecdmx.org.mx" />
            </label>
            
            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontWeight: 'bold' }}>
              Contraseña:
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  className="input" 
                  name="mail_password" 
                  value={settings.mail_password || ''} 
                  onChange={handleChange} 
                  style={{ flex: 1 }} 
                />
                <button 
                  type="button" 
                  className="btn" 
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ padding: '8px 14px', fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </label>
            
            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontWeight: 'bold' }}>
              Cifrado (Encryption):
              <select className="input" name="mail_encryption" value={settings.mail_encryption || 'tls'} onChange={handleChange}>
                <option value="">Ninguno</option>
                <option value="tls">TLS</option>
                <option value="ssl">SSL</option>
              </select>
            </label>
            
            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontWeight: 'bold' }}>
              Dirección de remitente (From Address):
              <input type="email" className="input" name="mail_from_address" value={settings.mail_from_address || ''} onChange={handleChange} placeholder="ej. recursos.financieros@tecdmx.org.mx" />
            </label>
            
            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontWeight: 'bold' }}>
              Nombre de remitente (From Name):
              <input type="text" className="input" name="mail_from_name" value={settings.mail_from_name || ''} onChange={handleChange} placeholder="ej. Sistema MAR TECDMX" />
            </label>

            <div style={{ marginTop: '15px', padding: '16px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '0.95rem', color: '#1e293b' }}>Probar Conexión SMTP</h4>
              <p style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: '#64748b' }}>
                Envía un correo de prueba para verificar que la configuración sea funcional.
              </p>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input
                  type="email"
                  className="input"
                  placeholder="ej. destinatario@tecdmx.org.mx"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  className="btn"
                  onClick={handleTestMail}
                  disabled={testingMail}
                  style={{ whiteSpace: 'nowrap', cursor: 'pointer' }}
                >
                  {testingMail ? 'Enviando...' : 'Enviar Prueba'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
