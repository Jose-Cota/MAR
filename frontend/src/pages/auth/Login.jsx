import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { styled } from '@mui/material/styles';
import {
  Alert,
  Box,
  Button,
  Card,
  Container,
  Dialog,
  DialogContent,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LockPersonOutlinedIcon from '@mui/icons-material/LockPersonOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import Logo from '../../components/Logo';
import Iconify from '../../components/Iconify';
import useAuth from '../../hooks/useAuth';
import axios from '../../utils/axios';

// ----------------------------------------------------------------------

const RootStyle = styled('div')(({ theme }) => ({
  display: 'flex',
  minHeight: '100vh',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: theme.palette.background.neutral,
}));

const CardStyle = styled(Card)(({ theme }) => ({
  width: '100%',
  maxWidth: 504,               // +20% respecto a 420
  padding: theme.spacing(3, 4), // reducido de (5,4) a (3,4)
}));

// ----------------------------------------------------------------------

export default function Login() {
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isSystemDisabled, setIsSystemDisabled] = useState(false);
  const [openDisabledModal, setOpenDisabledModal] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Verificar si la URL contiene parámetro de sistema deshabilitado
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    if (searchParams.get('motivo') === 'sistema_deshabilitado') {
      setOpenDisabledModal(true);
      // Limpiar query params de la URL sin recargar
      navigate('/login', { replace: true });
    }
  }, [location.search, navigate]);

  // Consultar configuración pública para alertar preventivamente
  useEffect(() => {
    axios
      .get('/settings')
      .then((res) => {
        const val = res.data?.data?.sistema_habilitado;
        if (val === '0' || val === false || val === 0) {
          setIsSystemDisabled(true);
        } else {
          setIsSystemDisabled(false);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      if (err.response?.data?.codigo === 'SISTEMA_NO_DISPONIBLE' || (err.response?.status === 403 && isSystemDisabled)) {
        setOpenDisabledModal(true);
        setError('El sistema no está disponible en este momento. Acceso reservado a Administradores.');
      } else {
        setError(
          err.response?.data?.errors?.email?.[0] ||
            err.response?.data?.message ||
            'No fue posible iniciar sesión. Intenta de nuevo.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <RootStyle>
      <Container maxWidth="sm">
        <CardStyle>
          <Box sx={{ textAlign: 'center', mb: 2 }}>
            <Logo disabledLink sx={{ width: 90, mx: 'auto', mb: 1.5 }} />
            <Typography sx={{ color: 'text.secondary', mb: 1, fontSize: '1.15rem', fontWeight: 600 }}>
              Matriz de Administración de Riesgos 2027
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Tribunal Electoral de la Ciudad de México
            </Typography>
          </Box>

          {isSystemDisabled && (
            <Box
              sx={{
                mb: 2,
                p: 1.8,
                borderRadius: '12px',
                backgroundColor: '#fffbeb',
                border: '1.5px solid #fde68a',
                boxShadow: '0 4px 12px rgba(245, 158, 11, 0.1)',
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: '10px',
                  backgroundColor: '#fef3c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <WarningAmberRoundedIcon sx={{ color: '#d97706', fontSize: 24 }} />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 700, fontSize: '0.88rem', color: '#92400e', lineHeight: 1.2 }}>
                  Sistema en Modo Restringido
                </Typography>
                <Typography sx={{ fontSize: '0.8rem', color: '#b45309', mt: 0.3, lineHeight: 1.3 }}>
                  El acceso general está deshabilitado. Solo usuarios con rol <strong>Administrador</strong> pueden ingresar.
                </Typography>
              </Box>
            </Box>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={1.5}>
              {error && <Alert severity="error">{error}</Alert>}

              <TextField
                name="email"
                label="Usuario o correo electrónico"
                type="text"
                fullWidth
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <TextField
                name="password"
                label="Contraseña"
                type={showPassword ? 'text' : 'password'}
                fullWidth
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setShowPassword((prev) => !prev)} edge="end">
                          <Iconify icon={showPassword ? 'eva:eye-fill' : 'eva:eye-off-fill'} />
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <Button fullWidth size="large" type="submit" variant="contained" disabled={isSubmitting}>
                {isSubmitting ? 'Ingresando…' : 'Iniciar sesión'}
              </Button>

              <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', color: 'text.secondary' }}>
                Versión 1.2 · 27 oct 2026 · 13:14 hrs
              </Typography>
            </Stack>
          </Box>
        </CardStyle>
      </Container>

      {/* Modal estilizado avisando que el sistema no está disponible */}
      <Dialog
        open={openDisabledModal}
        onClose={() => setOpenDisabledModal(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '20px',
            overflow: 'hidden',
            boxShadow: '0 24px 64px rgba(15, 23, 42, 0.28)',
            p: 0,
          },
        }}
      >
        <Box sx={{ height: '6px', background: 'linear-gradient(90deg, #f59e0b, #ef4444)' }} />
        <DialogContent sx={{ p: 4, textAlign: 'center' }}>
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              backgroundColor: '#fee2e2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2,
              boxShadow: '0 8px 24px rgba(239, 68, 68, 0.2)',
            }}
          >
            <LockPersonOutlinedIcon sx={{ fontSize: 40, color: '#dc2626' }} />
          </Box>

          <Box sx={{ mb: 1.5 }}>
            <Typography
              component="span"
              sx={{
                px: 1.5,
                py: 0.5,
                borderRadius: '20px',
                backgroundColor: '#fef3c7',
                color: '#b45309',
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                display: 'inline-block',
              }}
            >
              Acceso Restringido
            </Typography>
          </Box>

          <Typography sx={{ fontSize: '1.35rem', fontWeight: 800, color: '#17324d', mb: 1 }}>
            Sistema No Disponible
          </Typography>

          <Typography sx={{ fontSize: '0.94rem', color: '#475569', lineHeight: 1.5, mb: 2 }}>
            El acceso al sistema se encuentra temporalmente deshabilitado por ajustes administrativos o mantenimiento. En este momento, únicamente los usuarios con rol de <strong>Administrador</strong> tienen autorización para ingresar.
          </Typography>

          <Box
            sx={{
              p: 1.8,
              borderRadius: '10px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              textAlign: 'left',
              mb: 3,
            }}
          >
            <Typography sx={{ fontSize: '0.82rem', color: '#64748b', lineHeight: 1.4 }}>
              📌 Si necesitas acceso prioritario o requieres orientación, comunícate con la Subdirección de Recursos Financieros o con el Administrador del Sistema.
            </Typography>
          </Box>

          <Button
            onClick={() => setOpenDisabledModal(false)}
            variant="contained"
            fullWidth
            sx={{
              py: 1.3,
              borderRadius: '10px',
              backgroundColor: '#1F4E79',
              fontWeight: 700,
              fontSize: '0.95rem',
              boxShadow: '0 4px 14px rgba(31, 78, 121, 0.35)',
              '&:hover': {
                backgroundColor: '#163857',
              },
            }}
          >
            Entendido
          </Button>
        </DialogContent>
      </Dialog>
    </RootStyle>
  );
}
