import { useState, useEffect } from 'react';
import axios from '../../utils/axios';
import useGlobalStore from '../../stores/useGlobalStore';
import useEtapaActiva from '../../hooks/useEtapaActiva';
import EtapaReadOnlyBanner from '../../components/EtapaReadOnlyBanner';
import Iconify from '../../components/Iconify';
import logoTecdmx from '../../assets/logo_tecdmx.png';

const cuadrante = (p, i) => {
  p = Number(p); i = Number(i);
  if (p > 5 && i > 5) return 'QI';
  if (p > 5 && i <= 5) return 'QII';
  if (p <= 5 && i <= 5) return 'QIII';
  return 'QIV';
};

export default function RiesgosInstitucionalesPage() {
  const { sistemaHabilitado, elaboracionSoloLectura } = useEtapaActiva();
  const [riesgosBase, setRiesgosBase] = useState([]);
  const [riesgosInstitucionales, setRiesgosInstitucionales] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [originalData, setOriginalData] = useState({ risk: '', objective: '', factores: '', control: '', indicador: '' });
  const [confirmDialog, setConfirmDialog] = useState({ open: false, type: '', action: null, title: '', message: '' });
  const [newIR, setNewIR] = useState({ objective: '', risk: '', factores: '', control: '', indicador: '', probability: 0, impact: 0 });
  const [fuentesModalData, setFuentesModalData] = useState(null);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [calculatingPonderaciones, setCalculatingPonderaciones] = useState(false);
  const [memoriaModalOpen, setMemoriaModalOpen] = useState(false);
  const [memoriaData, setMemoriaData] = useState([]);
  const [selectedRiTab, setSelectedRiTab] = useState('ALL');

  const ejercicio = useGlobalStore((s) => s.ejercicio);

  const handleCalcularPonderaciones = async () => {
    setCalculatingPonderaciones(true);
    try {
      const res = await axios.post(`/riesgos-institucionales/calcular-ponderaciones?ejercicio_id=${ejercicio}`);
      if (res.data?.success) {
        setMemoriaData(res.data.data || []);
        setMemoriaModalOpen(true);
        fetchData();
      }
    } catch (err) {
      console.error(err);
      alert('Error al calcular las ponderaciones institucionales');
    } finally {
      setCalculatingPonderaciones(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [ejercicio]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resBase, resInst, resAreas] = await Promise.all([
        axios.get(`/riesgos?ejercicio_id=${ejercicio}`),
        axios.get(`/riesgos-institucionales?ejercicio_id=${ejercicio}`),
        axios.get('/unidades-responsables')
      ]);
      
      const allRiesgos = resBase.data.data || resBase.data;
      setRiesgosBase(allRiesgos.filter(r => r.status === 'Validado' || r.estatus === 'Validado'));
      setRiesgosInstitucionales(resInst.data.data || resInst.data);
      setAreas(resAreas.data.data || resAreas.data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const areaName = (id) => {
    const a = areas.find(x => String(x.unidad_responsable_gasto_id || x.id_unidad || x.id) === String(id));
    return a ? (a.nombre || a.denominacion) : id;
  };

  const handleOpenDrawer = (r = null) => {
    if (r && r.id) {
      setEditId(r.id);
      setNewIR({
        objective: r.objetivo || '',
        risk: r.riesgo || '',
        factores: r.factores || '',
        control: r.control || '',
        indicador: r.indicador || '',
        probability: r.probabilidad || 0,
        impact: r.impacto || 0
      });
      setOriginalData({
        risk: r.riesgo || '',
        objective: r.objetivo || '',
        factores: r.factores || '',
        control: r.control || '',
        indicador: r.indicador || ''
      });
    } else {
      setEditId(null);
      setNewIR({
        objective: '',
        risk: '',
        factores: '',
        control: '',
        indicador: '',
        probability: 0,
        impact: 0
      });
      setOriginalData({
        risk: '',
        objective: '',
        factores: '',
        control: '',
        indicador: ''
      });
    }
    setDrawerOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newIR.risk || !newIR.risk.trim()) {
      alert('Por favor ingrese la redacción del riesgo institucional.');
      return;
    }

    try {
      const payload = {
        ejercicio_id: ejercicio,
        objetivo: newIR.objective || '',
        riesgo: newIR.risk.trim(),
        control: newIR.control || '',
        indicador: newIR.indicador || '',
        factores: newIR.factores || '',
        probabilidad: newIR.probability || null,
        impacto: newIR.impact || null,
        probabilidad_sugerida: newIR.probability || null,
        impacto_sugerido: newIR.impact || null
      };

      if (editId) {
        await axios.put(`/riesgos-institucionales/${editId}`, payload);
      } else {
        await axios.post('/riesgos-institucionales', payload);
      }

      setDrawerOpen(false);
      setEditId(null);
      fetchData();
    } catch (err) {
      console.error('Error guardando el riesgo institucional:', err);
      const errMsg = err.response?.data?.message || err.message || 'Error guardando el riesgo institucional';
      alert(errMsg);
    }
  };

  const handleDelete = (r) => {
    setConfirmDialog({
      open: true,
      type: 'delete',
      title: 'Eliminar Riesgo Institucional',
      message: '¿Está seguro de eliminar este riesgo? Las relaciones con los Riesgos de UR (RUR) quedarán liberadas automáticamente.',
      action: async () => {
        try {
          await axios.delete(`/riesgos-institucionales/${r.id}`);
          setConfirmDialog(p => ({ ...p, open: false }));
          fetchData();
        } catch (e) {
          alert('Error eliminando el riesgo');
        }
      }
    });
  };

  const handleCancelClick = () => {
    const isChanged =
      newIR.risk !== originalData.risk ||
      newIR.objective !== originalData.objective ||
      newIR.factores !== originalData.factores ||
      newIR.control !== originalData.control ||
      newIR.indicador !== originalData.indicador;

    if (isChanged) {
      setConfirmDialog({
        open: true,
        type: 'cancel',
        title: 'Cambios sin guardar',
        message: '¿Está seguro de que desea salir? Se perderán los cambios que no haya guardado.',
        action: () => {
          setConfirmDialog(p => ({ ...p, open: false }));
          setDrawerOpen(false);
        }
      });
    } else {
      setDrawerOpen(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Riesgos Institucionales</h1>
          <p>Proyecto de MAR Institucional y seguimiento de riesgos consolidados.</p>
        </div>
        <div className="head-actions">
          <button
            type="button"
            className="btn"
            onClick={handleCalcularPonderaciones}
            disabled={elaboracionSoloLectura || calculatingPonderaciones}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              cursor: elaboracionSoloLectura || calculatingPonderaciones ? 'not-allowed' : 'pointer',
              opacity: elaboracionSoloLectura ? 0.55 : 1,
              fontWeight: 600,
              backgroundColor: '#f0fdf4',
              border: '1px solid #16a34a',
              color: '#15803d',
              padding: '9px 16px',
              borderRadius: '7px',
              transition: 'all 0.2s',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
            }}
          >
            <Iconify icon={calculatingPonderaciones ? "line-md:loading-loop" : "solar:calculator-bold-duotone"} sx={{ width: 20, height: 20 }} />
            <span>{calculatingPonderaciones ? 'Calculando ponderaciones...' : 'Calcular ponderacion institucional'}</span>
          </button>

          <button
            type="button"
            className="btn primary"
            disabled={elaboracionSoloLectura}
            onClick={() => handleOpenDrawer()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: elaboracionSoloLectura ? 'not-allowed' : 'pointer',
              opacity: elaboracionSoloLectura ? 0.55 : 1,
              fontWeight: 600
            }}
          >
            <Iconify icon="mdi:plus" sx={{ width: 18, height: 18 }} />
            <span>Agregar riesgo</span>
          </button>
        </div>
      </div>

      {elaboracionSoloLectura && (
        <EtapaReadOnlyBanner
          mensaje={
            !sistemaHabilitado
              ? 'Modo solo lectura: el sistema está deshabilitado.'
              : 'Modo solo lectura: la etapa activa del sistema es Seguimiento. Los módulos de elaboración no permiten cambios.'
          }
        />
      )}
      <div className="notice" style={{ backgroundColor: '#eef4f8', padding: '16px', borderRadius: '8px', marginBottom: '24px', color: '#142b45', borderLeft: '4px solid #0b3a63' }}>
        <strong>Regla de trazabilidad:</strong> los riesgos institucionales vinculan riesgos de UR. El impacto y la probabilidad sugeridos se calculan como el promedio de los riesgos fuente seleccionados.
      </div>

      <section className="panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '1.25rem', margin: 0, color: '#17324d' }}>MAR Institucional</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setPreviewModalOpen(true)}
            title="Vista preliminar para impresión"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '6px',
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              color: '#1e293b',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.875rem',
              transition: 'all 0.2s',
            }}
          >
            <Iconify icon="ph:printer" sx={{ width: 18, height: 18 }} />
            <span>Imprimir</span>
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th style={{ width: '6%', textAlign: 'center', verticalAlign: 'middle' }}>ID</th>
                <th style={{ width: '32%', verticalAlign: 'middle' }}>Riesgo institucional</th>
                <th style={{ width: '24%', verticalAlign: 'middle' }}>Fuentes</th>
                <th style={{ width: '11%', textAlign: 'center', verticalAlign: 'middle' }}>Ponderación de Probabilidad</th>
                <th style={{ width: '11%', textAlign: 'center', verticalAlign: 'middle' }}>Ponderación de Impacto</th>
                <th style={{ width: '8%', textAlign: 'center', verticalAlign: 'middle' }}>Cuadrante</th>
                <th style={{ width: '8%', textAlign: 'center', verticalAlign: 'middle' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="muted" style={{ textAlign: 'center', padding: '20px' }}>Cargando...</td></tr>
              ) : riesgosInstitucionales.length > 0 ? (
                riesgosInstitucionales.map(r => {
                  return (
                    <tr key={r.id}>
                      <td style={{ textAlign: 'center', verticalAlign: 'middle' }}><b>{r.folio}</b></td>
                      <td style={{ textAlign: 'justify', lineHeight: '1.45', verticalAlign: 'middle' }}>{r.riesgo}</td>
                      <td style={{ textAlign: 'justify', verticalAlign: 'middle' }}>
                        <div style={{ fontSize: '0.85rem', color: '#0f172a', lineHeight: '1.4', textAlign: 'justify' }}>
                          {Object.entries(
                            (r.fuentes || []).reduce((acc, f) => {
                              if (!acc[f.area_id]) acc[f.area_id] = [];
                              acc[f.area_id].push(f);
                              return acc;
                            }, {})
                          ).map(([aId, fs], idx, arr) => {
                            const idsStr = fs.map(f => f.local_id ? (String(f.local_id).startsWith('R') ? f.local_id : `R${f.local_id}`) : `R${f.id}`);
                            let formattedIds = idsStr[0] || '';
                            if (idsStr.length > 1) {
                               const last = idsStr.pop();
                               formattedIds = idsStr.join(', ') + ' y ' + last;
                            }
                            return (
                              <span key={aId}>
                                <a 
                                  href="#!" 
                                  onClick={(e) => { e.preventDefault(); setFuentesModalData({ areaName: areaName(aId), fuentes: fs, riFolio: r.folio }); }} 
                                  style={{ textDecoration: 'none', color: 'inherit' }}
                                >
                                  <strong>{areaName(aId)}:</strong> {formattedIds}
                                </a>
                                {idx < arr.length - 1 && <span style={{ margin: '0 6px', color: '#cbd5e1' }}>|</span>}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', verticalAlign: 'middle', fontWeight: 600, color: '#1f4e78' }}>
                        {r.ponderacion_probabilidad != null ? Math.round(Number(r.ponderacion_probabilidad)) : '—'}
                      </td>
                      <td style={{ textAlign: 'center', verticalAlign: 'middle', fontWeight: 600, color: '#1f4e78' }}>
                        {r.ponderacion_impacto != null ? Math.round(Number(r.ponderacion_impacto)) : '—'}
                      </td>
                      <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                        <span className={`badge ${cuadrante(r.probabilidad, r.impacto).toLowerCase()}`}>
                          {cuadrante(r.probabilidad, r.impacto)}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center' }}>
                          <button className="icon-btn" title={elaboracionSoloLectura ? 'Solo lectura' : 'Editar'} disabled={elaboracionSoloLectura} onClick={() => handleOpenDrawer(r)} style={{ background: 'none', border: 'none', cursor: elaboracionSoloLectura ? 'not-allowed' : 'pointer', opacity: elaboracionSoloLectura ? 0.4 : 1, color: '#3b82f6', padding: '4px' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                          </button>
                          
                          {r.estatus === 'Validado' && (
                            <span title="Validado" style={{ color: '#10b981', padding: '4px', display: 'flex' }}>
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"></path></svg>
                            </span>
                          )}

                          <button className="icon-btn" title={elaboracionSoloLectura ? 'Solo lectura' : 'Eliminar'} disabled={elaboracionSoloLectura} onClick={() => handleDelete(r)} style={{ background: 'none', border: 'none', cursor: elaboracionSoloLectura ? 'not-allowed' : 'pointer', opacity: elaboracionSoloLectura ? 0.4 : 1, color: '#ef4444', padding: '4px' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr><td colSpan="7" className="muted" style={{ textAlign: 'center', padding: '20px' }}>Aún no se han creado riesgos institucionales.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Drawer Derecho */}
      {drawerOpen && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.4)',
          zIndex: 99999, display: 'flex', justifyContent: 'flex-end',
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            background: '#ffffff', width: '715px', maxWidth: '100%',
            height: '100%', display: 'flex', flexDirection: 'column',
            boxShadow: '-10px 0 25px rgba(0, 0, 0, 0.15)', overflow: 'hidden',
            animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
          }}>
            <style>{`
              @keyframes slideInRight { 
                from { transform: translateX(100%); } 
                to { transform: translateX(0); } 
              }
              .ur-card { transition: all 0.2s ease; border: 1px solid #e2e8f0; }
              .ur-card:hover { border-color: #cbd5e1; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05); transform: translateY(-1px); }
              .rur-label { transition: background 0.15s; border-radius: 8px; padding: 8px 10px; }
              .rur-label:hover { background-color: #f1f5f9; }
              .custom-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
              .custom-scroll::-webkit-scrollbar-track { background: transparent; }
              .custom-scroll::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
              .custom-scroll::-webkit-scrollbar-thumb:hover { background-color: #94a3b8; }
            `}</style>
            
            {/* Header Compacto */}
            <div style={{ padding: '10px 16px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.5)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a', fontWeight: '800' }}>
                    {editId ? 'Editar Riesgo Institucional' : 'Agregar Riesgo Institucional'}
                  </h2>
                  <p style={{ margin: '0', fontSize: '0.8rem', color: '#64748b' }}>Consolide los riesgos de las Unidades Responsables</p>
                </div>
              </div>
              <button onClick={() => setDrawerOpen(false)} style={{ background: 'transparent', border: 'none', width: '28px', height: '28px', borderRadius: '4px', fontSize: '1.2rem', cursor: 'pointer', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }} onMouseOver={e => { e.currentTarget.style.background = '#e2e8f0'; e.currentTarget.style.color = '#0f172a'; }} onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#64748b'; }}>&times;</button>
            </div>
            
            {/* Body */}
            <div className="custom-scroll" style={{ overflowY: 'auto', padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
                  {/* Campos principales */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600', color: '#475569', fontSize: '0.85rem' }}>
                        Riesgo Institucional <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <textarea
                        value={newIR.risk}
                        onChange={e => setNewIR(p => ({ ...p, risk: e.target.value }))}
                        rows="3"
                        placeholder="Descripción del riesgo institucional..."
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none', resize: 'vertical' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600', color: '#475569', fontSize: '0.85rem' }}>
                        Objetivo
                      </label>
                      <textarea
                        value={newIR.objective}
                        onChange={e => setNewIR(p => ({ ...p, objective: e.target.value }))}
                        rows="2"
                        placeholder="Objetivo institucional asociado..."
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none', resize: 'vertical' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600', color: '#475569', fontSize: '0.85rem' }}>
                        Factores de riesgo
                      </label>
                      <textarea
                        value={newIR.factores || ''}
                        onChange={e => setNewIR(p => ({ ...p, factores: e.target.value }))}
                        rows="2"
                        placeholder="Factores de riesgo internos o externos..."
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none', resize: 'vertical' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600', color: '#475569', fontSize: '0.85rem' }}>
                        Control
                      </label>
                      <textarea
                        value={newIR.control || ''}
                        onChange={e => setNewIR(p => ({ ...p, control: e.target.value }))}
                        rows="2"
                        placeholder="Medidas o controles institucionales..."
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none', resize: 'vertical' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '600', color: '#475569', fontSize: '0.85rem' }}>
                        Indicador
                      </label>
                      <textarea
                        value={newIR.indicador || ''}
                        onChange={e => setNewIR(p => ({ ...p, indicador: e.target.value }))}
                        rows="2"
                        placeholder="Indicador o fórmula de medición..."
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem', outline: 'none', resize: 'vertical' }}
                      />
                    </div>
                  </div>

                  {/* Resumen Valoración (si cuenta con evaluación previa) */}
                  {(newIR.probability > 0 || newIR.impact > 0) && (
                    <div style={{ display: 'flex', gap: '8px', backgroundColor: '#f0fdf4', padding: '8px 12px', borderRadius: '8px', border: '1px solid #bbf7d0', alignItems: 'center' }}>
                      <div style={{ flex: 1, borderRight: '1px dashed #86efac', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ color: '#166534', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase' }}>Probabilidad</span>
                        <span style={{ fontSize: '1.1rem', fontWeight: '800', color: '#14532d' }}>{newIR.probability}</span>
                      </div>
                      <div style={{ flex: 1, borderRight: '1px dashed #86efac', paddingLeft: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ color: '#166534', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase' }}>Impacto</span>
                        <span style={{ fontSize: '1.1rem', fontWeight: '800', color: '#14532d' }}>{newIR.impact}</span>
                      </div>
                      <div style={{ flex: 1.2, paddingLeft: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ color: '#166534', fontSize: '0.75rem', fontWeight: '700', textTransform: 'uppercase' }}>Cuadrante</span>
                        <span style={{
                          padding: '2px 8px', borderRadius: '12px', fontWeight: '800', fontSize: '0.85rem',
                          backgroundColor: cuadrante(newIR.probability, newIR.impact) === 'QI' ? '#fee2e2' : cuadrante(newIR.probability, newIR.impact) === 'QII' ? '#fef08a' : cuadrante(newIR.probability, newIR.impact) === 'QIII' ? '#dcfce7' : '#e0e7ff',
                          color: cuadrante(newIR.probability, newIR.impact) === 'QI' ? '#b91c1c' : cuadrante(newIR.probability, newIR.impact) === 'QII' ? '#a16207' : cuadrante(newIR.probability, newIR.impact) === 'QIII' ? '#15803d' : '#4338ca'
                        }}>
                          {cuadrante(newIR.probability, newIR.impact)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer del Drawer */}
                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'flex-end', gap: '12px', paddingTop: '20px', borderTop: '1px solid #e2e8f0' }}>
                  <button type="button" onClick={handleCancelClick} style={{ padding: '12px 24px', borderRadius: '10px', background: '#f8fafc', color: '#475569', fontWeight: '600', border: '1px solid #cbd5e1', cursor: 'pointer', transition: 'all 0.2s', fontSize: '0.95rem' }} onMouseOver={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.borderColor = '#94a3b8'; }} onMouseOut={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#cbd5e1'; }}>
                    Cancelar
                  </button>
                  <button type="submit" disabled={!newIR.risk || !newIR.risk.trim()} style={{ padding: '12px 32px', borderRadius: '10px', background: (!newIR.risk || !newIR.risk.trim()) ? '#94a3b8' : '#2563eb', color: '#ffffff', fontWeight: '600', border: 'none', cursor: (!newIR.risk || !newIR.risk.trim()) ? 'not-allowed' : 'pointer', transition: 'all 0.2s', boxShadow: (!newIR.risk || !newIR.risk.trim()) ? 'none' : '0 4px 6px -1px rgba(37, 99, 235, 0.4)', fontSize: '0.95rem' }} onMouseOver={e => { if (newIR.risk && newIR.risk.trim()) e.currentTarget.style.transform = 'translateY(-1px)'; }} onMouseOut={e => { e.currentTarget.style.transform = 'translateY(0)'; }}>
                    Guardar Cambios
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmDialog.open && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10000,
          background: 'rgba(15, 23, 42, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)', padding: '20px'
        }}>
          <div style={{
            background: '#ffffff', borderRadius: '20px', maxWidth: '450px', width: '100%',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden', padding: '32px', textAlign: 'center',
            animation: 'modalSlideUp 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
          }}>
            <div style={{ 
              width: '64px', height: '64px', borderRadius: '50%', margin: '0 auto 20px auto', display: 'flex', alignItems: 'center', justifyContent: 'center',
              backgroundColor: confirmDialog.type === 'delete' ? '#fee2e2' : confirmDialog.type === 'cancel' ? '#fef3c7' : '#d1fae5',
              color: confirmDialog.type === 'delete' ? '#ef4444' : confirmDialog.type === 'cancel' ? '#f59e0b' : '#10b981'
            }}>
              {confirmDialog.type === 'delete' ? (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
              ) : confirmDialog.type === 'cancel' ? (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
              ) : (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
              )}
            </div>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '1.4rem', color: '#0f172a', fontWeight: '800' }}>{confirmDialog.title}</h3>
            <p style={{ margin: '0 0 32px 0', fontSize: '1rem', color: '#64748b', lineHeight: '1.5' }}>{confirmDialog.message}</p>
            
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
              <button onClick={() => setConfirmDialog(p => ({ ...p, open: false }))} style={{ flex: 1, padding: '12px', borderRadius: '12px', background: '#f8fafc', color: '#475569', fontWeight: '600', border: '1px solid #cbd5e1', cursor: 'pointer', transition: 'all 0.2s', fontSize: '1rem' }} onMouseOver={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.borderColor = '#94a3b8'; }} onMouseOut={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#cbd5e1'; }}>
                {confirmDialog.type === 'cancel' ? 'No, continuar editando' : 'Cancelar'}
              </button>
              <button onClick={confirmDialog.action} style={{ flex: 1, padding: '12px', borderRadius: '12px', background: confirmDialog.type === 'delete' ? '#ef4444' : confirmDialog.type === 'cancel' ? '#f59e0b' : '#10b981', color: '#ffffff', fontWeight: '600', border: 'none', cursor: 'pointer', transition: 'all 0.2s', boxShadow: confirmDialog.type === 'delete' ? '0 10px 15px -3px rgba(239, 68, 68, 0.4)' : confirmDialog.type === 'cancel' ? '0 10px 15px -3px rgba(245, 158, 11, 0.4)' : '0 10px 15px -3px rgba(16, 185, 129, 0.4)', fontSize: '1rem' }} onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }} onMouseOut={e => { e.currentTarget.style.transform = 'translateY(0)'; }}>
                {confirmDialog.type === 'delete' ? 'Sí, eliminar' : confirmDialog.type === 'cancel' ? 'Sí, salir' : 'Sí, validar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {fuentesModalData && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100000,
          background: 'rgba(15, 23, 42, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)', padding: '20px'
        }}>
          <div style={{
            background: '#ffffff', borderRadius: '20px', maxWidth: '600px', width: '100%', maxHeight: '80vh',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden', display: 'flex', flexDirection: 'column',
            animation: 'modalSlideUp 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
          }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', background: 'linear-gradient(to right, #f8fafc, #f1f5f9)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a', fontWeight: '700' }}>
                Riesgos de {fuentesModalData.areaName}
              </h3>
              <button onClick={() => setFuentesModalData(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem', color: '#64748b', lineHeight: 1 }}>&times;</button>
            </div>
            
            <div style={{ padding: '24px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '16px', fontSize: '0.9rem', color: '#64748b' }}>
                Riesgos fuente asociados al riesgo institucional <strong>{fuentesModalData.riFolio}</strong>.
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {fuentesModalData.fuentes.map(r => {
                  const idStr = r.local_id ? (String(r.local_id).startsWith('R') ? r.local_id : `R${r.local_id}`) : `R${r.id}`;
                  return (
                    <div key={r.id} style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <strong style={{ fontSize: '1rem', color: '#1e293b' }}>{idStr}</strong>
                        <span style={{ fontSize: '0.8rem', padding: '2px 8px', background: '#e0e7ff', color: '#3730a3', borderRadius: '12px', fontWeight: '600' }}>
                          P:{r.probabilidad} / I:{r.impacto}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.95rem', color: '#334155', lineHeight: '1.5' }}>
                        {r.riesgo}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            
            <div style={{ padding: '16px 24px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', background: '#f8fafc' }}>
              <button onClick={() => setFuentesModalData(null)} style={{ padding: '10px 20px', borderRadius: '8px', background: '#2563eb', color: '#ffffff', fontWeight: '600', border: 'none', cursor: 'pointer', fontSize: '0.95rem' }}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Vista Preliminar (sin columna Acciones) */}
      {previewModalOpen && (
        <div
          className="modal-overlay preview-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            zIndex: 999999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            overflowY: 'auto',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewModalOpen(false);
          }}
        >
          <div
            className="preview-modal-box"
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '1100px',
              width: '100%',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
            }}
          >
            {/* Header del modal */}
            <div
              className="no-print"
              style={{
                padding: '16px 24px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: '#f8fafc',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Iconify icon="ph:eye" sx={{ width: 22, height: 22, color: '#1e293b' }} />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: '#0f172a' }}>
                  Vista preliminar
                </h3>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    background: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                  }}
                  title="Imprimir"
                >
                  <Iconify icon="ph:printer" sx={{ width: 18, height: 18 }} />
                  <span>Imprimir</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewModalOpen(false)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    color: '#64748b',
                    cursor: 'pointer',
                  }}
                  title="Cerrar"
                >
                  <Iconify icon="ph:x" sx={{ width: 20, height: 20 }} />
                </button>
              </div>
            </div>

            {/* Hoja imprimible */}
            <div
              id="vista-preliminar-mar-print"
              style={{
                padding: '30px 1cm',
                overflowY: 'auto',
                flex: 1,
                background: '#ffffff',
              }}
            >
              <style>{`
                @media print {
                  /* 1. Ocultar todos los elementos de la interfaz excepto la vista preliminar */
                  .topbar, .sidebar, .page-head, .notice, section.panel, .drawer, .side-footer, nav, aside, header, .no-print {
                    display: none !important;
                  }

                  /* 2. Resetear body y html para paginación normal sin scroll ni overflow */
                  html, body {
                    margin: 0 !important;
                    padding: 0 !important;
                    background: #ffffff !important;
                    height: auto !important;
                    min-height: auto !important;
                    overflow: visible !important;
                  }

                  /* 3. Modal overlay a flujo estático en impresión */
                  .preview-modal-overlay {
                    position: static !important;
                    display: block !important;
                    background: transparent !important;
                    padding: 0 !important;
                    margin: 0 !important;
                    overflow: visible !important;
                    width: 100% !important;
                    height: auto !important;
                    inset: auto !important;
                    z-index: auto !important;
                    backdrop-filter: none !important;
                  }

                  /* 4. Caja del modal sin sombras, bordes ni límites de altura */
                  .preview-modal-box {
                    position: static !important;
                    display: block !important;
                    box-shadow: none !important;
                    border: none !important;
                    border-radius: 0 !important;
                    max-width: 100% !important;
                    width: 100% !important;
                    height: auto !important;
                    max-height: none !important;
                    overflow: visible !important;
                    padding: 0 !important;
                    margin: 0 !important;
                    background: #ffffff !important;
                  }

                  /* 5. Contenedor de impresión */
                  #vista-preliminar-mar-print {
                    position: static !important;
                    display: block !important;
                    width: 100% !important;
                    height: auto !important;
                    max-height: none !important;
                    overflow: visible !important;
                    padding: 0 !important;
                    margin: 0 !important;
                    background: #ffffff !important;
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                  }

                  /* 6. Tabla continua con encabezados repetidos en cada página */
                  .print-table {
                    width: 100% !important;
                    border-collapse: collapse !important;
                    display: table !important;
                  }

                  .print-table thead {
                    display: table-header-group !important;
                  }

                  .print-table tbody {
                    display: table-row-group !important;
                  }

                  /* 7. Evitar que un renglón se corte: se pasa completo a la siguiente página */
                  .print-table tr {
                    page-break-inside: avoid !important;
                    break-inside: avoid !important;
                    page-break-after: auto !important;
                    break-after: auto !important;
                  }

                  .print-table td, .print-table th {
                    page-break-inside: avoid !important;
                    break-inside: avoid !important;
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                  }

                  .no-print {
                    display: none !important;
                  }

                  @page {
                    size: landscape;
                    margin: 1cm;
                  }

                  .print-table thead tr:last-child th {
                    background-color: #0b3a63 !important;
                    color: #ffffff !important;
                    font-weight: bold !important;
                    text-align: center !important;
                    vertical-align: middle !important;
                  }
                }
              `}</style>

              {/* Tabla continua: encabezado del reporte y de la tabla en thead (se repite en cada página) */}
              <div style={{ overflowX: 'auto' }}>
                <table className="print-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    {/* Fila 1: Encabezado del reporte (se repite en todas las hojas automáticamente) */}
                    <tr>
                      <th
                        colSpan="6"
                        style={{
                          padding: '0 0 14px 0',
                          border: 'none',
                          background: '#ffffff',
                          fontWeight: 'normal',
                        }}
                      >
                        <div
                          className="report-header-print"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            borderBottom: '3px solid #0b3a63',
                            paddingBottom: '12px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
                            <img src={logoTecdmx} alt="TECDMX" style={{ width: '135px', height: 'auto', objectFit: 'contain' }} />
                            <div>
                              <h2 style={{ margin: '0 0 3px 0', fontSize: '1.05rem', color: '#0b3a63', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                Tribunal Electoral de la Ciudad de México
                              </h2>
                              <h3 style={{ margin: '0 0 3px 0', fontSize: '1rem', color: '#1e293b', fontWeight: 700 }}>
                                MAR Institucional — Ejercicio {ejercicio}
                              </h3>
                              <p style={{ margin: 0, fontSize: '0.825rem', color: '#64748b' }}>
                                Trazabilidad de MAR Institucional con Riesgos fuente por UR
                              </p>
                            </div>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#64748b', textAlign: 'right', minWidth: '130px' }}>
                            Fecha de emisión:<br />
                            <strong style={{ color: '#1e293b' }}>{new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}</strong>
                          </div>
                        </div>
                      </th>
                    </tr>

                    {/* Fila 2: Encabezado de la tabla (se repite en todas las hojas automáticamente) */}
                    <tr style={{ background: '#0b3a63', borderBottom: '2px solid #092e55' }}>
                      <th style={{ padding: '10px 12px', textAlign: 'center', verticalAlign: 'middle', width: '8%', color: '#ffffff', fontWeight: 'bold' }}>ID</th>
                      <th style={{ padding: '10px 12px', textAlign: 'center', verticalAlign: 'middle', width: '38%', color: '#ffffff', fontWeight: 'bold' }}>Riesgo institucional</th>
                      <th style={{ padding: '10px 12px', textAlign: 'center', verticalAlign: 'middle', width: '26%', color: '#ffffff', fontWeight: 'bold' }}>Fuentes</th>
                      <th style={{ padding: '10px 12px', textAlign: 'center', verticalAlign: 'middle', width: '10%', color: '#ffffff', fontWeight: 'bold' }}>Pond. Probabilidad</th>
                      <th style={{ padding: '10px 12px', textAlign: 'center', verticalAlign: 'middle', width: '10%', color: '#ffffff', fontWeight: 'bold' }}>Pond. Impacto</th>
                      <th style={{ padding: '10px 12px', textAlign: 'center', verticalAlign: 'middle', width: '8%', color: '#ffffff', fontWeight: 'bold' }}>Cuadrante</th>
                    </tr>
                  </thead>

                  <tbody>
                    {riesgosInstitucionales.length > 0 ? (
                      riesgosInstitucionales.map((r) => (
                        <tr
                          key={r.id}
                          style={{
                            borderBottom: '1px solid #e2e8f0',
                            pageBreakInside: 'avoid',
                            breakInside: 'avoid',
                          }}
                        >
                          <td style={{ padding: '12px', fontWeight: 'bold', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                            {r.folio}
                          </td>
                          <td style={{ padding: '12px', verticalAlign: 'top', textAlign: 'justify', lineHeight: '1.5' }}>
                            {r.riesgo}
                          </td>
                          <td style={{ padding: '12px', verticalAlign: 'top', fontSize: '0.85rem', textAlign: 'justify', lineHeight: '1.5' }}>
                            {Object.entries(
                              (r.fuentes || []).reduce((acc, f) => {
                                if (!acc[f.area_id]) acc[f.area_id] = [];
                                acc[f.area_id].push(f);
                                return acc;
                              }, {})
                            ).map(([aId, fs], idx, arr) => {
                              const idsStr = fs.map((f) =>
                                f.local_id
                                    ? String(f.local_id).startsWith('R')
                                    ? f.local_id
                                    : `R${f.local_id}`
                                  : `R${f.id}`
                              );
                              let formattedIds = idsStr[0] || '';
                              if (idsStr.length > 1) {
                                const last = idsStr.pop();
                                formattedIds = idsStr.join(', ') + ' y ' + last;
                              }
                              return (
                                <span key={aId}>
                                  <strong>{areaName(aId)}:</strong> {formattedIds}
                                  {idx < arr.length - 1 && <span style={{ margin: '0 6px', color: '#cbd5e1' }}>|</span>}
                                </span>
                              );
                            })}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'center', verticalAlign: 'top', fontWeight: 600, color: '#1f4e78' }}>
                            {r.ponderacion_probabilidad != null ? Math.round(Number(r.ponderacion_probabilidad)) : '—'}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'center', verticalAlign: 'top', fontWeight: 600, color: '#1f4e78' }}>
                            {r.ponderacion_impacto != null ? Math.round(Number(r.ponderacion_impacto)) : '—'}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'center', verticalAlign: 'top' }}>
                            <span className={`badge ${cuadrante(r.probabilidad, r.impacto).toLowerCase()}`}>
                              {cuadrante(r.probabilidad, r.impacto)}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                          Aún no se han creado riesgos institucionales.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Memoria de Cálculo */}
      {memoriaModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 100000,
          background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(4px)', padding: '20px'
        }}>
          <div style={{
            background: '#ffffff', borderRadius: '16px', maxWidth: '1240px', width: '96%',
            height: '90vh', maxHeight: '90vh',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden', display: 'flex', flexDirection: 'column'
          }}>
            <style>{`
              .custom-scroll-modal::-webkit-scrollbar { width: 8px; height: 8px; }
              .custom-scroll-modal::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
              .custom-scroll-modal::-webkit-scrollbar-thumb { background: #94a3b8; border-radius: 4px; }
              .custom-scroll-modal::-webkit-scrollbar-thumb:hover { background: #64748b; }
            `}</style>
            {/* Header del Modal */}
            <div style={{
              padding: '18px 24px', borderBottom: '1px solid #e2e8f0', background: 'linear-gradient(to right, #092e55, #1f4e78)',
              color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(255,255,255,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <Iconify icon="solar:calculator-bold-duotone" sx={{ width: 24, height: 24, color: '#ffffff' }} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '700', color: '#ffffff' }}>
                    Memoria de Cálculo de Ponderaciones por Riesgo Institucional
                  </h3>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#dbeafe' }}>
                    Ejercicio {ejercicio} — Desglose de ponderación de probabilidad e impacto por cada Riesgo de Unidad Responsable (RUR)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMemoriaModalOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', cursor: 'pointer',
                  color: '#ffffff', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.5rem', lineHeight: 1, transition: 'background 0.2s'
                }}
                onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
              >
                &times;
              </button>
            </div>

            {/* Selector de Pestañas / Filtro por RI */}
            <div style={{
              padding: '10px 24px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0',
              display: 'flex', gap: '8px', overflowX: 'auto', alignItems: 'center', flexShrink: 0
            }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginRight: '6px' }}>Filtrar RI:</span>
              <button
                type="button"
                onClick={() => setSelectedRiTab('ALL')}
                style={{
                  padding: '5px 12px', borderRadius: '20px', border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700,
                  background: selectedRiTab === 'ALL' ? '#1F4E79' : '#e2e8f0',
                  color: selectedRiTab === 'ALL' ? '#ffffff' : '#475569',
                  transition: 'all 0.2s', whiteSpace: 'nowrap'
                }}
              >
                Ver Todos ({memoriaData.length})
              </button>
              {memoriaData.map(ri => (
                <button
                  key={ri.ri_id}
                  type="button"
                  onClick={() => setSelectedRiTab(ri.folio)}
                  style={{
                    padding: '5px 12px', borderRadius: '20px', border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700,
                    background: selectedRiTab === ri.folio ? '#1F4E79' : '#e2e8f0',
                    color: selectedRiTab === ri.folio ? '#ffffff' : '#475569',
                    transition: 'all 0.2s', whiteSpace: 'nowrap'
                  }}
                >
                  {ri.folio} ({ri.total_fuentes})
                </button>
              ))}
            </div>

            {/* Contenido / Tablas de Memoria de Cálculo con Scroll Vertical Activo */}
            <div className="custom-scroll-modal" style={{
              padding: '24px', overflowY: 'auto', overflowX: 'hidden', flex: 1, minHeight: 0,
              display: 'flex', flexDirection: 'column', gap: '28px'
            }}>
              {memoriaData
                .filter(ri => selectedRiTab === 'ALL' || selectedRiTab === ri.folio)
                .map(ri => (
                  <div key={ri.ri_id} style={{
                    flexShrink: 0,
                    border: '1px solid #cbd5e1', borderRadius: '12px', background: '#ffffff',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)', overflow: 'hidden'
                  }}>
                    {/* Header de la tarjeta del RI */}
                    <div style={{
                      padding: '16px 20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: 1, minWidth: '300px' }}>
                        <span style={{
                          backgroundColor: '#1F4E79', color: '#ffffff', padding: '6px 12px', borderRadius: '8px',
                          fontWeight: 800, fontSize: '0.85rem', letterSpacing: '0.5px', whiteSpace: 'nowrap', flexShrink: 0
                        }}>
                          {ri.folio}
                        </span>
                        <div style={{ flex: 1 }}>
                          <strong style={{ fontSize: '0.98rem', color: '#0f172a', display: 'block', lineHeight: 1.45 }}>{ri.riesgo}</strong>
                          {ri.objetivo && (
                            <span style={{ fontSize: '0.82rem', color: '#64748b', display: 'block', marginTop: '4px' }}>Objetivo: {ri.objetivo}</span>
                          )}
                        </div>
                      </div>

                      {/* KPIs del RI */}
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
                        <div style={{ background: '#f1f5f9', padding: '6px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', textAlign: 'center', minWidth: '85px' }}>
                          <span style={{ fontSize: '0.70rem', color: '#64748b', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Sumatoria</span>
                          <strong style={{ fontSize: '1.05rem', color: '#0f172a' }}>{Number(ri.sumatoria_pra).toFixed(2)}</strong>
                        </div>
                        <div style={{ background: '#f0fdf4', padding: '6px 14px', borderRadius: '8px', border: '1px solid #bbf7d0', textAlign: 'center', minWidth: '95px' }}>
                          <span style={{ fontSize: '0.70rem', color: '#166534', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Pond. Probabilidad</span>
                          <strong style={{ fontSize: '1.05rem', color: '#15803d' }}>{Number(ri.ponderacion_probabilidad).toFixed(4)}</strong>
                        </div>
                        <div style={{ background: '#eff6ff', padding: '6px 14px', borderRadius: '8px', border: '1px solid #bfdbfe', textAlign: 'center', minWidth: '95px' }}>
                          <span style={{ fontSize: '0.70rem', color: '#1e40af', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Pond. Impacto</span>
                          <strong style={{ fontSize: '1.05rem', color: '#1d4ed8' }}>{Number(ri.ponderacion_impacto).toFixed(4)}</strong>
                        </div>
                        <div style={{ background: '#faf5ff', padding: '6px 14px', borderRadius: '8px', border: '1px solid #e9d5ff', textAlign: 'center', minWidth: '70px' }}>
                          <span style={{ fontSize: '0.70rem', color: '#6b21a8', display: 'block', fontWeight: 600, textTransform: 'uppercase' }}>Fuentes</span>
                          <strong style={{ fontSize: '1.05rem', color: '#7e22ce' }}>{ri.total_fuentes}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Tabla de Desglose de Fuentes con Scroll Horizontal si se requiere */}
                    <div className="custom-scroll-modal" style={{ overflowX: 'auto', width: '100%' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', minWidth: '920px' }}>
                        <thead>
                          <tr style={{ background: '#1F4E79', color: '#ffffff' }}>
                            <th style={{ width: '28%', textAlign: 'left', padding: '10px 14px', color: '#ffffff', verticalAlign: 'middle', background: '#1F4E79' }}>Unidad Responsable (UR)</th>
                            <th style={{ width: '7%', textAlign: 'center', padding: '10px 8px', color: '#ffffff', verticalAlign: 'middle', background: '#1F4E79' }}>ID RUR</th>
                            <th style={{ width: '5%', textAlign: 'center', padding: '10px 8px', color: '#ffffff', verticalAlign: 'middle', background: '#1F4E79' }}>P</th>
                            <th style={{ width: '5%', textAlign: 'center', padding: '10px 8px', color: '#ffffff', verticalAlign: 'middle', background: '#1F4E79' }}>I</th>
                            <th style={{ width: '7%', textAlign: 'center', padding: '10px 8px', color: '#ffffff', verticalAlign: 'middle', background: '#1F4E79' }}>Peso UR</th>
                            <th style={{ width: '10%', textAlign: 'center', padding: '10px 8px', color: '#ffffff', verticalAlign: 'middle', background: '#1F4E79' }}>Puntaje RUR</th>
                            <th style={{ width: '14%', textAlign: 'center', padding: '10px 8px', color: '#ffffff', verticalAlign: 'middle', background: '#1F4E79' }}>Proporción (Puntaje / Sumatoria)</th>
                            <th style={{ width: '12%', textAlign: 'center', padding: '10px 8px', color: '#ffffff', verticalAlign: 'middle', background: '#1F4E79' }}>Aporte P. Probabilidad</th>
                            <th style={{ width: '12%', textAlign: 'center', padding: '10px 8px', color: '#ffffff', verticalAlign: 'middle', background: '#1F4E79' }}>Aporte P. Impacto</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ri.fuentes.map((f, idx) => (
                            <tr key={idx} style={{ background: idx % 2 === 0 ? '#ffffff' : '#f8fafc', transition: 'background 0.15s' }}>
                              <td style={{ padding: '8px 14px', verticalAlign: 'middle', color: '#1e293b' }}>
                                {f.area_nombre}
                              </td>
                              <td style={{ textAlign: 'center', verticalAlign: 'middle', fontWeight: 700 }}>
                                {f.local_id || `R${f.rur_id}`}
                              </td>
                              <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>{f.probabilidad}</td>
                              <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>{f.impacto}</td>
                              <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                                <span style={{
                                  display: 'inline-block', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700,
                                  background: f.peso_ur === 2 ? '#e0f2fe' : '#f1f5f9',
                                  color: f.peso_ur === 2 ? '#0369a1' : '#475569'
                                }}>
                                  {f.peso_ur}
                                </span>
                              </td>
                              <td style={{ textAlign: 'center', verticalAlign: 'middle', fontWeight: 700, color: '#1F4E79' }}>
                                {Number(f.puntaje).toFixed(2)}
                              </td>
                              <td style={{ textAlign: 'center', verticalAlign: 'middle', color: '#475569' }}>
                                {Number(f.proporcion).toFixed(4)}
                              </td>
                              <td style={{ textAlign: 'center', verticalAlign: 'middle', fontWeight: 700, color: '#166534' }}>
                                {Number(f.aporte_probabilidad).toFixed(4)}
                              </td>
                              <td style={{ textAlign: 'center', verticalAlign: 'middle', fontWeight: 700, color: '#1e40af' }}>
                                {Number(f.aporte_impacto).toFixed(4)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr style={{ background: '#f1f5f9', borderTop: '2px solid #cbd5e1', fontWeight: 800 }}>
                            <td colSpan="5" style={{ padding: '10px 14px', textAlign: 'right', verticalAlign: 'middle', color: '#0f172a', background: '#f1f5f9' }}>
                              TOTALES:
                            </td>
                            <td style={{ textAlign: 'center', verticalAlign: 'middle', color: '#1F4E79', fontSize: '0.95rem', background: '#f1f5f9' }}>
                              {Number(ri.sumatoria_pra).toFixed(2)}
                            </td>
                            <td style={{ textAlign: 'center', verticalAlign: 'middle', color: '#0f172a', fontSize: '0.95rem', background: '#f1f5f9' }}>
                              1.0000
                            </td>
                            <td style={{ textAlign: 'center', verticalAlign: 'middle', color: '#166534', fontSize: '0.95rem', background: '#f1f5f9' }}>
                              {Number(ri.ponderacion_probabilidad).toFixed(4)}
                            </td>
                            <td style={{ textAlign: 'center', verticalAlign: 'middle', color: '#1e40af', fontSize: '0.95rem', background: '#f1f5f9' }}>
                              {Number(ri.ponderacion_impacto).toFixed(4)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                ))}
            </div>

            {/* Footer del Modal */}
            <div style={{
              padding: '16px 24px', borderTop: '1px solid #e2e8f0', background: '#f8fafc',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0
            }}>
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                Fórmula: Aporte = (Puntaje RUR / Sumatoria) × Valoración (P o I)
              </span>
              <button
                type="button"
                onClick={() => setMemoriaModalOpen(false)}
                style={{
                  padding: '10px 24px', borderRadius: '8px', background: '#1F4E79', color: '#ffffff',
                  fontWeight: 600, border: 'none', cursor: 'pointer', fontSize: '0.9rem', transition: 'background 0.2s'
                }}
                onMouseOver={e => e.currentTarget.style.background = '#163c5f'}
                onMouseOut={e => e.currentTarget.style.background = '#1F4E79'}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
