import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Dashboard.css';
import logo from '../assets/logo.png';
import { etiquetaEstadoEncomienda } from './estadoEncomienda';
import ConfirmacionModal from './ConfirmacionModal';
import EtiquetaQrModal from './EtiquetaQrModal';
import { puede, vistaInicial, vistaPermitida, ROLES, ETIQUETAS_ROL } from './permisos';

const esDocumentoPeruValido = (doc: string): boolean =>
  /^(?!0{5})\d{8}$|^(10|15|17|20)\d{9}$/.test((doc || '').trim());

const esTelefonoPeruValido = (tel: string): boolean =>
  /^9\d{8}$/.test((tel || '').trim());

export default function Dashboard() {
  const navigate = useNavigate();
  const [usuarioId] = useState(() => Number(sessionStorage.getItem('idUsuario')));
  const [rol] = useState(() => (sessionStorage.getItem('rol') || '').toUpperCase());
  const [vistaActual, setVistaActual] = useState(() => vistaInicial((sessionStorage.getItem('rol') || '').toUpperCase()));
  const [pestanaNotificaciones, setPestanaNotificaciones] = useState<'solicitudes' | 'bultos'>('solicitudes');
  const [mensaje, setMensaje] = useState('');
  const shipmentTopScrollRef = useRef<HTMLDivElement | null>(null);
  const shipmentTopScrollContentRef = useRef<HTMLDivElement | null>(null);
  const shipmentBottomScrollRef = useRef<HTMLDivElement | null>(null);
  const shipmentTableRef = useRef<HTMLTableElement | null>(null);

  // Estados Cliente
  const [clienteForm, setClienteForm] = useState({ numDocumento: '', nombres: '', apellidos: '', telefono: '', correo: '' });
  const [listaClientes, setListaClientes] = useState<any[]>([]);
  
  // Estados Encomienda
  const [dniBuscado, setDniBuscado] = useState('');
  const [clienteEncontrado, setClienteEncontrado] = useState<any>(null);
  const [errorBusqueda, setErrorBusqueda] = useState('');
  const [peso, setPeso] = useState('');
  const [destino, setDestino] = useState('');
  const [tarifa, setTarifa] = useState<number | null>(null);
  const [listaEncomiendas, setListaEncomiendas] = useState<any[]>([]);
  const [pagoSeleccionado, setPagoSeleccionado] = useState<any>(null);
  const [pagoProcesando, setPagoProcesando] = useState(false);
  const [llegadaConfirmando, setLlegadaConfirmando] = useState('');
  const [trackingBuscado, setTrackingBuscado] = useState('');
  const [encomiendaConsultada, setEncomiendaConsultada] = useState<any>(null);
  const [resumenRegistrado, setResumenRegistrado] = useState<any>(null);
  const [errorConsulta, setErrorConsulta] = useState('');
  const [destinatarioForm, setDestinatarioForm] = useState({ numDocumento: '', nombres: '', apellidos: '', telefono: '', correo: '' });
  const [direccionDestinatario, setDireccionDestinatario] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [avisoDocumento, setAvisoDocumento] = useState<{ vista: string; texto: string; ok: boolean } | null>(null);
  const [listaManifiestos, setListaManifiestos] = useState<any[]>([]);
  const [solicitudesPendientes, setSolicitudesPendientes] = useState<any[]>([]);
  const [manifiestoForm, setManifiestoForm] = useState({ numBus: '', ruta: '', fechaViaje: '', capacidadKg: '' });
  const [listaPersonal, setListaPersonal] = useState<any[]>([]);
  const [personalForm, setPersonalForm] = useState({ username: '', password: '', rol: 'AGENTE' });
  const [personalEditando, setPersonalEditando] = useState<number | null>(null);
  const [clienteEditando, setClienteEditando] = useState<any>(null);
  const [crearAccesoAlRegistrar, setCrearAccesoAlRegistrar] = useState(true);
  const [docAcceso, setDocAcceso] = useState('');
  const [clienteAcceso, setClienteAcceso] = useState<any>(null);
  const [errorAcceso, setErrorAcceso] = useState('');
  const [credenciales, setCredenciales] = useState<any>(null);
  const [accesoProcesando, setAccesoProcesando] = useState(false);
  const [manifiestoEditando, setManifiestoEditando] = useState<number | null>(null);
  const [confirmarEdicionManifiesto, setConfirmarEdicionManifiesto] = useState(false);
  const [manifiestoAEliminar, setManifiestoAEliminar] = useState<any>(null);
  const [solicitudAResolver, setSolicitudAResolver] = useState<{ solicitud: any; aprobar: boolean } | null>(null);
  const [comentarioResolucion, setComentarioResolucion] = useState('');
  const [confirmacionProcesando, setConfirmacionProcesando] = useState(false);
  const [encomiendaAAsignar, setEncomiendaAAsignar] = useState<any>(null);
  const [manifiestoElegido, setManifiestoElegido] = useState('');
  const [asignando, setAsignando] = useState(false);
  const [manifiestoImprimir, setManifiestoImprimir] = useState<any>(null);
  const [encomiendaImprimir, setEncomiendaImprimir] = useState<any>(null);
  const [qrEncomiendaUrl, setQrEncomiendaUrl] = useState('');
  const [qrEncomiendaTracking, setQrEncomiendaTracking] = useState('');
  const [mostrarModalQr, setMostrarModalQr] = useState(false);
  const [encomiendaEtiquetaQr, setEncomiendaEtiquetaQr] = useState<any>(null);

  // Estados Comprobantes (Boleta / Factura)
  const [tipoComprobantePago, setTipoComprobantePago] = useState<'BOLETA' | 'FACTURA'>('BOLETA');
  const [comprobanteVista, setComprobanteVista] = useState<any>(null);
  const [comprobanteImprimir, setComprobanteImprimir] = useState<any>(null);
  const [comprobanteCargando, setComprobanteCargando] = useState('');

  // Estados Incidencias
  const [listaIncidencias, setListaIncidencias] = useState<any[]>([]);
  const [filtroIncidencias, setFiltroIncidencias] = useState<'TODAS' | 'ABIERTA' | 'RESUELTA'>('TODAS');
  const [incidenciaForm, setIncidenciaForm] = useState({
    codigoTracking: '',
    tipoProblema: 'Retraso en ruta',
    descripcion: '',
  });
  const [incidenciaEnviando, setIncidenciaEnviando] = useState(false);
  const [incidenciaAResolver, setIncidenciaAResolver] = useState<any>(null);
  const [resolucionTexto, setResolucionTexto] = useState('');

  // Estados Estadísticas / Reportes
  const [estadisticas, setEstadisticas] = useState<any>(null);
  const [estadisticasCargando, setEstadisticasCargando] = useState(false);

  // Estados Verificación de Entrega con DNI y Retiro de Manifiesto
  const [entregaAConfirmar, setEntregaAConfirmar] = useState<{ encomienda: any; tipo: 'recojo' | 'entrega' } | null>(null);
  const [dniReceptor, setDniReceptor] = useState('');
  const [nombreReceptor, setNombreReceptor] = useState('');
  const [avisoDniEntrega, setAvisoDniEntrega] = useState<{ ok: boolean; texto: string } | null>(null);
  const [manifiestoDetalle, setManifiestoDetalle] = useState<any>(null);
  const [retirandoTracking, setRetirandoTracking] = useState('');

  useEffect(() => {
    if (!usuarioId || !rol) {
      navigate('/');
      return;
    }
    if (!vistaPermitida(rol, vistaActual)) {
      setVistaActual(vistaInicial(rol));
    }
  }, [rol, usuarioId, vistaActual, navigate]);

  useEffect(() => {
    if (vistaActual === 'personal') cargarPersonal();
    if (vistaActual === 'lista_clientes') cargarClientes();
    if (vistaActual === 'lista_encomiendas') {
      cargarEncomiendas();
    }
    if (vistaActual === 'notificaciones') {
      cargarSolicitudesPendientes();
    }
    if (vistaActual === 'lista_manifiestos') {
      cargarManifiestos();
      cargarEncomiendas();
    }
    if (vistaActual === 'incidencias') {
      cargarIncidencias();
    }
    if (vistaActual === 'estadisticas') {
      cargarEstadisticas();
    }
  }, [vistaActual]);

  useEffect(() => {
    if (vistaActual !== 'lista_encomiendas') return;

    const topScroll = shipmentTopScrollRef.current;
    const topContent = shipmentTopScrollContentRef.current;
    const bottomScroll = shipmentBottomScrollRef.current;
    const table = shipmentTableRef.current;
    if (!topScroll || !topContent || !bottomScroll || !table) return;

    const updateWidth = () => {
      topContent.style.width = `${table.scrollWidth}px`;
    };
    const syncBottom = () => {
      if (bottomScroll.scrollLeft !== topScroll.scrollLeft) {
        bottomScroll.scrollLeft = topScroll.scrollLeft;
      }
    };
    const syncTop = () => {
      if (topScroll.scrollLeft !== bottomScroll.scrollLeft) {
        topScroll.scrollLeft = bottomScroll.scrollLeft;
      }
    };
    const resizeObserver = new ResizeObserver(updateWidth);

    updateWidth();
    resizeObserver.observe(table);
    resizeObserver.observe(bottomScroll);
    topScroll.addEventListener('scroll', syncBottom);
    bottomScroll.addEventListener('scroll', syncTop);

    return () => {
      resizeObserver.disconnect();
      topScroll.removeEventListener('scroll', syncBottom);
      bottomScroll.removeEventListener('scroll', syncTop);
    };
  }, [vistaActual, listaEncomiendas]);

  const cerrarSesion = async () => {
    try {
      await axios.post('/api/usuarios/salir');
    } catch (error) { /* si falla igual se cierra la sesión local */ }
    sessionStorage.removeItem('idUsuario');
    sessionStorage.removeItem('rol');
    navigate('/');
  };

  const mensajeDeError = (error: any, porDefecto: string) =>
    error?.response?.data?.mensaje || porDefecto;

  // ----- Personal (solo ADMIN / SUPERVISOR) -----
  const cargarPersonal = async () => {
    try {
      const res = await axios.get('/api/usuarios');
      setListaPersonal(res.data);
    } catch (error) { console.error('Error al cargar el personal'); }
  };

  const guardarPersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (personalEditando === null) {
        await axios.post('/api/usuarios/registrar', personalForm);
        mostrarMensaje('Empleado registrado exitosamente');
      } else {
        await axios.put(`/api/usuarios/${personalEditando}`, {
          username: personalForm.username,
          rol: personalForm.rol
        });
        mostrarMensaje('Empleado actualizado');
      }
      setPersonalForm({ username: '', password: '', rol: 'AGENTE' });
      setPersonalEditando(null);
      cargarPersonal();
    } catch (error: any) {
      alert(mensajeDeError(error, 'No se pudo guardar al empleado'));
    }
  };

  const editarPersonal = (u: any) => {
    setPersonalEditando(u.idUsuario);
    setPersonalForm({ username: u.username, password: '', rol: u.rol });
  };

  const cambiarEstadoPersonal = async (u: any) => {
    try {
      await axios.put(`/api/usuarios/${u.idUsuario}`, { estado: !u.estado });
      cargarPersonal();
    } catch (error: any) {
      alert(mensajeDeError(error, 'No se pudo cambiar el estado'));
    }
  };

  const eliminarPersonal = async (u: any) => {
    if (!window.confirm(`¿Eliminar al empleado ${u.username}? Esta acción no se puede deshacer.`)) return;
    try {
      await axios.delete(`/api/usuarios/${u.idUsuario}`);
      mostrarMensaje('Empleado eliminado');
      cargarPersonal();
    } catch (error: any) {
      alert(mensajeDeError(error, 'No se pudo eliminar al empleado'));
    }
  };

  // ----- Edición y baja de clientes (solo ADMIN / SUPERVISOR) -----
  const guardarCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteEditando) return;
    if (clienteEditando.telefono && !esTelefonoPeruValido(clienteEditando.telefono)) {
      alert('El teléfono móvil debe tener 9 dígitos y empezar con el número 9 (ej. 987654321).');
      return;
    }
    try {
      await axios.put(`/api/clientes/${clienteEditando.idCliente}`, {
        nombres: clienteEditando.nombres,
        apellidos: clienteEditando.apellidos,
        telefono: clienteEditando.telefono,
        correo: clienteEditando.correo
      });
      mostrarMensaje('Cliente actualizado');
      setClienteEditando(null);
      cargarClientes();
    } catch (error: any) {
      alert(mensajeDeError(error, 'No se pudo actualizar el cliente'));
    }
  };

  // ----- Cuentas del portal de clientes -----
  const actualizarCuentaLocal = (idCliente: number, estado: string) => {
    setListaClientes(actual => actual.map(c => c.idCliente === idCliente ? { ...c, cuentaPortal: estado } : c));
    setClienteAcceso((actual: any) => actual && actual.idCliente === idCliente ? { ...actual, cuentaPortal: estado } : actual);
  };

  const generarAccesoPortal = async (c: any) => {
    const restablece = c.cuentaPortal && c.cuentaPortal !== 'SIN_CUENTA';
    if (restablece && !window.confirm(`¿Restablecer la clave de ${c.nombres}? La clave actual dejará de funcionar.`)) return;
    setAccesoProcesando(true);
    try {
      const res = await axios.post(`/api/clientes/${c.idCliente}/acceso`);
      setCredenciales(res.data);
      actualizarCuentaLocal(c.idCliente, 'CLAVE_TEMPORAL');
    } catch (error: any) {
      alert(mensajeDeError(error, 'No se pudo generar el acceso'));
    } finally {
      setAccesoProcesando(false);
    }
  };

  const cambiarBloqueoCuenta = async (c: any, bloqueado: boolean) => {
    if (bloqueado && !window.confirm(`¿Bloquear la cuenta del portal de ${c.nombres}? No podrá ingresar hasta que se desbloquee.`)) return;
    try {
      const res = await axios.put(`/api/clientes/${c.idCliente}/bloqueo`, { bloqueado });
      actualizarCuentaLocal(c.idCliente, res.data.cuentaPortal);
      mostrarMensaje(bloqueado ? 'Cuenta bloqueada' : 'Cuenta desbloqueada');
    } catch (error: any) {
      alert(mensajeDeError(error, 'No se pudo cambiar el bloqueo'));
    }
  };

  const buscarClienteAcceso = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorAcceso('');
    setClienteAcceso(null);
    try {
      const res = await axios.get(`/api/clientes/buscar/${docAcceso}`);
      setClienteAcceso(res.data);
    } catch (error: any) {
      setErrorAcceso(error.response?.status === 404
        ? 'No hay un cliente registrado con ese documento. Regístralo primero en "Nuevo Cliente".'
        : 'Ingresa un DNI (8 dígitos) o un RUC (11 dígitos).');
    }
  };

  const eliminarCliente = async (c: any) => {
    if (!window.confirm(`¿Eliminar al cliente ${c.nombres} ${c.apellidos || ''}? Esta acción no se puede deshacer.`)) return;
    try {
      await axios.delete(`/api/clientes/${c.idCliente}`);
      mostrarMensaje('Cliente eliminado');
      cargarClientes();
    } catch (error: any) {
      alert(mensajeDeError(error, 'No se pudo eliminar el cliente'));
    }
  };

  const cargarClientes = async () => {
    try {
      const res = await axios.get('/api/clientes');
      setListaClientes(res.data);
    } catch (error) { console.error("Error al cargar clientes"); }
  };

  const cargarEncomiendas = async () => {
    try {
      const res = await axios.get('/api/encomiendas');
      setListaEncomiendas(res.data);
    } catch (error) { console.error("Error al cargar encomiendas"); }
  };

  const abrirModalPago = (encomienda: any) => {
    const doc = encomienda?.remitente?.numDocumento || '';
    setTipoComprobantePago(doc.length === 11 ? 'FACTURA' : 'BOLETA');
    setPagoSeleccionado(encomienda);
  };

  const confirmarPago = async () => {
    if (!pagoSeleccionado || pagoProcesando) return;
    setPagoProcesando(true);
    try {
      const res = await axios.post(
        `/api/encomiendas/${encodeURIComponent(pagoSeleccionado.codigoTracking)}/simular-pago`,
        { tipoComprobante: tipoComprobantePago },
        { withCredentials: true }
      );
      setListaEncomiendas((actual: any[]) => actual.map(encomienda =>
        encomienda.codigoTracking === res.data.codigoTracking
          ? { ...encomienda, estadoLogistico: res.data.estadoLogistico }
          : encomienda
      ));
      const encPagada = pagoSeleccionado;
      setPagoSeleccionado(null);
      mostrarMensaje(`Pago confirmado (${res.data.tipoComprobante || tipoComprobantePago} ${res.data.numeroSerie || ''}) para ${res.data.codigoTracking}`);
      setComprobanteVista({
        numeroSerie: res.data.numeroSerie || (tipoComprobantePago === 'FACTURA' ? 'F001-000001' : 'B001-000001'),
        tipoComprobante: res.data.tipoComprobante || tipoComprobantePago,
        estadoPago: res.data.estadoPago || 'SIMULADO',
        montoSubtotal: res.data.subtotal,
        montoIgv: res.data.igv,
        montoTotal: res.data.total,
        fechaEmision: res.data.fechaEmision || res.data.fechaPago,
        fechaPago: res.data.fechaPago,
        codigoTracking: encPagada.codigoTracking,
        descripcionEncomienda: encPagada.descripcion,
        pesoTotal: encPagada.peso,
        ruta: encPagada.ruta,
        clienteNombre: `${encPagada.remitente?.nombres || ''} ${encPagada.remitente?.apellidos || ''}`.trim(),
        clienteDocumento: encPagada.remitente?.numDocumento || '',
        destinatarioNombre: `${encPagada.destinatario?.nombres || ''} ${encPagada.destinatario?.apellidos || ''}`.trim(),
      });
    } catch (error: any) {
      alert(error.response?.data?.mensaje || "No se pudo registrar el pago simulado.");
    } finally {
      setPagoProcesando(false);
    }
  };

  const verComprobanteEncomienda = async (codigoTracking: string) => {
    if (comprobanteCargando) return;
    setComprobanteCargando(codigoTracking);
    try {
      const res = await axios.get(
        `/api/comprobantes/encomienda/${encodeURIComponent(codigoTracking)}`,
        { withCredentials: true }
      );
      setComprobanteVista(res.data);
    } catch (error: any) {
      alert(error.response?.data?.mensaje || 'No se pudo obtener el comprobante de pago.');
    } finally {
      setComprobanteCargando('');
    }
  };

  const imprimirComprobantePago = (comp: any) => {
    if (!comp) return;
    setManifiestoImprimir(null);
    setEncomiendaImprimir(null);
    setComprobanteImprimir(comp);
    window.addEventListener('afterprint', () => setComprobanteImprimir(null), { once: true });
    setTimeout(() => window.print(), 150);
  };

  // ----- Incidencias operativas -----
  const cargarIncidencias = async () => {
    try {
      const res = await axios.get('/api/incidencias', { withCredentials: true });
      setListaIncidencias(res.data);
    } catch (error) {
      console.error('Error al cargar incidencias');
    }
  };

  const abrirReporteIncidencia = (codigoTracking: string) => {
    setIncidenciaForm({
      codigoTracking,
      tipoProblema: 'Retraso en ruta',
      descripcion: '',
    });
    setVistaActual('incidencias');
  };

  const reportarIncidencia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (incidenciaEnviando) return;
    setIncidenciaEnviando(true);
    try {
      await axios.post('/api/incidencias', {
        codigoTracking: incidenciaForm.codigoTracking.trim().toUpperCase(),
        tipoProblema: incidenciaForm.tipoProblema,
        descripcion: incidenciaForm.descripcion.trim(),
      }, { withCredentials: true });
      mostrarMensaje(`Incidencia registrada para ${incidenciaForm.codigoTracking.toUpperCase()}`);
      setIncidenciaForm({ codigoTracking: '', tipoProblema: 'Retraso en ruta', descripcion: '' });
      await cargarIncidencias();
    } catch (error: any) {
      alert(mensajeDeError(error, 'No se pudo registrar la incidencia'));
    } finally {
      setIncidenciaEnviando(false);
    }
  };

  const confirmarResolverIncidencia = async () => {
    if (!incidenciaAResolver || confirmacionProcesando) return;
    if (!resolucionTexto.trim()) {
      alert('Indica la solución o acciones tomadas para cerrar la incidencia.');
      return;
    }
    setConfirmacionProcesando(true);
    try {
      await axios.post(
        `/api/incidencias/${incidenciaAResolver.idIncidencia}/resolver`,
        { resolucion: resolucionTexto.trim() },
        { withCredentials: true }
      );
      mostrarMensaje(`Incidencia #${incidenciaAResolver.idIncidencia} marcada como resuelta`);
      setIncidenciaAResolver(null);
      setResolucionTexto('');
      await cargarIncidencias();
    } catch (error: any) {
      alert(mensajeDeError(error, 'No se pudo resolver la incidencia'));
    } finally {
      setConfirmacionProcesando(false);
    }
  };

  // ----- Estadísticas y Reportes (ADMIN / SUPERVISOR) -----
  const cargarEstadisticas = async () => {
    setEstadisticasCargando(true);
    try {
      const res = await axios.get('/api/estadisticas', { withCredentials: true });
      setEstadisticas(res.data);
    } catch (error) {
      console.error('Error al cargar estadísticas');
    } finally {
      setEstadisticasCargando(false);
    }
  };

  const exportarEstadisticasCsv = () => {
    if (!estadisticas) return;
    const filas: string[][] = [
      ['REPORTE GERENCIAL PERUBUS CARGO'],
      ['Fecha de generacion', new Date().toLocaleString('es-PE')],
      [],
      ['INDICADOR', 'VALOR'],
      ['Total de Encomiendas', String(estadisticas.totalEncomiendas)],
      ['Encomiendas Entregadas / Recogidas', String(estadisticas.encomiendasEntregadas)],
      ['Encomiendas En Curso', String(estadisticas.encomiendasEnCurso)],
      ['Encomiendas Pendientes de Pago', String(estadisticas.encomiendasPendientesPago)],
      ['Encomiendas Canceladas', String(estadisticas.encomiendasCanceladas)],
      ['Peso Total Transportado (Kg)', Number(estadisticas.pesoTotalTransportadoKg || 0).toFixed(2)],
      ['Ingresos Subtotal (S/)', Number(estadisticas.ingresosSubtotal || 0).toFixed(2)],
      ['IGV 18% (S/)', Number(estadisticas.ingresosIgv || 0).toFixed(2)],
      ['Ingresos Totales Facturados (S/)', Number(estadisticas.ingresosTotales || 0).toFixed(2)],
      ['Boletas Emitidas', String(estadisticas.totalBoletas)],
      ['Facturas Emitidas', String(estadisticas.totalFacturas)],
      ['Ocupacion Promedio de Buses (%)', `${estadisticas.ocupacionPromedioBuses}%`],
      ['Incidencias Abiertas', String(estadisticas.incidenciasAbiertas)],
      ['Incidencias Resueltas', String(estadisticas.incidenciasResueltas)],
      [],
      ['DESGLOSE POR RUTA'],
      ['Ruta', 'Envios', 'Peso Total (Kg)', 'Subtotal (S/)', 'Total con IGV (S/)'],
      ...(estadisticas.porRuta || []).map((r: any) => [
        r.ruta,
        String(r.cantidadEncomiendas),
        Number(r.pesoTotalKg || 0).toFixed(2),
        Number(r.ingresosSubtotal || 0).toFixed(2),
        Number(r.ingresosTotal || 0).toFixed(2),
      ]),
    ];
    const csv = '\uFEFF' + filas.map(f => f.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `reporte-perubus-${new Date().toISOString().slice(0, 10)}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  };

  const confirmarLlegada = async (codigoTracking: string) => {
    if (llegadaConfirmando) return;
    setLlegadaConfirmando(codigoTracking);
    try {
      await axios.post(
        `/api/encomiendas/${encodeURIComponent(codigoTracking)}/confirmar-llegada`,
        {},
        { withCredentials: true }
      );
      setListaEncomiendas(actual => actual.map(encomienda =>
        encomienda.codigoTracking === codigoTracking
          ? { ...encomienda, estadoLogistico: 'Llegó a agencia de destino' }
          : encomienda
      ));
      mostrarMensaje(`Llegada a la agencia de destino confirmada para ${codigoTracking}`);
    } catch (error: unknown) {
      alert(axios.isAxiosError<{ mensaje?: string }>(error)
        ? error.response?.data?.mensaje || 'No se pudo confirmar la llegada.'
        : 'No se pudo confirmar la llegada.');
    } finally {
      setLlegadaConfirmando('');
    }
  };

  const actualizarEstadoDestino = async (
    codigoTracking: string,
    accion: 'disponible-recojo' | 'iniciar-reparto',
    estadoLogistico: string
  ) => {
    if (llegadaConfirmando) return;
    setLlegadaConfirmando(codigoTracking);
    try {
      const res = await axios.post(
        `/api/encomiendas/${encodeURIComponent(codigoTracking)}/${accion}`,
        {},
        { withCredentials: true }
      );
      setListaEncomiendas(actual => actual.map(encomienda =>
        encomienda.codigoTracking === codigoTracking
          ? { ...encomienda, estadoLogistico: res.data.estadoLogistico }
          : encomienda
      ));
      mostrarMensaje(`${estadoLogistico}: ${codigoTracking}`);
    } catch (error: unknown) {
      alert(axios.isAxiosError<{ mensaje?: string }>(error)
        ? error.response?.data?.mensaje || 'No se pudo actualizar el estado de destino.'
        : 'No se pudo actualizar el estado de destino.');
    } finally {
      setLlegadaConfirmando('');
    }
  };

  const abrirConfirmacionEntrega = (encomienda: any, tipo: 'recojo' | 'entrega') => {
    setEntregaAConfirmar({ encomienda, tipo });
    setDniReceptor('');
    setNombreReceptor('');
    setAvisoDniEntrega(null);
  };

  const manejarDniEntrega = async (valor: string, encomienda: any) => {
    const limpio = valor.replace(/\D/g, '');
    setDniReceptor(limpio);
    if (limpio.length !== 8 && limpio.length !== 11) {
      setAvisoDniEntrega(null);
      return;
    }

    if (!esDocumentoPeruValido(limpio)) {
      setAvisoDniEntrega({
        ok: false,
        texto: 'Formato de documento inválido: el DNI no debe iniciar con 00000 y el RUC debe iniciar con 10, 15, 17 o 20.',
      });
      return;
    }

    const docDest = (encomienda?.destinatario?.numDocumento || '').trim();
    const nombreDest = `${encomienda?.destinatario?.nombres || ''} ${encomienda?.destinatario?.apellidos || ''}`.trim();
    if (docDest && limpio === docDest) {
      if (nombreDest) setNombreReceptor(nombreDest);
      setAvisoDniEntrega({
        ok: true,
        texto: `✓ Documento verificado: coincide con el destinatario titular (${nombreDest || docDest}).`,
      });
      return;
    }

    try {
      const res = await axios.get(`/api/documentos/${limpio}`);
      const nombreConsultado = `${res.data.nombres || ''} ${res.data.apellidos || ''}`.trim();
      if (nombreConsultado) setNombreReceptor(nombreConsultado);
      setAvisoDniEntrega({
        ok: false,
        texto: `Documento identificado (${nombreConsultado || limpio}), distinto al destinatario titular (${docDest || 'S/D'}). Verifica autorización.`,
      });
    } catch {
      setAvisoDniEntrega({
        ok: false,
        texto: `Documento distinto al destinatario titular (${docDest || 'S/D'}). Ingresa el nombre completo de quien recibe.`,
      });
    }
  };

  const ejecutarConfirmarEntrega = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entregaAConfirmar || llegadaConfirmando) return;
    const { encomienda } = entregaAConfirmar;
    const codigoTracking = encomienda.codigoTracking;
    const dniLimpio = dniReceptor.trim();
    const recibidoPor = nombreReceptor.trim();

    if (!esDocumentoPeruValido(dniLimpio)) {
      alert('Ingresa un DNI válido (8 dígitos) o RUC válido (11 dígitos iniciado en 10, 15, 17 o 20) de la persona que recibe.');
      return;
    }
    if (!recibidoPor) {
      alert('Ingresa el nombre completo de la persona que recibe la encomienda.');
      return;
    }

    setLlegadaConfirmando(codigoTracking);
    try {
      const res = await axios.post(
        `/api/encomiendas/${encodeURIComponent(codigoTracking)}/confirmar-entrega`,
        { recibidoPor, dniReceptor: dniLimpio },
        { withCredentials: true }
      );
      setListaEncomiendas(actual => actual.map(enc =>
        enc.codigoTracking === codigoTracking
          ? { ...enc, estadoLogistico: res.data.estadoLogistico }
          : enc
      ));
      setEntregaAConfirmar(null);
      mostrarMensaje(`${res.data.estadoLogistico} confirmado con DNI ${dniLimpio} para ${codigoTracking}`);
    } catch (error: unknown) {
      alert(axios.isAxiosError<{ mensaje?: string }>(error)
        ? error.response?.data?.mensaje || 'No se pudo confirmar la entrega.'
        : 'No se pudo confirmar la entrega.');
    } finally {
      setLlegadaConfirmando('');
    }
  };

  const retirarEncomiendaDeManifiesto = async (codigoTracking: string, idManifiesto?: number) => {
    if (retirandoTracking) return;
    if (!window.confirm(`¿Retirar la encomienda ${codigoTracking} del manifiesto del bus? Volverá al estado "En origen".`)) return;
    setRetirandoTracking(codigoTracking);
    try {
      const url = idManifiesto
        ? `/api/manifiestos/${idManifiesto}/encomiendas/${encodeURIComponent(codigoTracking)}`
        : `/api/manifiestos/encomiendas/${encodeURIComponent(codigoTracking)}`;
      const res = await axios.delete(url, { withCredentials: true });
      setListaEncomiendas(actual => actual.map(enc =>
        enc.codigoTracking === codigoTracking
          ? { ...enc, estadoLogistico: 'En origen', numeroBus: null, fechaViaje: null }
          : enc
      ));
      setListaManifiestos(actual => actual.map(m =>
        m.idManifiesto === res.data.idManifiesto ? res.data : m
      ));
      if (manifiestoDetalle && manifiestoDetalle.idManifiesto === res.data.idManifiesto) {
        setManifiestoDetalle(res.data);
      }
      mostrarMensaje(`Encomienda ${codigoTracking} retirada del manifiesto y devuelta a origen`);
    } catch (error: any) {
      alert(error.response?.data?.mensaje || 'No se pudo retirar la encomienda del manifiesto.');
    } finally {
      setRetirandoTracking('');
    }
  };

  const consultarEncomienda = async () => {
    const trackingNormalizado = trackingBuscado.trim().toUpperCase();
    setErrorConsulta('');
    setEncomiendaConsultada(null);

    if (!/^PERU-[A-Z0-9]{8}$/.test(trackingNormalizado)) {
      setErrorConsulta('Ingrese un código con el formato PERU-XXXXXXXX.');
      return;
    }

    try {
      const res = await axios.get(`/api/encomiendas/buscar/${trackingNormalizado}`);
      setEncomiendaConsultada(res.data);
    } catch (error: any) {
      setErrorConsulta(error.response?.status === 404
        ? 'No se encontró una encomienda con ese tracking.'
        : 'No se pudo consultar la encomienda.');
    }
  };

  // Autocompleta nombres/apellidos (o razón social) al escribir 8 (DNI) u 11 (RUC) dígitos.
  // Si la consulta falla, los campos siguen editables a mano.
  const autocompletarDocumento = async (
    numero: string,
    vista: string,
    aplicar: (nombres: string, apellidos: string) => void
  ) => {
    if (numero.length !== 8 && numero.length !== 11) {
      if (numero.length === 9 || numero.length === 10) {
        setAvisoDocumento({
          vista,
          ok: false,
          texto: 'El documento debe tener exactamente 8 dígitos (DNI) u 11 dígitos (RUC).',
        });
      } else {
        setAvisoDocumento(null);
      }
      return;
    }
    if (!esDocumentoPeruValido(numero)) {
      setAvisoDocumento({
        vista,
        ok: false,
        texto: 'Documento inválido: el DNI no puede iniciar con 00000 y el RUC debe iniciar con 10, 15, 17 o 20.',
      });
      return;
    }
    try {
      const res = await axios.get(`/api/documentos/${numero}`);
      aplicar(res.data.nombres || '', res.data.apellidos || '');
      setAvisoDocumento({
        vista, ok: true,
        texto: res.data.origen === 'LOCAL'
          ? `${res.data.tipo} ya registrado: datos completados.`
          : `${res.data.tipo} consultado: datos completados automáticamente.`
      });
    } catch (error: any) {
      setAvisoDocumento({
        vista, ok: false,
        texto: (error.response?.data?.mensaje || 'No se pudo consultar el documento') + ' Complete los datos manualmente.'
      });
    }
  };

  const cargarManifiestos = async () => {
    try {
      const res = await axios.get('/api/manifiestos');
      setListaManifiestos(res.data);
    } catch (error) { console.error("Error al cargar manifiestos"); }
  };

  const cargarSolicitudesPendientes = useCallback(async () => {
    try {
      const res = await axios.get('/api/encomiendas/solicitudes-pendientes', {
        withCredentials: true
      });
      setSolicitudesPendientes(res.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setSolicitudesPendientes([]);
        setMensaje('La sesión de personal expiró. Inicia sesión nuevamente para revisar las solicitudes.');
        return;
      }
      console.error('Error al cargar solicitudes pendientes:', error);
    }
  }, []);

  useEffect(() => {
    if (vistaActual !== 'notificaciones') return;
    const intervalo = window.setInterval(() => {
      void cargarSolicitudesPendientes();
    }, 30_000);
    return () => window.clearInterval(intervalo);
  }, [vistaActual, cargarSolicitudesPendientes]);

  const solicitudesAdmin = solicitudesPendientes.filter((solicitud: any) => solicitud.tipo !== 'AGREGAR_BULTO');
  const bultosNotificados = solicitudesPendientes.filter((solicitud: any) => solicitud.tipo === 'AGREGAR_BULTO');
  const notificacionesPendientes = solicitudesPendientes.filter((solicitud: any) => solicitud.estado === 'PENDIENTE').length;

  const resolverSolicitud = async () => {
    if (!solicitudAResolver || confirmacionProcesando) return;
    const { solicitud, aprobar } = solicitudAResolver;
    const comentario = comentarioResolucion.trim();
    if (!aprobar && !comentario) {
      alert('Indica el motivo para rechazar esta solicitud.');
      return;
    }
    setConfirmacionProcesando(true);
    try {
      await axios.post(
        `/api/encomiendas/solicitudes/${solicitud.idSolicitud}/resolver`,
        { aprobar, comentario },
        { withCredentials: true }
      );
      mostrarMensaje(`Solicitud ${aprobar ? 'aprobada' : 'rechazada'}`);
      setSolicitudAResolver(null);
      setComentarioResolucion('');
      await Promise.all([cargarSolicitudesPendientes(), cargarEncomiendas()]);
    } catch (error: unknown) {
      alert(axios.isAxiosError<{ mensaje?: string }>(error)
        ? error.response?.data?.mensaje || 'No se pudo resolver la solicitud.'
        : 'No se pudo resolver la solicitud.');
    } finally {
      setConfirmacionProcesando(false);
    }
  };

  const crearManifiesto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manifiestoEditando !== null) {
      setConfirmarEdicionManifiesto(true);
      return;
    }
    try {
      const datos = {
        ...manifiestoForm,
        capacidadKg: Number(manifiestoForm.capacidadKg)
      };
      await axios.post('/api/manifiestos', datos);
      mostrarMensaje('Manifiesto creado exitosamente');
      setManifiestoForm({ numBus: '', ruta: '', fechaViaje: '', capacidadKg: '' });
      cargarManifiestos();
    } catch (error: any) {
      alert(error.response?.data?.mensaje || 'No se pudo guardar el manifiesto');
    }
  };

  const guardarEdicionManifiesto = async () => {
    if (manifiestoEditando === null || confirmacionProcesando) return;
    setConfirmacionProcesando(true);
    try {
      await axios.put(`/api/manifiestos/${manifiestoEditando}`, {
        ...manifiestoForm,
        capacidadKg: Number(manifiestoForm.capacidadKg)
      });
      mostrarMensaje(`Manifiesto N° ${manifiestoEditando} actualizado exitosamente`);
      setConfirmarEdicionManifiesto(false);
      cancelarEdicionManifiesto();
      await cargarManifiestos();
    } catch (error: any) {
      alert(error.response?.data?.mensaje || 'No se pudo actualizar el manifiesto');
    } finally {
      setConfirmacionProcesando(false);
    }
  };

  const editarManifiesto = (manifiesto: any) => {
    setManifiestoEditando(manifiesto.idManifiesto);
    setManifiestoForm({
      numBus: manifiesto.numBus || '',
      ruta: manifiesto.ruta || '',
      fechaViaje: manifiesto.fechaViaje || '',
      capacidadKg: String(manifiesto.capacidadKg ?? '')
    });
  };

  const cancelarEdicionManifiesto = () => {
    setManifiestoEditando(null);
    setManifiestoForm({ numBus: '', ruta: '', fechaViaje: '', capacidadKg: '' });
  };

  const eliminarManifiesto = async (manifiesto: any) => {
    const cantidadEncomiendas = manifiesto.encomiendas?.length ?? 0;
    if (cantidadEncomiendas > 0) {
      alert('No se puede eliminar un manifiesto que tiene encomiendas asignadas.');
      return;
    }
    setManifiestoAEliminar(manifiesto);
  };

  const confirmarEliminarManifiesto = async () => {
    if (!manifiestoAEliminar || confirmacionProcesando) return;
    setConfirmacionProcesando(true);
    try {
      await axios.delete(`/api/manifiestos/${manifiestoAEliminar.idManifiesto}`);
      if (manifiestoEditando === manifiestoAEliminar.idManifiesto) cancelarEdicionManifiesto();
      mostrarMensaje(`Manifiesto N° ${manifiestoAEliminar.idManifiesto} eliminado`);
      setManifiestoAEliminar(null);
      await cargarManifiestos();
    } catch (error: any) {
      alert(error.response?.data?.mensaje || 'No se pudo eliminar el manifiesto');
    } finally {
      setConfirmacionProcesando(false);
    }
  };

  // Solo los buses (manifiestos) de la misma ruta de la encomienda
  const manifiestosDeLaRuta = encomiendaAAsignar?.ruta
    ? listaManifiestos.filter((m: any) => (m.ruta || '').trim().toLowerCase() === encomiendaAAsignar.ruta.trim().toLowerCase())
    : [];

  const abrirAsignacion = (encomienda: any) => {
    setEncomiendaAAsignar(encomienda);
    setManifiestoElegido('');
    cargarManifiestos();
  };

  const asignarAManifiesto = async () => {
    if (!encomiendaAAsignar || !manifiestoElegido || asignando) return;
    setAsignando(true);
    try {
      const res = await axios.post(`/api/manifiestos/${manifiestoElegido}/encomiendas`, {
        codigosTracking: [encomiendaAAsignar.codigoTracking]
      });
      setListaEncomiendas((actual: any[]) => actual.map(enc =>
        enc.codigoTracking === encomiendaAAsignar.codigoTracking
          ? {
              ...enc,
              estadoLogistico: 'En tránsito',
              numeroBus: res.data?.numBus ?? enc.numeroBus,
              fechaViaje: res.data?.fechaViaje ?? enc.fechaViaje,
            }
          : enc
      ));
      mostrarMensaje(`Encomienda ${encomiendaAAsignar.codigoTracking} asignada al manifiesto`);
      setEncomiendaAAsignar(null);
    } catch (error: any) {
      alert(error.response?.data?.mensaje || 'No se pudo asignar la encomienda');
    } finally {
      setAsignando(false);
    }
  };

  const imprimirManifiesto = async (manifiesto: any) => {
    if (!listaEncomiendas || listaEncomiendas.length === 0) {
      try {
        const res = await axios.get('/api/encomiendas');
        setListaEncomiendas(res.data);
      } catch (error) {
        console.error("Error al cargar encomiendas para impresión:", error);
      }
    }
    setComprobanteImprimir(null);
    setEncomiendaImprimir(null);
    setManifiestoImprimir(manifiesto);
    window.addEventListener('afterprint', () => setManifiestoImprimir(null), { once: true });
    setTimeout(() => window.print(), 150);
  };

  const cargarCodigoQr = async (codigoTracking: string, abrirModal = true) => {
    try {
      const res = await axios.get(
        `/api/encomiendas/${encodeURIComponent(codigoTracking)}/qr`,
        { responseType: 'blob', withCredentials: true }
      );
      if (qrEncomiendaUrl) URL.revokeObjectURL(qrEncomiendaUrl);
      const url = URL.createObjectURL(res.data);
      setQrEncomiendaUrl(url);
      setQrEncomiendaTracking(codigoTracking);
      if (abrirModal) setMostrarModalQr(true);
      return url;
    } catch (error: any) {
      alert(error.response?.status === 403
        ? 'Tu rol no tiene permiso para generar el código QR.'
        : mensajeDeError(error, 'No se pudo generar el código QR.'));
      return '';
    }
  };

  const imprimirEncomienda = async (enc?: any) => {
    const seleccionada = enc || encomiendaConsultada || resumenRegistrado;
    if (!seleccionada) return;
    await cargarCodigoQr(seleccionada.codigoTracking, false);
    setManifiestoImprimir(null);
    setComprobanteImprimir(null);
    setComprobanteVista(null);
    setEncomiendaImprimir(seleccionada);
    window.addEventListener('afterprint', () => setEncomiendaImprimir(null), { once: true });
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const limpiarConsulta = () => {
    setTrackingBuscado('');
    setEncomiendaConsultada(null);
    setErrorConsulta('');
    setEncomiendaImprimir(null);
  };

  const iniciarNuevaEncomienda = () => {
    setResumenRegistrado(null);
    setPeso('');
    setDniBuscado('');
    setClienteEncontrado(null);
    setTarifa(null);
    setDestino('');
    setDescripcion('');
    setDireccionDestinatario('');
    setDestinatarioForm({
      numDocumento: '',
      nombres: '',
      apellidos: '',
      telefono: '',
      correo: '',
    });
    setErrorBusqueda('');
    setMensaje('');
    setVistaActual('registro_encomienda');
  };

  const buscarCliente = async () => {
    setErrorBusqueda(''); 
    if (!dniBuscado) {
      setErrorBusqueda("Ingrese un DNI o RUC para buscar");
      return;
    }
    if (!esDocumentoPeruValido(dniBuscado)) {
      setErrorBusqueda("Documento inválido: ingrese un DNI de 8 dígitos o un RUC de 11 dígitos (iniciado en 10, 15, 17 o 20).");
      setClienteEncontrado(null);
      return;
    }
    
    try {
      const res = await axios.get(`/api/clientes/buscar/${dniBuscado}`);
      if (res.data) {
        setClienteEncontrado(res.data);
      } else {
        setErrorBusqueda("Cliente no encontrado. Debe registrarlo primero.");
        setClienteEncontrado(null);
      }
    } catch (error) {
      setErrorBusqueda("Cliente no encontrado en la base de datos.");
      setClienteEncontrado(null);
    }
  };

  const registrarCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!esDocumentoPeruValido(clienteForm.numDocumento)) {
      alert('El documento debe ser un DNI válido (8 dígitos) o un RUC válido (11 dígitos que inicie con 10, 15, 17 o 20).');
      return;
    }
    if (!esTelefonoPeruValido(clienteForm.telefono)) {
      alert('El teléfono móvil debe tener 9 dígitos y empezar con el número 9 (ej. 987654321).');
      return;
    }
    try {
      const res = await axios.post('/api/clientes/registrar', clienteForm);
      setClienteForm({ numDocumento: '', nombres: '', apellidos: '', telefono: '', correo: '' });
      if (!crearAccesoAlRegistrar) {
        mostrarMensaje('Cliente registrado exitosamente');
        return;
      }
      try {
        const acceso = await axios.post(`/api/clientes/${res.data.idCliente}/acceso`);
        setCredenciales(acceso.data);
        mostrarMensaje('Cliente registrado y acceso al portal generado');
      } catch (error: any) {
        mostrarMensaje('Cliente registrado, pero no se pudo generar el acceso. Hazlo desde "Accesos al portal".');
      }
    } catch (error: any) {
      alert(mensajeDeError(error, 'Error al guardar cliente'));
    }
  };

  const calcularTarifa = async () => {
    if (!peso || parseFloat(peso) <= 0) return alert("Ingrese un peso válido");
    const [origen, destinoRuta] = destino.split('-');
    if (!origen || !destinoRuta) return alert("Seleccione una ruta válida");
    try {
      const res = await axios.post('/api/encomiendas/cotizar', {
        origen,
        destino: destinoRuta,
        peso: parseFloat(peso),
      });
      setTarifa(res.data.costoEstimado);
    } catch (error) { alert("Error al cotizar"); }
  };

  const registrarEncomienda = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteEncontrado) return alert("Primero busque y valide un remitente válido");
    if (!esDocumentoPeruValido(destinatarioForm.numDocumento)) {
      return alert("El documento del destinatario debe ser un DNI válido (8 dígitos, sin iniciar con 00000) o un RUC válido (11 dígitos iniciado en 10, 15, 17 o 20).");
    }
    if (!destinatarioForm.nombres.trim()) {
      return alert("Ingrese los nombres o razón social del destinatario.");
    }
    if (destinatarioForm.numDocumento.length === 8 && !destinatarioForm.apellidos.trim()) {
      return alert("Ingrese los apellidos del destinatario.");
    }
    if (!esTelefonoPeruValido(destinatarioForm.telefono)) {
      return alert("El teléfono móvil del destinatario debe tener 9 dígitos y empezar con el número 9 (ej. 987654321).");
    }
    if (!peso || parseFloat(peso) <= 0) {
      return alert("El peso del paquete debe ser mayor a 0 Kg.");
    }
    if (tarifa === null) return alert("Debe calcular la tarifa antes de registrar");
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) return alert("La sesión no contiene un usuario válido. Inicie sesión nuevamente.");

    try {
      const res = await axios.post('/api/encomiendas/registrar', {
        peso: parseFloat(peso),
        descripcion: descripcion,
        tarifaBase: tarifa,
        ruta: destino,
        direccionDestinatario: direccionDestinatario.trim(),
        remitente: { numDocumento: clienteEncontrado.numDocumento },
        destinatario: { 
            numDocumento: destinatarioForm.numDocumento,
            nombres: destinatarioForm.nombres,
            apellidos: destinatarioForm.apellidos,
            telefono: destinatarioForm.telefono,
            correo: destinatarioForm.correo 
        },
        usuario: { idUsuario: usuarioId } 
      });
      setEncomiendaConsultada(null);
      setResumenRegistrado(res.data);
      mostrarMensaje(`Tracking generado: ${res.data.codigoTracking}`);
      
      setPeso(''); setDniBuscado(''); setClienteEncontrado(null); setTarifa(null); setDestino('');
      setDireccionDestinatario('');
      setDescripcion(''); setDestinatarioForm({ numDocumento: '', nombres: '', apellidos: '', telefono: '', correo: '' });
      
    } catch (error) { 
        alert("Error al registrar la encomienda. Verifica la consola."); 
        console.error(error);
    }
  };

  const mostrarMensaje = (texto: string) => {
    setMensaje(texto);
    setTimeout(() => setMensaje(''), 4000);
  };

  return (
    <>
    <div className="app-shell" style={{ display: 'flex', height: '100vh', backgroundColor: '#F4F7FA', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
      
      <div style={{ width: '280px', backgroundColor: '#1E1E2D', color: '#A2A3B7', display: 'flex', flexDirection: 'column' }}>
        <div style={{  textAlign: 'center' }}>
            <img src={logo} alt="Logo PerúBus" style={{ width: '260px', maxWidth: '100%', padding: '20px' }} />
          </div>

        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px', color: '#666' }}>Recepción</div>
          {puede(rol, 'registrar_encomienda') && <button onClick={() => setVistaActual('registro_encomienda')} style={obtenerEstiloMenu(vistaActual === 'registro_encomienda')}>Nueva Encomienda</button>}
          <button onClick={() => setVistaActual('lista_encomiendas')} style={obtenerEstiloMenu(vistaActual === 'lista_encomiendas')}>Historial Encomiendas</button>
          {puede(rol, 'notificaciones') && (
          <button
            type="button"
            aria-label={`Notificaciones${notificacionesPendientes > 0 ? `, ${notificacionesPendientes} pendientes` : ''}`}
            onClick={() => setVistaActual('notificaciones')}
            style={{
              ...obtenerEstiloMenu(vistaActual === 'notificaciones'),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: '10px',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M10 21h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <span style={{ flex: 1, textAlign: 'left' }}>Notificaciones</span>
            {notificacionesPendientes > 0 && (
              <span className="notification-badge">{notificacionesPendientes}</span>
            )}
          </button>
          )}
          
          {(puede(rol, 'registrar_cliente') || puede(rol, 'gestionar_clientes')) && <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px', marginTop: '20px', color: '#666' }}>Directorio</div>}
          {puede(rol, 'registrar_cliente') && <button onClick={() => setVistaActual('registro_cliente')} style={obtenerEstiloMenu(vistaActual === 'registro_cliente')}>Nuevo Cliente</button>}
          {puede(rol, 'gestionar_acceso_portal') && <button onClick={() => setVistaActual('accesos_portal')} style={obtenerEstiloMenu(vistaActual === 'accesos_portal')}>Accesos al portal</button>}
          {puede(rol, 'gestionar_clientes') && <button onClick={() => setVistaActual('lista_clientes')} style={obtenerEstiloMenu(vistaActual === 'lista_clientes')}>Cartera de Clientes</button>}

          {(puede(rol, 'ver_manifiestos') || puede(rol, 'gestionar_incidencias')) && <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px', marginTop: '20px', color: '#666' }}>Logística</div>}
          {puede(rol, 'ver_manifiestos') && <button onClick={() => setVistaActual('lista_manifiestos')} style={obtenerEstiloMenu(vistaActual === 'lista_manifiestos')}>Manifiestos de Carga</button>}
          {puede(rol, 'gestionar_incidencias') && (
            <button onClick={() => setVistaActual('incidencias')} style={obtenerEstiloMenu(vistaActual === 'incidencias')}>
              Incidencias Operativas
            </button>
          )}

          {(puede(rol, 'gestionar_personal') || puede(rol, 'ver_estadisticas')) && (
            <>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px', marginTop: '20px', color: '#666' }}>Administración</div>
              {puede(rol, 'ver_estadisticas') && <button onClick={() => setVistaActual('estadisticas')} style={obtenerEstiloMenu(vistaActual === 'estadisticas')}>Estadísticas y Reportes</button>}
              {puede(rol, 'gestionar_personal') && <button onClick={() => setVistaActual('personal')} style={obtenerEstiloMenu(vistaActual === 'personal')}>Personal</button>}
            </>
          )}
        </div>

        <div style={{ padding: '0 20px 12px', fontSize: '12px', color: '#8F90A6' }}>Sesión: <strong style={{ color: '#fff' }}>{(ETIQUETAS_ROL as Record<string, string>)[rol] || rol}</strong></div>
        <button onClick={() => void cerrarSesion()} style={{ padding: '20px', backgroundColor: '#fff7f8', color: '#350a06', border: 'none', cursor: 'pointer', borderTop: '1px solid #e6d5d3', textAlign: 'left', fontWeight: 'bold' }}>
          Cerrar Sesión
        </button>
      </div>

      <div style={{ flex: 1, padding: '40px', overflowY: 'auto' }}>
        
        {mensaje && (
          <div style={{ padding: '15px 20px', backgroundColor: '#E8F5E9', color: '#2E7D32', borderRadius: '8px', marginBottom: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', borderLeft: '4px solid #4CAF50', fontWeight: '500' }}>
            {mensaje}
          </div>
        )}

        <div style={{ backgroundColor: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', maxWidth: vistaActual === 'lista_encomiendas' ? '1400px' : '900px', margin: '0 auto' }}>
          
          {/* =========================================
              VISTA 1: REGISTRAR ENCOMIENDA (Principal) 
             ========================================= */}
          {vistaActual === 'registro_encomienda' && (
            <div>
              {resumenRegistrado && (
                <div style={{ padding: '20px', border: '1px solid #4CAF50', borderRadius: '8px', marginTop: '10px', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '8px' }}>
                    <h3 style={{ color: '#1E1E2D', margin: 0 }}>Resumen de encomienda registrada</h3>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => setEncomiendaEtiquetaQr(resumenRegistrado)} style={btnPrimary}>Etiqueta QR</button>
                      <button type="button" onClick={() => imprimirEncomienda(resumenRegistrado)} style={btnSecondary}>Imprimir / PDF</button>
                      <button type="button" onClick={() => void cargarCodigoQr(resumenRegistrado.codigoTracking)} style={btnLight}>Ver QR</button>
                      <button type="button" onClick={iniciarNuevaEncomienda} style={btnLight}>Nueva encomienda</button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', color: '#3F4254' }}>
                    <div><strong>Tracking:</strong> {resumenRegistrado.codigoTracking}</div>
                    <div><strong>Estado:</strong> {etiquetaEstadoEncomienda(resumenRegistrado.estadoLogistico)}</div>
                    <div><strong>Peso:</strong> {resumenRegistrado.peso} Kg</div>
                    <div><strong>Tarifa:</strong> S/ {Number(resumenRegistrado.tarifaBase).toFixed(2)}</div>
                    <div><strong>Descripción:</strong> {resumenRegistrado.descripcion}</div>
                    <div><strong>Ruta:</strong> {resumenRegistrado.ruta}</div>
                    <div><strong>Dirección de entrega:</strong> {resumenRegistrado.direccionDestinatario}</div>
                  </div>
                </div>
              )}

              {!resumenRegistrado && (
                <>
              <h2 style={{ color: '#1E1E2D', marginBottom: '30px', fontSize: '24px' }}>Recepción de Encomienda</h2>
              
              <div style={{ padding: '20px', backgroundColor: '#F8F9FA', borderRadius: '8px', border: '1px solid #E4E6EF', marginBottom: '25px' }}>
                <label style={labelStyle}>Paso 1: Identificar Cliente (Remitente)</label>
                
                {/* RECUADRO ROJO DE ERROR (Igual al del Login) */}
                {errorBusqueda && (
                  <div style={{ padding: '12px', backgroundColor: '#f4e9e8', color: '#350a06', border: '1px solid #d9c4c1', fontSize: '13px', borderRadius: '6px', marginTop: '10px', textAlign: 'center', fontWeight: '500' }}>
                    {errorBusqueda}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '15px', marginTop: '10px' }}>
                  <input 
                    type="text" 
                    placeholder="Ingrese DNI o RUC del cliente" 
                    maxLength={11} /* DNI = 8, RUC = 11 */
                    value={dniBuscado} 
                    onChange={e => {
                      // Reemplaza cualquier cosa que NO sea un número por vacío
                      const soloNumeros = e.target.value.replace(/\D/g, ''); 
                      setDniBuscado(soloNumeros);
                    }} 
                    style={{...inputStyle, flex: 1}} 
                    disabled={!!clienteEncontrado} 
                  />
                  
                  {!clienteEncontrado && (
                    <button type="button" onClick={buscarCliente} style={btnSecondary}>Buscar</button>
                  )}

                  {(clienteEncontrado || dniBuscado.length > 0) && (
                    <button 
                      type="button" 
                      onClick={() => { setDniBuscado(''); setClienteEncontrado(null); setTarifa(null); setPeso(''); setErrorBusqueda(''); }} 
                      style={{ padding: '12px 18px', backgroundColor: '#ffffff', color: '#350a06', border: '1px solid #d9c4c1', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px' }}
                      title="Limpiar búsqueda"
                    >
                      ✕
                    </button>
                  )}
                </div>
                
                {/* Mostrar datos del cliente como lectura */}
                {clienteEncontrado && (
                  <div style={{ marginTop: '15px', padding: '15px', backgroundColor: 'white', borderRadius: '6px', border: '1px solid #350a06', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div><span style={{color: '#888', fontSize: '12px'}}>Nombres:</span><br/><strong>{clienteEncontrado.nombres} {clienteEncontrado.apellidos}</strong></div>
                    <div><span style={{color: '#888', fontSize: '12px'}}>Contacto:</span><br/><strong>{clienteEncontrado.telefono} | {clienteEncontrado.correo}</strong></div>
                  </div>
                )}
              </div>

              {clienteEncontrado && (
                <form onSubmit={registrarEncomienda} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div style={{ gridColumn: 'span 2' }}><label style={labelStyle}>Ruta / Destino</label>
                    <select required value={destino} onChange={e => { setDestino(e.target.value); setTarifa(null); }} style={inputStyle}>
                      <option value="">Seleccione ruta de envío...</option>
                      <option value="Lima-Ica">Lima - Ica</option>
                      <option value="Ica-Lima">Ica - Lima</option>
                      <option value="Lima-Nazca">Lima - Nazca</option>
                      <option value="Nazca-Lima">Nazca - Lima</option>
                      <option value="Ica-Nazca">Ica - Nazca</option>
                      <option value="Nazca-Ica">Nazca - Ica</option>
                      <option value="Lima-Pisco">Lima - Pisco</option>
                      <option value="Pisco-Lima">Pisco - Lima</option>
                      <option value="Ica-Pisco">Ica - Pisco</option>
                      <option value="Pisco-Ica">Pisco - Ica</option>
                    </select>
                  </div>
                  <div style={{ gridColumn: 'span 2', padding: '15px', backgroundColor: '#fff', border: '1px dashed #350a06', borderRadius: '6px' }}>
                    <label style={{...labelStyle, color: '#350a06'}}>Paso 2: Datos del Destinatario</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px', marginTop: '10px' }}>
                      <input type="text" placeholder="DNI (8) o RUC (11) Destinatario" maxLength={11} required value={destinatarioForm.numDocumento} onChange={e => {
                        const numero = e.target.value.replace(/\D/g, '');
                        setDestinatarioForm({...destinatarioForm, numDocumento: numero});
                        autocompletarDocumento(numero, 'destinatario', (nombres, apellidos) =>
                          setDestinatarioForm(f => ({ ...f, numDocumento: numero, nombres, apellidos })));
                      }} style={inputStyle} />
                      <input type="text" placeholder={destinatarioForm.numDocumento.length === 11 ? "Razón Social" : "Nombres"} required value={destinatarioForm.nombres} onChange={e => setDestinatarioForm({...destinatarioForm, nombres: e.target.value})} style={inputStyle} />
                      <input type="text" placeholder={destinatarioForm.numDocumento.length === 11 ? "Apellidos (Opcional RUC)" : "Apellidos"} required={destinatarioForm.numDocumento.length !== 11} value={destinatarioForm.apellidos} onChange={e => setDestinatarioForm({...destinatarioForm, apellidos: e.target.value})} style={inputStyle} />
                      <input type="text" placeholder="Celular (9 dígitos, inicia con 9)" maxLength={9} pattern="^9[0-9]{8}$" title="Celular de 9 dígitos que empiece con 9" required value={destinatarioForm.telefono} onChange={e => setDestinatarioForm({...destinatarioForm, telefono: e.target.value.replace(/\D/g, '')})} style={inputStyle} />
                      <input type="email" placeholder="Correo (Opcional)" value={destinatarioForm.correo} onChange={e => setDestinatarioForm({...destinatarioForm, correo: e.target.value})} style={inputStyle} />
                      {avisoDocumento?.vista === 'destinatario' && (
                        <div style={{ gridColumn: 'span 3', fontSize: '12px', color: avisoDocumento.ok ? '#2E7D32' : '#B26A00' }}>{avisoDocumento.texto}</div>
                      )}
                    </div>
                  </div>

                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={labelStyle}>Dirección de entrega del destinatario</label>
                    <input type="text" placeholder="Distrito, calle, número y referencia" required maxLength={255} value={direccionDestinatario} onChange={e => setDireccionDestinatario(e.target.value)} style={inputStyle} />
                  </div>

                  {/* --- NUEVO BLOQUE: DESCRIPCIÓN --- */}
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={labelStyle}>Descripción del Paquete</label>
                    <input type="text" placeholder="Ej: Caja con repuestos, Documentos, etc." required value={descripcion} onChange={e => setDescripcion(e.target.value)} style={inputStyle} />
                  </div>

                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={labelStyle}>Peso del Paquete (Kg)</label>
                    <div style={{ display: 'flex', gap: '15px' }}>
                      <input type="number" min="0.01" step="0.01" required value={peso} onChange={e => { setPeso(e.target.value); setTarifa(null); }} style={{...inputStyle, flex: 1}} />
                      <button type="button" onClick={calcularTarifa} style={btnSecondary}>Calcular Tarifa</button>
                    </div>
                  </div>

                  {tarifa !== null && (
                    <div style={{ gridColumn: 'span 2', padding: '20px', backgroundColor: '#F8F9FA', borderLeft: '5px solid #350a06', fontSize: '20px', borderRadius: '4px' }}>
                      Tarifa Total a Cobrar: <strong style={{ color: '#350a06' }}>S/ {tarifa.toFixed(2)}</strong>
                    </div>
                  )}

                  <button type="submit" style={{ ...btnPrimary, gridColumn: 'span 2', marginTop: '10px' }}>Confirmar y Registrar Encomienda</button>

                </form>
              )}
                </>
              )}
            </div>
          )}

          {/* =========================================
              VISTA 2: REGISTRAR CLIENTE 
             ========================================= */}
          {vistaActual === 'registro_cliente' && (
            <form className="client-registration-form" onSubmit={registrarCliente} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <h2 style={{ gridColumn: 'span 2', color: '#1E1E2D', marginBottom: '10px', fontSize: '24px' }}>Nuevo Cliente</h2>
              
              <div><label style={labelStyle}>Documento (DNI o RUC)</label><input type="text" maxLength={11} required value={clienteForm.numDocumento} onChange={e => {
                const numero = e.target.value.replace(/\D/g, '');
                setClienteForm({...clienteForm, numDocumento: numero});
                autocompletarDocumento(numero, 'cliente', (nombres, apellidos) =>
                  setClienteForm(f => ({ ...f, numDocumento: numero, nombres, apellidos })));
              }} style={inputStyle} />
                {avisoDocumento?.vista === 'cliente' && (
                  <div style={{ fontSize: '12px', marginTop: '6px', color: avisoDocumento.ok ? '#2E7D32' : '#B26A00' }}>{avisoDocumento.texto}</div>
                )}
              </div>
              <div><label style={labelStyle}>Teléfono Móvil (9 dígitos, inicia con 9)</label><input type="text" maxLength={9} pattern="^9[0-9]{8}$" title="Celular de 9 dígitos que empiece con 9" placeholder="Ej. 987654321" required value={clienteForm.telefono} onChange={e => setClienteForm({...clienteForm, telefono: e.target.value.replace(/\D/g, '')})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Nombres</label><input type="text" required value={clienteForm.nombres} onChange={e => setClienteForm({...clienteForm, nombres: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Apellidos</label><input type="text" required={clienteForm.numDocumento.length === 8} value={clienteForm.apellidos} onChange={e => setClienteForm({...clienteForm, apellidos: e.target.value})} style={inputStyle} /></div>
              <div style={{ gridColumn: 'span 2' }}><label style={labelStyle}>Correo Electrónico</label><input type="email" value={clienteForm.correo} onChange={e => setClienteForm({...clienteForm, correo: e.target.value})} style={inputStyle} /></div>
              
              <label style={{ gridColumn: 'span 2', display: 'flex', gap: '10px', alignItems: 'center', fontSize: '14px', color: '#3F4254' }}>
                <input type="checkbox" checked={crearAccesoAlRegistrar} onChange={e => setCrearAccesoAlRegistrar(e.target.checked)} />
                Crear acceso al portal del cliente (se genera una clave temporal para entregársela)
              </label>
              <button type="submit" style={{ ...btnPrimary, gridColumn: 'span 2' }}>Registrar Cliente</button>
            </form>
          )}

          {/* =========================================
              VISTA 3: LISTA DE CLIENTES 
             ========================================= */}
          {vistaActual === 'lista_clientes' && (
            <div>
              <h2 style={{ color: '#1E1E2D', marginBottom: '20px', fontSize: '24px' }}>Directorio de Clientes</h2>
              {clienteEditando && (
                <form onSubmit={guardarCliente} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', alignItems: 'end', marginBottom: '25px', padding: '20px', border: '1px solid #350a06', borderRadius: '8px' }}>
                  <div style={{ gridColumn: '1 / -1', fontWeight: 600, color: '#1E1E2D' }}>Editando cliente {clienteEditando.numDocumento}</div>
                  <div><label style={labelStyle}>Nombres / Razón social</label><input required value={clienteEditando.nombres || ''} onChange={e => setClienteEditando({ ...clienteEditando, nombres: e.target.value })} style={inputStyle} /></div>
                  <div><label style={labelStyle}>Apellidos</label><input value={clienteEditando.apellidos || ''} onChange={e => setClienteEditando({ ...clienteEditando, apellidos: e.target.value })} style={inputStyle} /></div>
                  <div><label style={labelStyle}>Teléfono</label><input maxLength={9} value={clienteEditando.telefono || ''} onChange={e => setClienteEditando({ ...clienteEditando, telefono: e.target.value.replace(/\D/g, '') })} style={inputStyle} /></div>
                  <div><label style={labelStyle}>Correo</label><input type="email" value={clienteEditando.correo || ''} onChange={e => setClienteEditando({ ...clienteEditando, correo: e.target.value })} style={inputStyle} /></div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" style={btnPrimary}>Guardar</button>
                    <button type="button" onClick={() => setClienteEditando(null)} style={btnLight}>Cancelar</button>
                  </div>
                </form>
              )}
              <table style={tableStyle}>
                <thead><tr><th style={thStyle}>Documento</th><th style={thStyle}>Cliente</th><th style={thStyle}>Teléfono</th><th style={thStyle}>Correo</th><th style={thStyle}>Cuenta del portal</th><th style={thStyle}>Acciones</th></tr></thead>
                <tbody>
                  {listaClientes.map((c: any) => (
                    <tr key={c.idCliente} style={trStyle}>
                      <td style={tdStyle}>{c.numDocumento}</td>
                      <td style={tdStyle}>{c.nombres} {c.apellidos}</td>
                      <td style={tdStyle}>{c.telefono}</td>
                      <td style={tdStyle}>{c.correo}</td>
                      <td style={tdStyle}>{badgeCuenta(c.cuentaPortal)}</td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button type="button" onClick={() => setClienteEditando({ ...c })} style={btnMini}>Editar</button>
                          <button type="button" onClick={() => void eliminarCliente(c)} style={btnMini}>Eliminar</button>
                          <button type="button" disabled={accesoProcesando || c.cuentaPortal === 'BLOQUEADA'} onClick={() => void generarAccesoPortal(c)} style={btnMini}>{c.cuentaPortal === 'SIN_CUENTA' ? 'Generar acceso' : 'Restablecer clave'}</button>
                          {c.cuentaPortal !== 'SIN_CUENTA' && (
                            <button type="button" onClick={() => void cambiarBloqueoCuenta(c, c.cuentaPortal !== 'BLOQUEADA')} style={btnMini}>{c.cuentaPortal === 'BLOQUEADA' ? 'Desbloquear' : 'Bloquear'}</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {vistaActual === 'accesos_portal' && (
            <div>
              <h2 style={{ color: '#1E1E2D', marginBottom: '8px', fontSize: '24px' }}>Accesos al portal de clientes</h2>
              <p style={{ color: '#6B7280', marginTop: 0, marginBottom: '20px' }}>
                Busca al cliente por su documento para generar su acceso o restablecer su clave. Entrégale la clave temporal en persona: no se vuelve a mostrar.
              </p>
              <form onSubmit={buscarClienteAcceso} style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                <input value={docAcceso} onChange={e => setDocAcceso(e.target.value.replace(/\D/g, ''))} maxLength={11} placeholder="DNI o RUC del cliente" required style={{ ...inputStyle, flex: 1 }} />
                <button type="submit" style={btnSecondary}>Buscar</button>
              </form>
              {errorAcceso && (
                <div style={{ padding: '12px', backgroundColor: '#f4e9e8', color: '#350a06', border: '1px solid #d9c4c1', borderRadius: '6px', marginBottom: '20px' }}>{errorAcceso}</div>
              )}
              {clienteAcceso && (
                <div style={{ border: '1px solid #E4E6EF', borderRadius: '8px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <div style={{ fontWeight: 700, color: '#1E1E2D', fontSize: '18px' }}>{clienteAcceso.nombres} {clienteAcceso.apellidos}</div>
                      <div style={{ color: '#6B7280', fontSize: '14px' }}>{clienteAcceso.tipoDocumento} {clienteAcceso.numDocumento} · {clienteAcceso.telefono || 'sin teléfono'} · {clienteAcceso.correo || 'sin correo'}</div>
                    </div>
                    {badgeCuenta(clienteAcceso.cuentaPortal)}
                  </div>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap' }}>
                    <button type="button" disabled={accesoProcesando || clienteAcceso.cuentaPortal === 'BLOQUEADA'} onClick={() => void generarAccesoPortal(clienteAcceso)} style={{ ...btnPrimary, padding: '10px 16px', fontSize: '14px' }}>
                      {clienteAcceso.cuentaPortal === 'SIN_CUENTA' ? 'Generar acceso' : 'Restablecer clave'}
                    </button>
                    {puede(rol, 'bloquear_cuentas') && clienteAcceso.cuentaPortal !== 'SIN_CUENTA' && (
                      <button type="button" onClick={() => void cambiarBloqueoCuenta(clienteAcceso, clienteAcceso.cuentaPortal !== 'BLOQUEADA')} style={{ ...btnLight, padding: '10px 16px', fontSize: '14px' }}>
                        {clienteAcceso.cuentaPortal === 'BLOQUEADA' ? 'Desbloquear cuenta' : 'Bloquear cuenta'}
                      </button>
                    )}
                  </div>
                  {clienteAcceso.cuentaPortal === 'BLOQUEADA' && (
                    <p style={{ fontSize: '13px', color: '#350a06', marginBottom: 0 }}>La cuenta está bloqueada. Solo un administrador o supervisor puede desbloquearla.</p>
                  )}
                  {clienteAcceso.cuentaPortal === 'CLAVE_TEMPORAL' && (
                    <p style={{ fontSize: '13px', color: '#B26A00', marginBottom: 0 }}>El cliente aún no cambió su clave temporal.</p>
                  )}
                </div>
              )}
            </div>
          )}

          {vistaActual === 'personal' && (
            <div>
              <h2 style={{ color: '#1E1E2D', marginBottom: '20px', fontSize: '24px' }}>Personal</h2>
              <form onSubmit={guardarPersonal} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', alignItems: 'end', marginBottom: '25px' }}>
                <div><label style={labelStyle}>Usuario</label><input required value={personalForm.username} onChange={e => setPersonalForm({ ...personalForm, username: e.target.value })} style={inputStyle} /></div>
                {personalEditando === null && (
                  <div><label style={labelStyle}>Contraseña</label><input required type="password" minLength={6} value={personalForm.password} onChange={e => setPersonalForm({ ...personalForm, password: e.target.value })} style={inputStyle} /></div>
                )}
                <div>
                  <label style={labelStyle}>Rol</label>
                  <select value={personalForm.rol} onChange={e => setPersonalForm({ ...personalForm, rol: e.target.value })} style={inputStyle}>
                    {ROLES.map(r => <option key={r} value={r}>{ETIQUETAS_ROL[r]}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" style={btnPrimary}>{personalEditando === null ? 'Registrar' : 'Guardar cambios'}</button>
                  {personalEditando !== null && (
                    <button type="button" onClick={() => { setPersonalEditando(null); setPersonalForm({ username: '', password: '', rol: 'AGENTE' }); }} style={btnLight}>Cancelar</button>
                  )}
                </div>
              </form>
              <table style={tableStyle}>
                <thead><tr><th style={thStyle}>Usuario</th><th style={thStyle}>Rol</th><th style={thStyle}>Estado</th><th style={thStyle}>Acciones</th></tr></thead>
                <tbody>
                  {listaPersonal.map((u: any) => (
                    <tr key={u.idUsuario} style={trStyle}>
                      <td style={tdStyle}>{u.username}</td>
                      <td style={tdStyle}>{(ETIQUETAS_ROL as Record<string, string>)[u.rol] || u.rol}</td>
                      <td style={tdStyle}>
                        <span style={{ backgroundColor: u.estado ? '#E8F5E9' : '#f4e9e8', color: u.estado ? '#2E7D32' : '#350a06', padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}>
                          {u.estado ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button type="button" onClick={() => editarPersonal(u)} style={btnMini}>Editar</button>
                          <button type="button" onClick={() => void cambiarEstadoPersonal(u)} style={btnMini}>{u.estado ? 'Desactivar' : 'Activar'}</button>
                          <button type="button" onClick={() => void eliminarPersonal(u)} style={btnMini}>Eliminar</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {vistaActual === 'notificaciones' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '18px' }}>
                <h2 style={{ color: '#1E1E2D', margin: 0, fontSize: '24px' }}>Notificaciones</h2>
                <button type="button" onClick={() => void cargarSolicitudesPendientes()} style={btnSecondary}>Actualizar</button>
              </div>
              <section style={{ padding: '20px', border: '1px solid #E4E6EF', borderRadius: '8px', backgroundColor: 'white' }}>
                <div role="tablist" aria-label="Tipo de notificaciones" className="notification-tabs">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pestanaNotificaciones === 'solicitudes'}
                    className={pestanaNotificaciones === 'solicitudes' ? 'notification-tab active' : 'notification-tab'}
                    onClick={() => setPestanaNotificaciones('solicitudes')}
                  >
                    Solicitudes <span>{solicitudesAdmin.length}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pestanaNotificaciones === 'bultos'}
                    className={pestanaNotificaciones === 'bultos' ? 'notification-tab active' : 'notification-tab'}
                    onClick={() => setPestanaNotificaciones('bultos')}
                  >
                    Bultos agregados <span>{bultosNotificados.length}</span>
                  </button>
                </div>
                {pestanaNotificaciones === 'solicitudes' ? (
                  solicitudesAdmin.length === 0
                    ? <p className="notification-empty">No hay solicitudes pendientes de revisión.</p>
                    : <div className="notification-list">
                      {solicitudesAdmin.map((solicitud: any) => (
                        <article key={solicitud.idSolicitud} className="notification-card">
                          <div className="notification-card-heading">
                            <strong>
                              {solicitud.tipo === 'CANCELACION' ? 'Cancelación' : 'Cambio de dirección'} · {solicitud.codigoTracking}
                            </strong>
                            <span>{solicitud.cliente}</span>
                          </div>
                          <p><strong>Dirección actual:</strong> {solicitud.direccionActual || 'No registrada'}<br />
                            <strong>Solicitada:</strong> {solicitud.direccionSolicitada}</p>
                          {solicitud.respuesta && <p>{solicitud.respuesta}</p>}
                          <p className="notification-status pending">Estado: {etiquetaEstadoSolicitudAdmin(solicitud.estado)}</p>
                          {solicitud.estado === 'PENDIENTE' && (
                            <div className="notification-actions">
                              <button type="button" onClick={() => {
                                setComentarioResolucion('');
                                setSolicitudAResolver({ solicitud, aprobar: true });
                              }} style={btnPrimary}>Aprobar</button>
                              <button type="button" onClick={() => {
                                setComentarioResolucion('');
                                setSolicitudAResolver({ solicitud, aprobar: false });
                              }} style={btnLight}>Rechazar</button>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                ) : (
                  bultosNotificados.length === 0
                    ? <p className="notification-empty">No hay bultos adicionales registrados.</p>
                    : <div className="notification-list">
                      {bultosNotificados.map((solicitud: any) => (
                        <article key={solicitud.idSolicitud} className="notification-card">
                          <div className="notification-card-heading">
                            <strong>Bulto adicional · {solicitud.codigoTracking}</strong>
                            <span>{solicitud.cliente}</span>
                          </div>
                          <p><strong>Descripción:</strong> {solicitud.descripcionBulto || 'No especificada'}<br />
                            <strong>Peso:</strong> {solicitud.pesoBulto ?? '—'} kg
                            {solicitud.montoAdicional != null && Number(solicitud.montoAdicional) > 0 && (
                              <><br /><strong>Importe adicional:</strong> S/ {Number(solicitud.montoAdicional).toFixed(2)}</>
                            )}
                          </p>
                          {solicitud.respuesta && <p>{solicitud.respuesta}</p>}
                          <p className={solicitud.estado === 'PENDIENTE' ? 'notification-status pending' : 'notification-status'}>
                            Estado: {etiquetaEstadoSolicitudAdmin(solicitud.estado)}
                          </p>
                          {solicitud.estado === 'PENDIENTE' && (
                            <div className="notification-actions">
                              <button type="button" onClick={() => {
                                setComentarioResolucion('');
                                setSolicitudAResolver({ solicitud, aprobar: true });
                              }} style={btnPrimary}>Aprobar</button>
                              <button type="button" onClick={() => {
                                setComentarioResolucion('');
                                setSolicitudAResolver({ solicitud, aprobar: false });
                              }} style={btnLight}>Rechazar</button>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                )}
              </section>
            </div>
          )}

          {/* =========================================
              VISTA 4: LISTA DE ENCOMIENDAS
             ========================================= */}
          {vistaActual === 'lista_encomiendas' && (
            <div>
              <h2 style={{ color: '#1E1E2D', marginBottom: '20px', fontSize: '24px' }}>Historial de Encomiendas</h2>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                <input
                  type="text"
                  value={trackingBuscado}
                  maxLength={13}
                  placeholder="Consultar tracking: PERU-XXXXXXXX"
                  onChange={e => setTrackingBuscado(e.target.value.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase())}
                  style={{ ...inputStyle, flex: 1 }}
                />
                <button type="button" onClick={consultarEncomienda} style={btnSecondary}>Consultar</button>
              </div>
              {errorConsulta && (
                <div style={{ padding: '12px', backgroundColor: '#f4e9e8', color: '#350a06', border: '1px solid #d9c4c1', borderRadius: '6px', marginBottom: '20px' }}>
                  {errorConsulta}
                </div>
              )}
              {encomiendaConsultada && (
                <div style={{ padding: '20px', border: '1px solid #350a06', borderRadius: '8px', marginBottom: '25px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '8px' }}>
                    <h3 style={{ color: '#1E1E2D', margin: 0 }}>Detalle de {encomiendaConsultada.codigoTracking}</h3>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {puede(rol, 'pagar')
                        && encomiendaConsultada.estadoLogistico?.toLowerCase() !== 'pendiente de pago'
                        && encomiendaConsultada.estadoLogistico?.toLowerCase() !== 'cancelado' && (
                          <button
                            type="button"
                            onClick={() => void verComprobanteEncomienda(encomiendaConsultada.codigoTracking)}
                            style={btnPrimary}
                          >
                            Boleta / Factura
                          </button>
                        )}
                      <button type="button" onClick={() => setEncomiendaEtiquetaQr(encomiendaConsultada)} style={btnSecondary}>Etiqueta QR</button>
                      <button type="button" onClick={() => imprimirEncomienda(encomiendaConsultada)} style={btnLight}>Imprimir Guía</button>
                      <button type="button" onClick={() => void cargarCodigoQr(encomiendaConsultada.codigoTracking)} style={btnLight}>Ver QR</button>
                      {puede(rol, 'gestionar_incidencias') && (
                        <button type="button" onClick={() => abrirReporteIncidencia(encomiendaConsultada.codigoTracking)} style={btnLight}>
                          Reportar incidencia
                        </button>
                      )}
                      <button type="button" onClick={limpiarConsulta} style={btnLight}>Limpiar consulta</button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', color: '#3F4254' }}>
                    <div><strong>Estado:</strong> {etiquetaEstadoEncomienda(encomiendaConsultada.estadoLogistico)}</div>
                    <div><strong>Peso:</strong> {encomiendaConsultada.peso} Kg</div>
                    <div><strong>Descripción:</strong> {encomiendaConsultada.descripcion}</div>
                    <div><strong>Tarifa:</strong> S/ {Number(encomiendaConsultada.tarifaBase).toFixed(2)}</div>
                    <div><strong>Remitente:</strong> {encomiendaConsultada.remitente?.nombres} {encomiendaConsultada.remitente?.apellidos}</div>
                    <div><strong>Destinatario:</strong> {encomiendaConsultada.destinatario?.nombres} {encomiendaConsultada.destinatario?.apellidos}</div>
                    {encomiendaConsultada.ruta && <div><strong>Ruta:</strong> {encomiendaConsultada.ruta}</div>}
                    {encomiendaConsultada.direccionDestinatario && <div><strong>Dirección de entrega:</strong> {encomiendaConsultada.direccionDestinatario}</div>}
                    {encomiendaConsultada.fechaViaje && <div><strong>Viaje:</strong> {encomiendaConsultada.fechaViaje}</div>}
                  </div>
                  {Array.isArray(encomiendaConsultada.bultos) && encomiendaConsultada.bultos.length > 0 && (
                    <div style={{ marginTop: '14px', color: '#3F4254' }}>
                      <strong>Bultos registrados:</strong>
                      <ul style={{ margin: '6px 0 0', paddingLeft: '20px' }}>
                        {encomiendaConsultada.bultos.map((bulto: any, index: number) => (
                          <li key={`${encomiendaConsultada.codigoTracking}-bulto-${index}`}>
                            {bulto.original ? 'Original' : 'Adicional'}: {bulto.descripcion || 'Sin descripción'} · {bulto.peso} kg
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              <div
                ref={shipmentTopScrollRef}
                className="shipment-history-scroll shipment-history-scroll--top"
                aria-label="Desplazar historial horizontalmente"
                tabIndex={0}
              >
                <div ref={shipmentTopScrollContentRef} />
              </div>
              <div ref={shipmentBottomScrollRef} className="shipment-history-scroll">
              <table ref={shipmentTableRef} className="shipment-history-table" style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>Tracking</th>
                    <th style={thStyle}>Remitente</th> 
                    <th style={thStyle}>Ruta</th>
                    <th style={thStyle}>Peso</th>
                    <th style={thStyle}>Estado</th>
                    <th style={thStyle}>Operación</th>
                    <th style={thStyle}>Documentos</th>
                  </tr>
                </thead>
                <tbody>
                  {listaEncomiendas.map((enc: any) => (
                    <tr key={enc.codigoTracking} style={trStyle}>
                      <td data-label="Tracking" style={{...tdStyle, fontWeight: 'bold', color: '#350a06'}}>{enc.codigoTracking}</td>
                      
                      <td data-label="Remitente" style={tdStyle}>
                        {enc.remitente ? `${enc.remitente.nombres} ${enc.remitente.apellidos || ''}` : 'Sin datos'}
                      </td>
                      <td data-label="Ruta" style={tdStyle}>{enc.ruta || 'Sin ruta'}</td>
                      
                      <td data-label="Peso" style={tdStyle}>{enc.peso} Kg</td>
                      <td data-label="Estado" className="shipment-status-cell" style={tdStyle}>
                        <span style={{ backgroundColor: '#E8F5E9', color: '#2E7D32', padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}>
                          {etiquetaEstadoEncomienda(enc.estadoLogistico)}
                        </span>
                      </td>
                      <td data-label="Operación" style={tdStyle}>
                        <div className="shipment-actions shipment-actions--operations">
                          {puede(rol, 'pagar') && enc.estadoLogistico?.toLowerCase() === 'pendiente de pago' && (
                            <button type="button" onClick={() => abrirModalPago(enc)} style={{ padding: '6px 12px', backgroundColor: '#350a06', color: '#ffffff', border: '1px solid #350a06', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                              Pagar
                            </button>
                          )}
                          {puede(rol, 'pagar')
                            && enc.estadoLogistico?.toLowerCase() !== 'pendiente de pago'
                            && enc.estadoLogistico?.toLowerCase() !== 'cancelado' && (
                              <button
                                type="button"
                                disabled={comprobanteCargando === enc.codigoTracking}
                                onClick={() => void verComprobanteEncomienda(enc.codigoTracking)}
                                style={{ padding: '6px 10px', backgroundColor: '#FFF0F2', color: '#7B1F2D', border: '1px solid #EBCBD1', borderRadius: '4px', fontSize: '12px', cursor: 'pointer', fontWeight: 600 }}
                              >
                                {comprobanteCargando === enc.codigoTracking ? 'Cargando...' : 'Boleta/Factura'}
                              </button>
                            )}
                          {puede(rol, 'actualizar_estado') && enc.estadoLogistico?.toLowerCase() === 'en tránsito' && (
                            <button
                              type="button"
                              disabled={llegadaConfirmando === enc.codigoTracking}
                              onClick={() => void confirmarLlegada(enc.codigoTracking)}
                              style={{ padding: '6px 12px', backgroundColor: '#E8F5E9', color: '#2E7D32', border: '1px solid #C8E6C9', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                            >
                              {llegadaConfirmando === enc.codigoTracking ? 'Confirmando...' : 'Llegó a agencia destino'}
                            </button>
                          )}
                          {puede(rol, 'actualizar_estado') && (enc.estadoLogistico?.toLowerCase() === 'llegó a agencia de destino'
                            || enc.estadoLogistico?.toLowerCase() === 'disponible para recojo'
                            || enc.estadoLogistico?.toLowerCase() === 'en reparto') && (
                            <>
                              {(enc.estadoLogistico?.toLowerCase() === 'llegó a agencia de destino') && (
                                <>
                                  <button
                                    type="button"
                                    disabled={llegadaConfirmando === enc.codigoTracking}
                                    onClick={() => void actualizarEstadoDestino(enc.codigoTracking, 'disponible-recojo', 'Disponible para recojo')}
                                    style={{ padding: '6px 12px', backgroundColor: '#E8F5E9', color: '#2E7D32', border: '1px solid #C8E6C9', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                                  >
                                    {llegadaConfirmando === enc.codigoTracking ? 'Actualizando...' : 'Disponible para recojo'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={llegadaConfirmando === enc.codigoTracking}
                                    onClick={() => void actualizarEstadoDestino(enc.codigoTracking, 'iniciar-reparto', 'En reparto')}
                                    style={{ padding: '6px 12px', backgroundColor: '#E8F5E9', color: '#2E7D32', border: '1px solid #C8E6C9', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                                  >
                                    {llegadaConfirmando === enc.codigoTracking ? 'Actualizando...' : 'Iniciar reparto'}
                                  </button>
                                </>
                              )}
                              {enc.estadoLogistico?.toLowerCase() === 'disponible para recojo' && (
                                <button
                                  type="button"
                                  disabled={llegadaConfirmando === enc.codigoTracking}
                                  onClick={() => abrirConfirmacionEntrega(enc, 'recojo')}
                                  style={{ padding: '6px 12px', backgroundColor: '#E8F5E9', color: '#2E7D32', border: '1px solid #C8E6C9', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                                >
                                  {llegadaConfirmando === enc.codigoTracking ? 'Confirmando...' : 'Confirmar recojo'}
                                </button>
                              )}
                              {enc.estadoLogistico?.toLowerCase() === 'en reparto' && (
                                <button
                                  type="button"
                                  disabled={llegadaConfirmando === enc.codigoTracking}
                                  onClick={() => abrirConfirmacionEntrega(enc, 'entrega')}
                                  style={{ padding: '6px 12px', backgroundColor: '#E8F5E9', color: '#2E7D32', border: '1px solid #C8E6C9', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                                >
                                  {llegadaConfirmando === enc.codigoTracking ? 'Confirmando...' : 'Confirmar entrega'}
                                </button>
                              )}
                            </>
                          )}
                          {puede(rol, 'asignar_manifiesto') && enc.estadoLogistico?.toLowerCase() === 'en tránsito' && (
                            <button
                              type="button"
                              disabled={retirandoTracking === enc.codigoTracking}
                              onClick={() => void retirarEncomiendaDeManifiesto(enc.codigoTracking)}
                              style={{ padding: '6px 10px', backgroundColor: '#350a06', color: '#ffffff', border: '1px solid #350a06', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                              title="Retirar encomienda del manifiesto y devolver a En origen"
                            >
                              {retirandoTracking === enc.codigoTracking ? 'Retirando...' : 'Retirar de bus'}
                            </button>
                          )}
                          {puede(rol, 'asignar_manifiesto') && (
                          <button
                            type="button"
                            disabled={enc.estadoLogistico?.toLowerCase() !== 'en origen'}
                            onClick={() => abrirAsignacion(enc)}
                            style={{ padding: '6px 12px', backgroundColor: '#F3F6F9', color: enc.estadoLogistico?.toLowerCase() === 'en origen' ? '#3F4254' : '#B5B5C3', border: '1px solid #E4E6EF', borderRadius: '4px', fontSize: '12px', cursor: enc.estadoLogistico?.toLowerCase() === 'en origen' ? 'pointer' : 'not-allowed' }}
                          >
                            Asignar Manifiesto{enc.estadoLogistico?.toLowerCase() !== 'en origen' ? ' 🔒' : ''}
                          </button>
                          )}
                          {puede(rol, 'gestionar_incidencias') && (
                            <button
                              type="button"
                              onClick={() => abrirReporteIncidencia(enc.codigoTracking)}
                              style={{ padding: '6px 10px', backgroundColor: '#FFF4E5', color: '#B26A00', border: '1px solid #FFE0B2', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                              title="Reportar incidencia sobre este envío"
                            >
                              Incidencia
                            </button>
                          )}
                        </div>
                      </td>
                      <td data-label="Documentos" style={tdStyle}>
                        <div className="shipment-actions shipment-actions--documents">
                          {puede(rol, 'ver_historial') && (
                            <button
                              type="button"
                              onClick={() => setEncomiendaEtiquetaQr(enc)}
                              style={{ padding: '6px 10px', backgroundColor: '#FFF0F2', color: '#7B1F2D', border: '1px solid #EBCBD1', borderRadius: '4px', fontSize: '12px', cursor: 'pointer', fontWeight: 600 }}
                              title="Abrir vista imprimible de etiqueta QR"
                            >
                              Etiqueta QR
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => imprimirEncomienda(enc)}
                            style={{ padding: '6px 10px', backgroundColor: '#F3F6F9', color: '#3F4254', border: '1px solid #E4E6EF', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                            title="Imprimir o descargar Guía de Encomienda en PDF"
                          >
                            Imprimir / PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}

          {vistaActual === 'lista_manifiestos' && (
            <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '10px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
              <h2 style={{ color: '#1E1E2D', marginTop: 0 }}>Manifiestos de Carga</h2>
              {puede(rol, 'crear_manifiestos') && (
              <form onSubmit={crearManifiesto} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr) auto', gap: '12px', alignItems: 'end', marginBottom: '30px' }}>
                <div><label style={labelStyle}>N° de bus</label><input required maxLength={20} value={manifiestoForm.numBus} onChange={e => setManifiestoForm({ ...manifiestoForm, numBus: e.target.value })} style={inputStyle} placeholder="BUS-01" /></div>
                <div>
                  <label style={labelStyle}>Ruta</label>
                  <select required value={manifiestoForm.ruta} onChange={e => setManifiestoForm({ ...manifiestoForm, ruta: e.target.value })} style={inputStyle}>
                    <option value="">Seleccione</option>
                    {['Lima-Ica', 'Ica-Lima', 'Lima-Nazca', 'Nazca-Lima', 'Ica-Nazca', 'Nazca-Ica', 'Lima-Pisco', 'Pisco-Lima', 'Ica-Pisco', 'Pisco-Ica'].map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div><label style={labelStyle}>Fecha de viaje</label><input required type="date" value={manifiestoForm.fechaViaje} onChange={e => setManifiestoForm({ ...manifiestoForm, fechaViaje: e.target.value })} style={inputStyle} /></div>
                <div><label style={labelStyle}>Capacidad (Kg)</label><input required type="number" min="1" step="0.01" value={manifiestoForm.capacidadKg} onChange={e => setManifiestoForm({ ...manifiestoForm, capacidadKg: e.target.value })} style={inputStyle} /></div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" style={btnPrimary}>{manifiestoEditando === null ? 'Crear' : 'Guardar cambios'}</button>
                  {manifiestoEditando !== null && (
                    <button type="button" onClick={cancelarEdicionManifiesto} style={btnLight}>Cancelar</button>
                  )}
                </div>
              </form>
              )}
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>N°</th>
                    <th style={thStyle}>Bus</th>
                    <th style={thStyle}>Ruta</th>
                    <th style={thStyle}>Fecha</th>
                    <th style={thStyle}>Carga / Capacidad</th>
                    <th style={thStyle}>Bultos</th>
                    <th style={thStyle}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {listaManifiestos.map((m: any) => (
                    <tr key={m.idManifiesto} style={trStyle}>
                      <td style={{ ...tdStyle, fontWeight: 'bold', color: '#350a06' }}>{m.idManifiesto}</td>
                      <td style={tdStyle}>{m.numBus}</td>
                      <td style={tdStyle}>{m.ruta}</td>
                      <td style={tdStyle}>{m.fechaViaje}</td>
                      <td style={tdStyle}>{Number(m.pesoTotalCarga || 0).toFixed(2)} / {Number(m.capacidadKg || 0).toFixed(2)} Kg</td>
                      <td style={tdStyle}>{m.encomiendas.length}</td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => setManifiestoDetalle(m)}
                            style={btnMini}
                          >
                            Ver bultos ({m.encomiendas.length})
                          </button>
                          {puede(rol, 'crear_manifiestos') && (<>
                          <button type="button" onClick={() => editarManifiesto(m)} style={btnMini}>Editar</button>
                          <button
                            type="button"
                            onClick={() => void eliminarManifiesto(m)}
                            disabled={(m.encomiendas?.length ?? 0) > 0}
                            title={(m.encomiendas?.length ?? 0) > 0 ? 'No se puede eliminar: tiene encomiendas asignadas' : 'Eliminar manifiesto'}
                            style={{ ...btnMini, cursor: (m.encomiendas?.length ?? 0) > 0 ? 'not-allowed' : 'pointer' }}
                          >
                            Eliminar
                          </button>
                          </>)}
                          <button type="button" onClick={() => imprimirManifiesto(m)} style={btnMini}>Imprimir / PDF</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {listaManifiestos.length === 0 && <p style={{ color: '#777' }}>Aún no hay manifiestos. Cree uno con el formulario.</p>}
            </div>
          )}

          {/* =========================================
              VISTA 6: INCIDENCIAS OPERATIVAS
             ========================================= */}
          {vistaActual === 'incidencias' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ color: '#1E1E2D', margin: 0, fontSize: '24px' }}>Gestión de Incidencias</h2>
                  <p style={{ color: '#6B7280', margin: '4px 0 0', fontSize: '13px' }}>
                    Registra percances en almacén, viaje o reparto. Cada reporte y resolución se anota automáticamente en el historial de tracking del envío.
                  </p>
                </div>
                <button type="button" onClick={() => void cargarIncidencias()} style={btnSecondary}>Actualizar</button>
              </div>

              <form onSubmit={reportarIncidencia} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', padding: '20px', backgroundColor: '#F8F9FA', borderRadius: '10px', border: '1px solid #E4E6EF', marginBottom: '25px' }}>
                <div style={{ gridColumn: '1 / -1', fontWeight: 700, color: '#1E1E2D' }}>Reportar nueva incidencia</div>
                <div>
                  <label style={labelStyle}>Código de Tracking</label>
                  <input
                    required
                    maxLength={13}
                    placeholder="PERU-XXXXXXXX"
                    value={incidenciaForm.codigoTracking}
                    onChange={e => setIncidenciaForm({ ...incidenciaForm, codigoTracking: e.target.value.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase() })}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Tipo de problema</label>
                  <select
                    required
                    value={incidenciaForm.tipoProblema}
                    onChange={e => setIncidenciaForm({ ...incidenciaForm, tipoProblema: e.target.value })}
                    style={inputStyle}
                  >
                    <option value="Retraso en ruta">Retraso en ruta</option>
                    <option value="Paquete dañado / observación de embalaje">Paquete dañado / observación de embalaje</option>
                    <option value="Destinatario ausente en reparto">Destinatario ausente en reparto</option>
                    <option value="Dirección incorrecta o inaccesible">Dirección incorrecta o inaccesible</option>
                    <option value="Bulto extraviado o incompleto">Bulto extraviado o incompleto</option>
                    <option value="Falla mecánica de unidad">Falla mecánica de unidad</option>
                    <option value="Otro incidente operativo">Otro incidente operativo</option>
                  </select>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>Descripción detallada del incidente</label>
                  <textarea
                    required
                    rows={3}
                    maxLength={1000}
                    placeholder="Detalla qué ocurrió, ubicación o medidas iniciales tomadas..."
                    value={incidenciaForm.descripcion}
                    onChange={e => setIncidenciaForm({ ...incidenciaForm, descripcion: e.target.value })}
                    style={inputStyle}
                  />
                </div>
                <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" disabled={incidenciaEnviando} style={btnPrimary}>
                    {incidenciaEnviando ? 'Registrando...' : 'Registrar incidencia'}
                  </button>
                </div>
              </form>

              <div className="notification-tabs" role="tablist">
                {(['TODAS', 'ABIERTA', 'RESUELTA'] as const).map(f => {
                  const totalFiltro = f === 'TODAS'
                    ? listaIncidencias.length
                    : listaIncidencias.filter((inc: any) => (inc.estado || 'ABIERTA') === f).length;
                  return (
                    <button
                      key={f}
                      type="button"
                      role="tab"
                      aria-selected={filtroIncidencias === f}
                      className={filtroIncidencias === f ? 'notification-tab active' : 'notification-tab'}
                      onClick={() => setFiltroIncidencias(f)}
                    >
                      {f === 'TODAS' ? 'Todas' : f === 'ABIERTA' ? 'Abiertas' : 'Resueltas'} <span>{totalFiltro}</span>
                    </button>
                  );
                })}
              </div>

              {(() => {
                const filtradas = filtroIncidencias === 'TODAS'
                  ? listaIncidencias
                  : listaIncidencias.filter((inc: any) => (inc.estado || 'ABIERTA') === filtroIncidencias);
                if (filtradas.length === 0) {
                  return <p style={{ color: '#777' }}>No hay incidencias registradas en esta categoría.</p>;
                }
                return (
                  <div className="notification-list">
                    {filtradas.map((inc: any) => {
                      const abierta = (inc.estado || 'ABIERTA') !== 'RESUELTA';
                      return (
                        <article key={inc.idIncidencia} className="notification-card">
                          <div className="notification-card-heading">
                            <div>
                              <strong style={{ fontSize: '14px' }}>#{inc.idIncidencia} · {inc.tipoProblema}</strong>
                              <span style={{ marginLeft: '10px', color: '#350a06', fontWeight: 700 }}>{inc.codigoTracking || 'Sin tracking'}</span>
                              {inc.ruta && <span style={{ marginLeft: '8px', fontSize: '12px' }}>({inc.ruta})</span>}
                            </div>
                            <span style={{
                              backgroundColor: abierta ? '#FFF4E5' : '#E8F5E9',
                              color: abierta ? '#B26A00' : '#2E7D32',
                              padding: '4px 10px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 700,
                            }}>
                              {abierta ? 'ABIERTA' : 'RESUELTA'}
                            </span>
                          </div>
                          <p style={{ marginTop: '8px' }}><strong>Reporte:</strong> {inc.descripcion}</p>
                          <p style={{ fontSize: '12px', color: '#6B7280' }}>
                            Fecha de reporte: {inc.fechaReporte ? new Date(inc.fechaReporte).toLocaleString('es-PE') : '—'}
                            {inc.estadoEncomienda && ` · Estado actual del envío: ${etiquetaEstadoEncomienda(inc.estadoEncomienda)}`}
                          </p>
                          {inc.resolucion && (
                            <div style={{ marginTop: '8px', padding: '10px 12px', backgroundColor: '#F3FAF5', borderRadius: '6px', borderLeft: '3px solid #2E7D32' }}>
                              <strong>Solución aplicada:</strong> {inc.resolucion}
                              {inc.fechaResolucion && (
                                <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '4px' }}>
                                  Resuelta el {new Date(inc.fechaResolucion).toLocaleString('es-PE')}
                                </div>
                              )}
                            </div>
                          )}
                          {abierta && (
                            <div className="notification-actions" style={{ marginTop: '10px' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setResolucionTexto('');
                                  setIncidenciaAResolver(inc);
                                }}
                                style={{ ...btnPrimary, padding: '8px 14px', fontSize: '13px' }}
                              >
                                Marcar como resuelta
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* =========================================
              VISTA 7: PANEL DE ESTADÍSTICAS Y REPORTES
             ========================================= */}
          {vistaActual === 'estadisticas' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ color: '#1E1E2D', margin: 0, fontSize: '24px' }}>Panel de Estadísticas y Reportes</h2>
                  <p style={{ color: '#6B7280', margin: '4px 0 0', fontSize: '13px' }}>
                    Indicadores operativos, facturación electrónica (Boletas y Facturas) y rendimiento por ruta.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => void cargarEstadisticas()} style={btnSecondary}>
                    {estadisticasCargando ? 'Actualizando...' : 'Actualizar'}
                  </button>
                  <button type="button" disabled={!estadisticas} onClick={exportarEstadisticasCsv} style={btnPrimary}>
                    Exportar CSV (Excel)
                  </button>
                </div>
              </div>

              {!estadisticas ? (
                <p style={{ color: '#777' }}>{estadisticasCargando ? 'Cargando indicadores...' : 'No se pudieron cargar las estadísticas.'}</p>
              ) : (
                <div style={{ display: 'grid', gap: '24px' }}>
                  {/* Tarjetas KPI */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                    <div style={{ padding: '18px', borderRadius: '10px', border: '1px solid #E4E6EF', backgroundColor: '#F8FAFC', borderLeft: '4px solid #350a06' }}>
                      <div style={{ fontSize: '12px', color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>Ingresos Totales (c/ IGV)</div>
                      <div style={{ fontSize: '24px', fontWeight: 800, color: '#1E1E2D', marginTop: '6px' }}>
                        S/ {Number(estadisticas.ingresosTotales || 0).toFixed(2)}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '4px' }}>
                        Subtotal: S/ {Number(estadisticas.ingresosSubtotal || 0).toFixed(2)} · IGV: S/ {Number(estadisticas.ingresosIgv || 0).toFixed(2)}
                      </div>
                    </div>

                    <div style={{ padding: '18px', borderRadius: '10px', border: '1px solid #E4E6EF', backgroundColor: '#F8FAFC', borderLeft: '4px solid #102B50' }}>
                      <div style={{ fontSize: '12px', color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>Total Encomiendas</div>
                      <div style={{ fontSize: '24px', fontWeight: 800, color: '#1E1E2D', marginTop: '6px' }}>
                        {estadisticas.totalEncomiendas}
                      </div>
                      <div style={{ fontSize: '12px', color: '#2E7D32', marginTop: '4px' }}>
                        {estadisticas.encomiendasEntregadas} entregadas · {estadisticas.encomiendasEnCurso} en curso · {estadisticas.encomiendasPendientesPago} por pagar
                      </div>
                    </div>

                    <div style={{ padding: '18px', borderRadius: '10px', border: '1px solid #E4E6EF', backgroundColor: '#F8FAFC', borderLeft: '4px solid #2E7D32' }}>
                      <div style={{ fontSize: '12px', color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>Comprobantes Emitidos</div>
                      <div style={{ fontSize: '24px', fontWeight: 800, color: '#1E1E2D', marginTop: '6px' }}>
                        {estadisticas.totalComprobantes}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '4px' }}>
                        Boletas (B001): <strong>{estadisticas.totalBoletas}</strong> · Facturas (F001): <strong>{estadisticas.totalFacturas}</strong>
                      </div>
                    </div>

                    <div style={{ padding: '18px', borderRadius: '10px', border: '1px solid #E4E6EF', backgroundColor: '#F8FAFC', borderLeft: '4px solid #1D4ED8' }}>
                      <div style={{ fontSize: '12px', color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>Carga y Flota</div>
                      <div style={{ fontSize: '24px', fontWeight: 800, color: '#1E1E2D', marginTop: '6px' }}>
                        {Number(estadisticas.pesoTotalTransportadoKg || 0).toFixed(2)} Kg
                      </div>
                      <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '4px' }}>
                        {estadisticas.totalManifiestos} manifiestos · Ocupación media: <strong>{estadisticas.ocupacionPromedioBuses}%</strong>
                      </div>
                    </div>

                    <div style={{ padding: '18px', borderRadius: '10px', border: '1px solid #E4E6EF', backgroundColor: '#F8FAFC', borderLeft: '4px solid #7C3AED' }}>
                      <div style={{ fontSize: '12px', color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>Cartera de Clientes</div>
                      <div style={{ fontSize: '24px', fontWeight: 800, color: '#1E1E2D', marginTop: '6px' }}>
                        {estadisticas.totalClientes}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '4px' }}>
                        Con acceso activo al portal: <strong>{estadisticas.clientesConPortalActivo}</strong>
                      </div>
                    </div>

                    <div style={{ padding: '18px', borderRadius: '10px', border: '1px solid #E4E6EF', backgroundColor: '#F8FAFC', borderLeft: '4px solid #D97706' }}>
                      <div style={{ fontSize: '12px', color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>Atención e Incidencias</div>
                      <div style={{ fontSize: '24px', fontWeight: 800, color: '#1E1E2D', marginTop: '6px' }}>
                        {estadisticas.incidenciasAbiertas} abiertas
                      </div>
                      <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '4px' }}>
                        {estadisticas.incidenciasResueltas} resueltas · {estadisticas.solicitudesPendientes} solicitudes pendientes
                      </div>
                    </div>
                  </div>

                  {/* Rendimiento por Ruta */}
                  <div style={{ padding: '20px', border: '1px solid #E4E6EF', borderRadius: '10px' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '12px', color: '#1E1E2D' }}>Rendimiento e Ingresos por Ruta</h3>
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          <th style={thStyle}>Ruta</th>
                          <th style={thStyle}>Envíos</th>
                          <th style={thStyle}>Peso Total</th>
                          <th style={thStyle}>Subtotal</th>
                          <th style={thStyle}>Total (c/ IGV)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(estadisticas.porRuta || []).map((r: any) => (
                          <tr key={r.ruta} style={trStyle}>
                            <td style={{ ...tdStyle, fontWeight: 700 }}>{r.ruta}</td>
                            <td style={tdStyle}>{r.cantidadEncomiendas}</td>
                            <td style={tdStyle}>{Number(r.pesoTotalKg || 0).toFixed(2)} Kg</td>
                            <td style={tdStyle}>S/ {Number(r.ingresosSubtotal || 0).toFixed(2)}</td>
                            <td style={{ ...tdStyle, fontWeight: 700, color: '#2E7D32' }}>S/ {Number(r.ingresosTotal || 0).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Distribución por Estado Logístico */}
                  <div style={{ padding: '20px', border: '1px solid #E4E6EF', borderRadius: '10px' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '14px', color: '#1E1E2D' }}>Distribución por Estado Logístico</h3>
                    <div style={{ display: 'grid', gap: '10px' }}>
                      {(estadisticas.porEstado || []).map((item: any) => (
                        <div key={item.estado}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                            <strong>{etiquetaEstadoEncomienda(item.estado)}</strong>
                            <span>{item.cantidad} envío(s) ({item.porcentaje}%)</span>
                          </div>
                          <div style={{ height: '8px', backgroundColor: '#f4e9e8', borderRadius: '999px', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(100, item.porcentaje)}%`, height: '100%', backgroundColor: '#350a06', borderRadius: '999px' }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Últimos Comprobantes Emitidos */}
                  {Array.isArray(estadisticas.ultimosComprobantes) && estadisticas.ultimosComprobantes.length > 0 && (
                    <div style={{ padding: '20px', border: '1px solid #E4E6EF', borderRadius: '10px' }}>
                      <h3 style={{ marginTop: 0, marginBottom: '12px', color: '#1E1E2D' }}>Últimos Comprobantes Emitidos</h3>
                      <table style={tableStyle}>
                        <thead>
                          <tr>
                            <th style={thStyle}>Serie / N°</th>
                            <th style={thStyle}>Tipo</th>
                            <th style={thStyle}>Tracking</th>
                            <th style={thStyle}>Cliente</th>
                            <th style={thStyle}>Total</th>
                            <th style={thStyle}>Acciones</th>
                          </tr>
                        </thead>
                        <tbody>
                          {estadisticas.ultimosComprobantes.map((comp: any) => (
                            <tr key={comp.idComprobante || comp.numeroSerie} style={trStyle}>
                              <td style={{ ...tdStyle, fontWeight: 700, fontFamily: 'monospace' }}>{comp.numeroSerie}</td>
                              <td style={tdStyle}>{comp.tipoComprobante}</td>
                              <td style={{ ...tdStyle, color: '#350a06', fontWeight: 600 }}>{comp.codigoTracking}</td>
                              <td style={tdStyle}>{comp.clienteNombre} ({comp.clienteDocumento})</td>
                              <td style={{ ...tdStyle, fontWeight: 700 }}>S/ {Number(comp.montoTotal || 0).toFixed(2)}</td>
                              <td style={tdStyle}>
                                <button
                                  type="button"
                                  onClick={() => setComprobanteVista(comp)}
                                  style={btnMini}
                                >
                                  Ver / Imprimir
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
    {credenciales && (
      <div className="no-print" style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(20, 24, 32, 0.58)', display: 'grid', placeItems: 'center', padding: '20px' }}>
        <section role="dialog" aria-modal="true" style={{ width: '100%', maxWidth: '460px', backgroundColor: 'white', borderRadius: '8px', padding: '26px', boxShadow: '0 16px 48px rgba(0,0,0,0.24)', color: '#3F4254' }}>
          <h2 style={{ color: '#350a06', margin: 0, fontSize: '20px' }}>{credenciales.accion === 'RESTABLECIDO' ? 'Clave restablecida' : 'Acceso al portal generado'}</h2>
          <p style={{ margin: '6px 0 16px', color: '#777' }}>{credenciales.nombre}</p>
          <div style={{ background: '#F8F9FA', border: '1px dashed #350a06', borderRadius: '8px', padding: '16px', display: 'grid', gap: '12px' }}>
            <div><span style={{ color: '#888', fontSize: '12px' }}>Usuario (documento)</span><br /><strong style={{ fontSize: '18px' }}>{credenciales.numDocumento}</strong></div>
            <div><span style={{ color: '#888', fontSize: '12px' }}>Clave temporal</span><br /><strong style={{ fontSize: '22px', letterSpacing: '2px', fontFamily: 'monospace' }}>{credenciales.passwordTemporal}</strong></div>
          </div>
          <p style={{ fontSize: '12px', color: '#B26A00', lineHeight: 1.5 }}>
            Entrégala al cliente en persona. No se volverá a mostrar y deberá cambiarla en su primer ingreso al portal.
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={() => void navigator.clipboard?.writeText(`Usuario: ${credenciales.numDocumento}\nClave temporal: ${credenciales.passwordTemporal}`)} style={btnLight}>Copiar</button>
            <button type="button" onClick={() => setCredenciales(null)} style={{ padding: '10px 14px', backgroundColor: '#350a06', color: '#ffffff', border: 0, borderRadius: '4px', fontWeight: 600, cursor: 'pointer' }}>Listo</button>
          </div>
        </section>
      </div>
    )}
    {encomiendaAAsignar && (
      <div className="no-print" onClick={() => !asignando && setEncomiendaAAsignar(null)} style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(20, 24, 32, 0.58)', display: 'grid', placeItems: 'center', padding: '20px' }}>
        <section role="dialog" aria-modal="true" onClick={event => event.stopPropagation()} style={{ width: '100%', maxWidth: '460px', backgroundColor: 'white', borderRadius: '8px', padding: '26px', boxShadow: '0 16px 48px rgba(0,0,0,0.24)', color: '#3F4254' }}>
          <h2 style={{ color: '#350a06', margin: 0, fontSize: '20px' }}>Asignar a manifiesto</h2>
          <p style={{ margin: '6px 0 16px', color: '#777' }}>Encomienda {encomiendaAAsignar.codigoTracking} · {encomiendaAAsignar.peso} Kg · Ruta: <strong>{encomiendaAAsignar.ruta || 'sin ruta'}</strong></p>
          <label style={labelStyle}>Manifiesto</label>
          <select value={manifiestoElegido} onChange={e => setManifiestoElegido(e.target.value)} style={inputStyle}>
            <option value="">Seleccione un manifiesto</option>
            {manifiestosDeLaRuta.map((m: any) => (
              <option key={m.idManifiesto} value={m.idManifiesto}>
                N° {m.idManifiesto} · {m.numBus} · {m.ruta} · {m.fechaViaje} ({Number(m.pesoTotalCarga || 0).toFixed(0)}/{Number(m.capacidadKg || 0).toFixed(0)} Kg)
              </option>
            ))}
          </select>
          {!encomiendaAAsignar.ruta && <p style={{ fontSize: '12px', color: '#B26A00' }}>Esta encomienda no tiene ruta registrada, por lo que no se puede asignar a un bus.</p>}
          {encomiendaAAsignar.ruta && manifiestosDeLaRuta.length === 0 && <p style={{ fontSize: '12px', color: '#B26A00' }}>No hay buses para {encomiendaAAsignar.ruta}. Cree uno en "Manifiestos de Carga".</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" disabled={asignando} onClick={() => setEncomiendaAAsignar(null)} style={{ padding: '10px 14px', backgroundColor: '#ffffff', color: '#350a06', border: '1px solid #d9c4c1', borderRadius: '4px', cursor: 'pointer' }}>Cancelar</button>
            <button type="button" disabled={asignando || !manifiestoElegido} onClick={asignarAManifiesto} style={{ padding: '10px 14px', backgroundColor: '#350a06', color: '#ffffff', border: 0, borderRadius: '4px', fontWeight: 600, cursor: asignando || !manifiestoElegido ? 'not-allowed' : 'pointer' }}>{asignando ? 'Asignando...' : 'Asignar'}</button>
          </div>
        </section>
      </div>
    )}
    {manifiestoImprimir && (
      <div className="manifiesto-impresion">
        <h1>PeruBus Cargo · Manifiesto de Carga N° {manifiestoImprimir.idManifiesto}</h1>
        <div className="manifiesto-cabecera">
          <span><strong>Bus:</strong> {manifiestoImprimir.numBus}</span>
          <span><strong>Ruta:</strong> {manifiestoImprimir.ruta}</span>
          <span><strong>Fecha de viaje:</strong> {manifiestoImprimir.fechaViaje}</span>
          <span><strong>Capacidad:</strong> {Number(manifiestoImprimir.capacidadKg || 0).toFixed(2)} Kg</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>N°</th>
              <th>Tracking</th>
              <th>Descripción</th>
              <th>Remitente</th>
              <th>Destinatario</th>
              <th>Ruta</th>
              <th>Dirección de Destino</th>
              <th>Peso (Kg)</th>
            </tr>
          </thead>
          <tbody>
            {manifiestoImprimir.encomiendas.map((e: any, i: number) => {
              const encFallback = listaEncomiendas.find((le: any) => le.codigoTracking === e.codigoTracking);
              const rutaDestino = e.ruta || encFallback?.ruta || manifiestoImprimir.ruta || '-';
              const direccionDestino = e.direccionDestinatario || encFallback?.direccionDestinatario || '-';
              return (
                <tr key={e.codigoTracking || i}>
                  <td>{i + 1}</td>
                  <td>{e.codigoTracking}</td>
                  <td>{e.descripcion || '-'}</td>
                  <td>{e.remitente || '-'}</td>
                  <td>{e.destinatario || '-'}</td>
                  <td>{rutaDestino}</td>
                  <td>{direccionDestino}</td>
                  <td>{Number(e.peso || 0).toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="manifiesto-total"><strong>Total de bultos:</strong> {manifiestoImprimir.encomiendas.length} · <strong>Peso total:</strong> {Number(manifiestoImprimir.pesoTotalCarga || 0).toFixed(2)} Kg</p>
      </div>
    )}
    {pagoSeleccionado && (() => {
      const subtotal = Number(pagoSeleccionado.tarifaBase || 0);
      const igv = Math.round((subtotal * 0.18 + Number.EPSILON) * 100) / 100;
      const total = subtotal + igv;
      const docRemitente = pagoSeleccionado.remitente?.numDocumento || '';
      const tieneRuc = docRemitente.length === 11;
      return (
        <div
          className="no-print"
          onClick={() => !pagoProcesando && setPagoSeleccionado(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(20, 24, 32, 0.58)', display: 'grid', placeItems: 'center', padding: '20px' }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="pago-title"
            onClick={event => event.stopPropagation()}
            style={{ width: '100%', maxWidth: '480px', backgroundColor: 'white', borderRadius: '8px', padding: '26px', boxShadow: '0 16px 48px rgba(0,0,0,0.24)', color: '#3F4254' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '16px', marginBottom: '20px' }}>
              <div>
                <h2 id="pago-title" style={{ color: '#1E1E2D', margin: 0, fontSize: '20px' }}>Emitir Comprobante y Registrar Pago</h2>
                <p style={{ margin: '6px 0 0', color: '#777' }}>Encomienda {pagoSeleccionado.codigoTracking}</p>
              </div>
              <button type="button" aria-label="Cerrar" title="Cerrar" disabled={pagoProcesando} onClick={() => setPagoSeleccionado(null)} style={{ border: 0, background: 'transparent', fontSize: '22px', color: '#666', cursor: 'pointer' }}>×</button>
            </div>
            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>Tipo de Comprobante Electrónico</label>
              <select
                value={tipoComprobantePago}
                onChange={e => setTipoComprobantePago(e.target.value as 'BOLETA' | 'FACTURA')}
                style={inputStyle}
              >
                <option value="BOLETA">Boleta de Venta Electrónica (B001)</option>
                <option value="FACTURA" disabled={!tieneRuc}>
                  Factura Electrónica (F001) {!tieneRuc ? '— Requiere RUC de 11 dígitos' : ''}
                </option>
              </select>
            </div>
            <div style={{ display: 'grid', gap: '12px', padding: '16px 0', borderTop: '1px solid #E4E6EF', borderBottom: '1px solid #E4E6EF' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}><span>Cliente ({docRemitente || 'S/D'})</span><strong>{pagoSeleccionado.remitente?.nombres} {pagoSeleccionado.remitente?.apellidos}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Descripción</span><strong>{pagoSeleccionado.descripcion || 'Encomienda'}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Op. Gravada (Subtotal)</span><strong>S/ {subtotal.toFixed(2)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>IGV (18%)</span><strong>S/ {igv.toFixed(2)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', color: '#1E1E2D' }}><strong>Importe Total</strong><strong>S/ {total.toFixed(2)}</strong></div>
            </div>
            <p style={{ fontSize: '12px', color: '#777', lineHeight: 1.5 }}>Se emitirá el comprobante electrónico con serie correlativa y podrás imprimirlo de inmediato.</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
              <button type="button" disabled={pagoProcesando} onClick={() => setPagoSeleccionado(null)} style={{ padding: '10px 14px', backgroundColor: '#ffffff', color: '#350a06', border: '1px solid #d9c4c1', borderRadius: '4px', cursor: pagoProcesando ? 'not-allowed' : 'pointer' }}>Cancelar</button>
              <button type="button" disabled={pagoProcesando} onClick={confirmarPago} style={{ padding: '10px 14px', backgroundColor: '#350a06', color: '#ffffff', border: 0, borderRadius: '4px', fontWeight: 600, cursor: pagoProcesando ? 'wait' : 'pointer' }}>{pagoProcesando ? 'Procesando...' : 'Confirmar pago y emitir'}</button>
            </div>
          </section>
        </div>
      );
    })()}
    {comprobanteVista && (
      <div
        className="no-print"
        onClick={() => setComprobanteVista(null)}
        style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(20, 24, 32, 0.58)', display: 'grid', placeItems: 'center', padding: '20px' }}
      >
        <section
          role="dialog"
          aria-modal="true"
          onClick={event => event.stopPropagation()}
          style={{ width: '100%', maxWidth: '520px', backgroundColor: 'white', borderRadius: '10px', padding: '28px', boxShadow: '0 16px 48px rgba(0,0,0,0.24)', color: '#3F4254' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', borderBottom: '2px solid #350a06', paddingBottom: '14px', marginBottom: '16px' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '18px', color: '#350a06' }}>PERUBUS CARGO S.A.C.</div>
              <div style={{ fontSize: '12px', color: '#6B7280' }}>RUC: 20100070970 · Av. México 333, La Victoria, Lima</div>
            </div>
            <div style={{ border: '1px solid #350a06', borderRadius: '6px', padding: '8px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#350a06' }}>
                {comprobanteVista.tipoComprobante === 'FACTURA' ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA'}
              </div>
              <div style={{ fontSize: '15px', fontWeight: 800, fontFamily: 'monospace', color: '#350a06' }}>
                {comprobanteVista.numeroSerie}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '8px', fontSize: '13px', marginBottom: '16px' }}>
            <div><strong>Cliente / Razón Social:</strong> {comprobanteVista.clienteNombre || 'Cliente'}</div>
            <div><strong>{comprobanteVista.tipoComprobante === 'FACTURA' ? 'RUC' : 'DNI / Doc.'}:</strong> {comprobanteVista.clienteDocumento || '—'}</div>
            <div><strong>Fecha de emisión:</strong> {comprobanteVista.fechaEmision ? new Date(comprobanteVista.fechaEmision).toLocaleString('es-PE') : new Date().toLocaleDateString('es-PE')}</div>
            <div><strong>Código de Tracking:</strong> {comprobanteVista.codigoTracking} · <strong>Ruta:</strong> {comprobanteVista.ruta || '—'}</div>
            {comprobanteVista.destinatarioNombre && <div><strong>Destinatario:</strong> {comprobanteVista.destinatarioNombre}</div>}
          </div>

          <div style={{ padding: '12px', backgroundColor: '#F8F9FA', borderRadius: '8px', border: '1px solid #E4E6EF', marginBottom: '16px', fontSize: '13px' }}>
            <div style={{ fontWeight: 700, marginBottom: '6px', color: '#350a06' }}>Detalle del servicio</div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Servicio de transporte de encomienda: {comprobanteVista.descripcionEncomienda || 'Carga general'} ({comprobanteVista.pesoTotal ?? '—'} Kg)</span>
              <strong>S/ {Number(comprobanteVista.montoSubtotal || 0).toFixed(2)}</strong>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '6px', borderTop: '1px solid #E4E6EF', paddingTop: '12px', fontSize: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Op. Gravada (Subtotal)</span><strong>S/ {Number(comprobanteVista.montoSubtotal || 0).toFixed(2)}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>IGV (18%)</span><strong>S/ {Number(comprobanteVista.montoIgv || 0).toFixed(2)}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', color: '#350a06', marginTop: '4px' }}>
              <strong>IMPORTE TOTAL</strong>
              <strong>S/ {Number(comprobanteVista.montoTotal || 0).toFixed(2)}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" onClick={() => setComprobanteVista(null)} style={btnLight}>Cerrar</button>
            <button type="button" onClick={() => imprimirComprobantePago(comprobanteVista)} style={btnPrimary}>Imprimir / Descargar PDF</button>
          </div>
        </section>
      </div>
    )}
    {mostrarModalQr && qrEncomiendaUrl && (
      <div
        className="qr-modal-backdrop no-print"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setMostrarModalQr(false);
        }}
      >
        <section className="qr-modal" role="dialog" aria-modal="true" aria-label={`Código QR de ${qrEncomiendaTracking}`}>
          <div className="qr-modal-header">
            <div>
              <span>Código de seguimiento</span>
              <h2>{qrEncomiendaTracking}</h2>
            </div>
            <button type="button" aria-label="Cerrar código QR" onClick={() => setMostrarModalQr(false)}>×</button>
          </div>
          <img src={qrEncomiendaUrl} alt={`Código QR de tracking ${qrEncomiendaTracking}`} />
        </section>
      </div>
    )}
    {encomiendaEtiquetaQr && (
      <EtiquetaQrModal
        encomienda={encomiendaEtiquetaQr}
        onCerrar={() => setEncomiendaEtiquetaQr(null)}
      />
    )}
    {incidenciaAResolver && (
      <ConfirmacionModal
        titulo={`Resolver incidencia #${incidenciaAResolver.idIncidencia}`}
        mensaje={`¿Marcar como resuelta la incidencia de "${incidenciaAResolver.tipoProblema}" correspondiente al envío ${incidenciaAResolver.codigoTracking}?`}
        textoConfirmar="Confirmar solución"
        procesando={confirmacionProcesando}
        onCancelar={() => setIncidenciaAResolver(null)}
        onConfirmar={() => void confirmarResolverIncidencia()}
      >
        <label className="confirmation-comment">
          Acción tomada / solución aplicada (obligatorio)
          <textarea
            maxLength={1000}
            required
            value={resolucionTexto}
            onChange={e => setResolucionTexto(e.target.value)}
            rows={3}
            placeholder="Ej: Se reprogramó la entrega con el destinatario y se verificó el estado del paquete..."
          />
        </label>
      </ConfirmacionModal>
    )}
    {(comprobanteImprimir || comprobanteVista) && (() => {
      const comp = comprobanteImprimir || comprobanteVista;
      if (!comp) return null;
      return (
        <div className="comprobante-impresion">
          <div className="comprobante-cabecera-doc">
            <div className="comprobante-empresa">
              <h1>PERUBUS CARGO S.A.C.</h1>
              <p><strong>RUC:</strong> 20100070970</p>
              <p><strong>Dirección Fiscal:</strong> Av. México 333, La Victoria — Lima, Perú</p>
              <p><strong>Servicio:</strong> Transporte Interprovincial de Carga y Encomiendas (Lima · Pisco · Ica · Nazca)</p>
            </div>
            <div className="comprobante-recuadro-sunat">
              <div className="ruc">R.U.C. 20100070970</div>
              <div className="tipo">
                {comp.tipoComprobante === 'FACTURA' ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA'}
              </div>
              <div className="serie">{comp.numeroSerie}</div>
            </div>
          </div>

          <div className="comprobante-grid-datos">
            <div><strong>Señor(es) / Razón Social:</strong> {comp.clienteNombre || 'Cliente'}</div>
            <div><strong>Fecha de Emisión:</strong> {comp.fechaEmision ? new Date(comp.fechaEmision).toLocaleString('es-PE') : new Date().toLocaleDateString('es-PE')}</div>
            <div><strong>{comp.tipoComprobante === 'FACTURA' ? 'RUC del Cliente' : 'DNI / Documento'}:</strong> {comp.clienteDocumento || '—'}</div>
            <div><strong>Moneda / Condición:</strong> SOLES (PEN) · CONTADO</div>
            <div><strong>Código de Tracking:</strong> {comp.codigoTracking}</div>
            <div><strong>Ruta de Envío:</strong> {comp.ruta || '—'}</div>
            {comp.destinatarioNombre && (
              <div style={{ gridColumn: '1 / -1' }}><strong>Destinatario consignado:</strong> {comp.destinatarioNombre}</div>
            )}
          </div>

          <table className="comprobante-tabla">
            <thead>
              <tr>
                <th>Cant.</th>
                <th>Unidad</th>
                <th>Código</th>
                <th>Descripción del Servicio</th>
                <th>Peso</th>
                <th>Valor Unit.</th>
                <th>Importe</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1</td>
                <td>ZZ (Servicio)</td>
                <td>{comp.codigoTracking}</td>
                <td>Servicio de transporte de encomienda: {comp.descripcionEncomienda || 'Carga general'} ({comp.ruta || 'Ruta interprovincial'})</td>
                <td>{Number(comp.pesoTotal || 0).toFixed(2)} Kg</td>
                <td>S/ {Number(comp.montoSubtotal || 0).toFixed(2)}</td>
                <td>S/ {Number(comp.montoSubtotal || 0).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <div className="comprobante-totales">
            <div><span>Op. Gravada (Subtotal):</span><strong>S/ {Number(comp.montoSubtotal || 0).toFixed(2)}</strong></div>
            <div><span>I.G.V. (18%):</span><strong>S/ {Number(comp.montoIgv || 0).toFixed(2)}</strong></div>
            <div className="total-final"><span>IMPORTE TOTAL:</span><strong>S/ {Number(comp.montoTotal || 0).toFixed(2)}</strong></div>
          </div>

          <p className="ticket-pie" style={{ marginTop: '18px' }}>
            Representación impresa de la {comp.tipoComprobante === 'FACTURA' ? 'Factura Electrónica' : 'Boleta de Venta Electrónica'}. Conserve este documento y su código de tracking ({comp.codigoTracking}) para el seguimiento y entrega de su encomienda.
          </p>
        </div>
      );
    })()}
    {entregaAConfirmar && (() => {
      const { encomienda, tipo } = entregaAConfirmar;
      const destNombre = `${encomienda.destinatario?.nombres || ''} ${encomienda.destinatario?.apellidos || ''}`.trim() || 'No especificado';
      const destDoc = encomienda.destinatario?.numDocumento || 'Sin documento';
      return (
        <div
          className="no-print"
          onClick={() => !llegadaConfirmando && setEntregaAConfirmar(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(20, 24, 32, 0.58)', display: 'grid', placeItems: 'center', padding: '20px' }}
        >
          <section
            role="dialog"
            aria-modal="true"
            onClick={e => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '480px', backgroundColor: 'white', borderRadius: '10px', padding: '26px', boxShadow: '0 16px 48px rgba(0,0,0,0.24)', color: '#3F4254' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '16px', marginBottom: '16px' }}>
              <div>
                <h2 style={{ color: '#1E1E2D', margin: 0, fontSize: '20px' }}>
                  Verificar DNI para {tipo === 'recojo' ? 'Recojo en Agencia' : 'Entrega a Domicilio'}
                </h2>
                <p style={{ margin: '6px 0 0', color: '#777', fontSize: '13px' }}>
                  Encomienda <strong>{encomienda.codigoTracking}</strong> · {encomienda.descripcion || 'Carga'} ({encomienda.peso} Kg)
                </p>
              </div>
              <button type="button" disabled={!!llegadaConfirmando} onClick={() => setEntregaAConfirmar(null)} style={{ border: 0, background: 'transparent', fontSize: '22px', color: '#666', cursor: 'pointer' }}>×</button>
            </div>

            <div style={{ padding: '12px 14px', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E4E6EF', marginBottom: '16px', fontSize: '13px' }}>
              <div><span style={{ color: '#6B7280' }}>Destinatario titular registrado:</span></div>
              <div style={{ fontWeight: 700, color: '#1E1E2D', marginTop: '2px' }}>{destNombre} — Doc: {destDoc}</div>
            </div>

            <form onSubmit={ejecutarConfirmarEntrega} style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={labelStyle}>DNI (8 dígitos) o RUC (11 dígitos) de quien recibe</label>
                <input
                  required
                  maxLength={11}
                  placeholder="Ingresa el DNI o RUC físico presentado"
                  value={dniReceptor}
                  onChange={e => void manejarDniEntrega(e.target.value, encomienda)}
                  style={inputStyle}
                />
                {avisoDniEntrega && (
                  <div style={{
                    marginTop: '6px',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 600,
                    backgroundColor: avisoDniEntrega.ok ? '#E8F5E9' : '#FFF4E5',
                    color: avisoDniEntrega.ok ? '#2E7D32' : '#B26A00',
                  }}>
                    {avisoDniEntrega.texto}
                  </div>
                )}
              </div>

              <div>
                <label style={labelStyle}>Nombre completo de quien recibe</label>
                <input
                  required
                  maxLength={120}
                  placeholder="Nombres y apellidos del receptor"
                  value={nombreReceptor}
                  onChange={e => setNombreReceptor(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" disabled={!!llegadaConfirmando} onClick={() => setEntregaAConfirmar(null)} style={btnLight}>
                  Cancelar
                </button>
                <button type="submit" disabled={!!llegadaConfirmando} style={btnPrimary}>
                  {llegadaConfirmando ? 'Confirmando...' : `Confirmar ${tipo === 'recojo' ? 'recojo' : 'entrega'}`}
                </button>
              </div>
            </form>
          </section>
        </div>
      );
    })()}
    {manifiestoDetalle && (
      <div
        className="no-print"
        onClick={() => !retirandoTracking && setManifiestoDetalle(null)}
        style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(20, 24, 32, 0.58)', display: 'grid', placeItems: 'center', padding: '20px' }}
      >
        <section
          role="dialog"
          aria-modal="true"
          onClick={e => e.stopPropagation()}
          style={{ width: '100%', maxWidth: '680px', maxHeight: '85vh', overflowY: 'auto', backgroundColor: 'white', borderRadius: '10px', padding: '26px', boxShadow: '0 16px 48px rgba(0,0,0,0.24)', color: '#3F4254' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '16px', marginBottom: '16px' }}>
            <div>
              <h2 style={{ color: '#1E1E2D', margin: 0, fontSize: '20px' }}>
                Manifiesto N° {manifiestoDetalle.idManifiesto} · Bus {manifiestoDetalle.numBus}
              </h2>
              <p style={{ margin: '6px 0 0', color: '#777', fontSize: '13px' }}>
                Ruta: <strong>{manifiestoDetalle.ruta}</strong> · Fecha: {manifiestoDetalle.fechaViaje} · Carga: <strong>{Number(manifiestoDetalle.pesoTotalCarga || 0).toFixed(2)} / {Number(manifiestoDetalle.capacidadKg || 0).toFixed(2)} Kg</strong>
              </p>
            </div>
            <button type="button" onClick={() => setManifiestoDetalle(null)} style={{ border: 0, background: 'transparent', fontSize: '22px', color: '#666', cursor: 'pointer' }}>×</button>
          </div>

          {(!manifiestoDetalle.encomiendas || manifiestoDetalle.encomiendas.length === 0) ? (
            <p style={{ color: '#777' }}>Este manifiesto no tiene encomiendas asignadas actualmente.</p>
          ) : (
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={thStyle}>Tracking</th>
                  <th style={thStyle}>Descripción</th>
                  <th style={thStyle}>Destinatario</th>
                  <th style={thStyle}>Peso</th>
                  <th style={thStyle}>Estado</th>
                  <th style={thStyle}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {manifiestoDetalle.encomiendas.map((item: any) => {
                  const enTransito = (item.estadoLogistico || '').toLowerCase() === 'en tránsito';
                  return (
                    <tr key={item.codigoTracking} style={trStyle}>
                      <td style={{ ...tdStyle, fontWeight: 700, color: '#350a06' }}>{item.codigoTracking}</td>
                      <td style={tdStyle}>{item.descripcion || '—'}</td>
                      <td style={tdStyle}>{item.destinatario || '—'}</td>
                      <td style={tdStyle}>{Number(item.peso || 0).toFixed(2)} Kg</td>
                      <td style={tdStyle}>{etiquetaEstadoEncomienda(item.estadoLogistico)}</td>
                      <td style={tdStyle}>
                        {puede(rol, 'asignar_manifiesto') && enTransito ? (
                          <button
                            type="button"
                            disabled={retirandoTracking === item.codigoTracking}
                            onClick={() => void retirarEncomiendaDeManifiesto(item.codigoTracking, manifiestoDetalle.idManifiesto)}
                            style={{ padding: '6px 10px', backgroundColor: '#350a06', color: '#ffffff', border: '1px solid #350a06', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                          >
                            {retirandoTracking === item.codigoTracking ? 'Retirando...' : 'Retirar del bus'}
                          </button>
                        ) : (
                          <span style={{ fontSize: '12px', color: '#888' }}>Ya recepcionado</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
            <button type="button" onClick={() => setManifiestoDetalle(null)} style={btnSecondary}>Cerrar</button>
          </div>
        </section>
      </div>
    )}
    {confirmarEdicionManifiesto && (
      <ConfirmacionModal
        titulo="Confirmar cambios del manifiesto"
        mensaje={`¿Guardar los cambios del manifiesto N° ${manifiestoEditando}? Se validarán la ruta y la capacidad frente a las encomiendas asignadas.`}
        textoConfirmar="Guardar cambios"
        procesando={confirmacionProcesando}
        onCancelar={() => setConfirmarEdicionManifiesto(false)}
        onConfirmar={() => void guardarEdicionManifiesto()}
      />
    )}
    {manifiestoAEliminar && (
      <ConfirmacionModal
        titulo="Eliminar manifiesto"
        mensaje={`¿Eliminar el manifiesto N° ${manifiestoAEliminar.idManifiesto} del bus ${manifiestoAEliminar.numBus}? Esta acción no se puede deshacer.`}
        textoConfirmar="Eliminar manifiesto"
        peligro
        procesando={confirmacionProcesando}
        onCancelar={() => setManifiestoAEliminar(null)}
        onConfirmar={() => void confirmarEliminarManifiesto()}
      />
    )}
    {solicitudAResolver && (
      <ConfirmacionModal
        titulo={solicitudAResolver.aprobar ? 'Aprobar solicitud del cliente' : 'Rechazar solicitud del cliente'}
        mensaje={`${solicitudAResolver.aprobar ? '¿Confirmas la aprobación' : '¿Confirmas el rechazo'} de la solicitud de ${solicitudAResolver.solicitud.tipo === 'CANCELACION' ? 'cancelación' : solicitudAResolver.solicitud.tipo === 'CAMBIO_DIRECCION' ? 'cambio de dirección' : 'bulto adicional'} para la encomienda ${solicitudAResolver.solicitud.codigoTracking}?`}
        textoConfirmar={solicitudAResolver.aprobar ? 'Aprobar solicitud' : 'Rechazar solicitud'}
        peligro={!solicitudAResolver.aprobar}
        procesando={confirmacionProcesando}
        onCancelar={() => setSolicitudAResolver(null)}
        onConfirmar={() => void resolverSolicitud()}
      >
        <label className="confirmation-comment">
          {solicitudAResolver.aprobar ? 'Comentario para el cliente (opcional)' : 'Motivo del rechazo (obligatorio)'}
          <textarea
            maxLength={500}
            required={!solicitudAResolver.aprobar}
            value={comentarioResolucion}
            onChange={(event) => setComentarioResolucion(event.target.value)}
            rows={3}
          />
        </label>
      </ConfirmacionModal>
    )}
    {!manifiestoImprimir && !comprobanteImprimir && !comprobanteVista && !encomiendaEtiquetaQr && (encomiendaImprimir || encomiendaConsultada || resumenRegistrado) && (() => {
      const reporte = encomiendaImprimir || (vistaActual === 'lista_encomiendas' ? encomiendaConsultada : (resumenRegistrado || encomiendaConsultada));
      if (!reporte) return null;

      const remitenteNombre = typeof reporte.remitente === 'object' && reporte.remitente !== null
        ? `${reporte.remitente.nombres || ''} ${reporte.remitente.apellidos || ''}`.trim()
        : (reporte.remitente || 'No especificado');

      const remitenteDoc = typeof reporte.remitente === 'object' && reporte.remitente?.numDocumento
        ? ` (${reporte.remitente.numDocumento})`
        : '';

      const destinatarioNombre = typeof reporte.destinatario === 'object' && reporte.destinatario !== null
        ? `${reporte.destinatario.nombres || ''} ${reporte.destinatario.apellidos || ''}`.trim()
        : (reporte.destinatario || 'No especificado');

      const destinatarioDoc = typeof reporte.destinatario === 'object' && reporte.destinatario?.numDocumento
        ? ` (${reporte.destinatario.numDocumento})`
        : '';

      return (
        <div className="ticket-impresion">
          <h1>PeruBus Cargo</h1>
          <p className="ticket-titulo">COMPROBANTE DE ENCOMIENDA</p>
          <div className="ticket-linea" />
          <p><strong>Tracking:</strong> {reporte.codigoTracking}</p>
          {qrEncomiendaUrl && qrEncomiendaTracking === reporte.codigoTracking && (
            <div className="ticket-qr">
              <img src={qrEncomiendaUrl} alt={`Código QR de ${reporte.codigoTracking}`} />
              <span>{reporte.codigoTracking}</span>
            </div>
          )}
          <p><strong>Estado:</strong> {etiquetaEstadoEncomienda(reporte.estadoLogistico)}</p>
          <p><strong>Fecha de emisión:</strong> {new Date().toLocaleDateString('es-PE')}</p>
          <div className="ticket-linea" />
          <p><strong>Remitente:</strong> {remitenteNombre}{remitenteDoc}</p>
          <p><strong>Destinatario:</strong> {destinatarioNombre}{destinatarioDoc}</p>
          {reporte.ruta && <p><strong>Ruta:</strong> {reporte.ruta}</p>}
          {reporte.direccionDestinatario && <p><strong>Dirección de entrega:</strong> {reporte.direccionDestinatario}</p>}
          {reporte.numeroBus && <p><strong>Bus asignado:</strong> {reporte.numeroBus}</p>}
          {reporte.fechaViaje && <p><strong>Fecha de viaje:</strong> {reporte.fechaViaje}</p>}
          <div className="ticket-linea" />
          <p><strong>Bultos del envío:</strong></p>
          <ul className="ticket-bultos">
            {(Array.isArray(reporte.bultos) && reporte.bultos.length > 0
              ? reporte.bultos
              : [{ descripcion: reporte.descripcion || 'Sin descripción', peso: reporte.peso, original: true }]
            ).map((bulto: any, index: number) => (
              <li key={`${reporte.codigoTracking}-ticket-bulto-${index}`}>
                {bulto.original ? 'Original' : `Adicional ${index}`} — {bulto.descripcion || 'Sin descripción'} · {bulto.peso} kg
              </li>
            ))}
          </ul>
          <p><strong>Peso total:</strong> {reporte.peso} Kg</p>
          <p style={{ fontSize: '13px', marginTop: '6px' }}><strong>Tarifa:</strong> S/ {Number(reporte.tarifaBase || 0).toFixed(2)}</p>
          <div className="ticket-linea" />
          <p className="ticket-pie">Conserve este comprobante para consultar el estado de su encomienda.</p>
        </div>
      );
    })()}
    </>
  );
}

function etiquetaEstadoSolicitudAdmin(estado: string) {
  switch (estado) {
    case 'PENDIENTE':
      return 'Pendiente de revisión';
    case 'PENDIENTE_PAGO':
      return 'Aprobado · pendiente de pago adicional';
    case 'APLICADA':
      return 'Agregado automáticamente antes del pago';
    case 'APROBADA':
      return 'Aprobada y registrada';
    case 'RECHAZADA':
      return 'Rechazada';
    default:
      return estado;
  }
}

// === ESTILOS REUTILIZABLES (Diseño Clean) ===
const obtenerEstiloMenu = (activo: boolean) => ({
  padding: '12px 15px', backgroundColor: activo ? '#F8E8EB' : 'transparent', color: activo ? '#7B1F2D' : '#61434B', border: 'none', textAlign: 'left' as const, cursor: 'pointer', borderRadius: '6px', fontSize: '14px', transition: '0.2s', fontWeight: activo ? '600' : '400'
});
const ETIQUETAS_CUENTA: Record<string, { texto: string; fondo: string; color: string }> = {
  SIN_CUENTA: { texto: 'Sin cuenta', fondo: '#F3F6F9', color: '#6B7280' },
  CLAVE_TEMPORAL: { texto: 'Clave temporal', fondo: '#FFF4E5', color: '#B26A00' },
  ACTIVA: { texto: 'Activa', fondo: '#E8F5E9', color: '#2E7D32' },
  BLOQUEADA: { texto: 'Bloqueada', fondo: '#f4e9e8', color: '#350a06' },
};
const btnMini = { padding: '6px 12px', backgroundColor: '#350a06', color: '#ffffff', border: '1px solid #350a06', borderRadius: '4px', fontSize: '12px', cursor: 'pointer', fontWeight: '600' };
const badgeCuenta = (estado?: string) => {
  const e = ETIQUETAS_CUENTA[estado || 'SIN_CUENTA'] || ETIQUETAS_CUENTA.SIN_CUENTA;
  return <span style={{ backgroundColor: e.fondo, color: e.color, padding: '4px 8px', borderRadius: '4px', fontSize: '12px', whiteSpace: 'nowrap' }}>{e.texto}</span>;
};
const labelStyle = { display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#3F4254' };
const inputStyle = { width: '100%', padding: '12px 15px', border: '1px solid #E4E6EF', borderRadius: '6px', boxSizing: 'border-box' as const, fontSize: '14px', backgroundColor: '#ffffff', color: '#3F4254', outline: 'none', transition: 'border-color 0.15s ease-in-out' };
const btnPrimary = { padding: '14px', backgroundColor: '#350a06', color: '#ffffff', border: '1px solid #350a06', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '15px', transition: 'background-color 0.2s, color 0.2s, border-color 0.2s' };
const btnSecondary = { padding: '12px 20px', backgroundColor: '#350a06', color: '#ffffff', border: '1px solid #350a06', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', transition: 'background-color 0.2s, color 0.2s, border-color 0.2s' };
const btnLight = { padding: '12px 20px', backgroundColor: '#ffffff', color: '#350a06', border: '1px solid #d9c4c1', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', transition: 'background-color 0.2s, color 0.2s, border-color 0.2s' };
const tableStyle = { width: '100%', borderCollapse: 'collapse' as const, marginTop: '10px' };
const thStyle = { textAlign: 'left' as const, padding: '15px', backgroundColor: '#F8F9FA', color: '#B5B5C3', fontSize: '12px', textTransform: 'uppercase' as const, letterSpacing: '1px', borderBottom: '1px solid #E4E6EF' };
const tdStyle = { padding: '15px', borderBottom: '1px dashed #E4E6EF', color: '#3F4254', fontSize: '14px' };
const trStyle = { transition: 'background-color 0.2s' };