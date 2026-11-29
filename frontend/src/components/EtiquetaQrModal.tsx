import { useEffect, useState } from 'react';
import axios from 'axios';
import { etiquetaEstadoEncomienda } from './estadoEncomienda';
import './EtiquetaQrModal.css';

interface EtiquetaQrModalProps {
  encomienda: any;
  onCerrar: () => void;
}

export default function EtiquetaQrModal({ encomienda, onCerrar }: EtiquetaQrModalProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [cargando, setCargando] = useState<boolean>(true);
  const [errorQr, setErrorQr] = useState<string>('');

  const tracking = encomienda?.codigoTracking || '';

  useEffect(() => {
    if (!tracking) return;
    let urlGenerada = '';
    let cancelado = false;

    const obtenerQr = async () => {
      setCargando(true);
      setErrorQr('');
      try {
        const res = await axios.get(
          `http://localhost:8080/api/encomiendas/${encodeURIComponent(tracking)}/qr`,
          { responseType: 'blob', withCredentials: true }
        );
        if (cancelado) return;
        urlGenerada = URL.createObjectURL(res.data);
        setQrUrl(urlGenerada);
      } catch (error: any) {
        if (cancelado) return;
        setErrorQr(
          error?.response?.status === 403
            ? 'Tu rol no tiene permiso para visualizar el código QR.'
            : error?.response?.data?.mensaje || 'No se pudo cargar el código QR de la encomienda.'
        );
      } finally {
        if (!cancelado) setCargando(false);
      }
    };

    void obtenerQr();

    return () => {
      cancelado = true;
      if (urlGenerada) URL.revokeObjectURL(urlGenerada);
    };
  }, [tracking]);

  if (!encomienda) return null;

  const remitenteNombre =
    typeof encomienda.remitente === 'object' && encomienda.remitente !== null
      ? `${encomienda.remitente.nombres || ''} ${encomienda.remitente.apellidos || ''}`.trim()
      : encomienda.remitente || 'No especificado';

  const remitenteDoc =
    typeof encomienda.remitente === 'object' && encomienda.remitente?.numDocumento
      ? encomienda.remitente.numDocumento
      : '—';

  const destinatarioNombre =
    typeof encomienda.destinatario === 'object' && encomienda.destinatario !== null
      ? `${encomienda.destinatario.nombres || ''} ${encomienda.destinatario.apellidos || ''}`.trim()
      : encomienda.destinatario || 'No especificado';

  const destinatarioDoc =
    typeof encomienda.destinatario === 'object' && encomienda.destinatario?.numDocumento
      ? encomienda.destinatario.numDocumento
      : '—';

  const destinatarioTel =
    typeof encomienda.destinatario === 'object' && encomienda.destinatario?.telefono
      ? encomienda.destinatario.telefono
      : '';

  const bultos =
    Array.isArray(encomienda.bultos) && encomienda.bultos.length > 0
      ? encomienda.bultos
      : [{ descripcion: encomienda.descripcion || 'Carga general', peso: encomienda.peso, original: true }];

  const [origen, destino] = (encomienda.ruta || '').includes('-')
    ? encomienda.ruta.split('-')
    : [encomienda.ruta || 'ORIGEN', 'DESTINO'];

  const handleImprimir = () => {
    document.body.classList.add('imprimiendo-etiqueta-qr');
    const limpiar = () => {
      document.body.classList.remove('imprimiendo-etiqueta-qr');
      window.removeEventListener('afterprint', limpiar);
    };
    window.addEventListener('afterprint', limpiar);
    setTimeout(() => window.print(), 120);
  };

  const renderContenidoEtiqueta = () => (
    <div className="etiqueta-ticket-card">
      <div className="etiqueta-header">
        <div>
          <span className="etiqueta-marca">PERUBUS CARGO</span>
          <span className="etiqueta-subtitulo">ETIQUETA DE ENCOMIENDA</span>
        </div>
        <div className="etiqueta-ruta-badge">
          <span>{origen.trim().toUpperCase()}</span>
          <span className="etiqueta-flecha">➔</span>
          <span>{destino.trim().toUpperCase()}</span>
        </div>
      </div>

      <div className="etiqueta-qr-box">
        {cargando && <div className="etiqueta-qr-estado">Generando QR...</div>}
        {!cargando && errorQr && <div className="etiqueta-qr-error">{errorQr}</div>}
        {!cargando && !errorQr && qrUrl && (
          <img src={qrUrl} alt={`Código QR ${tracking}`} className="etiqueta-qr-img" />
        )}
        <div className="etiqueta-tracking-code">{tracking}</div>
        <div className="etiqueta-estado-pill">
          {etiquetaEstadoEncomienda(encomienda.estadoLogistico)}
        </div>
      </div>

      <div className="etiqueta-seccion">
        <div className="etiqueta-fila">
          <span className="etiqueta-label">DESTINATARIO:</span>
          <strong className="etiqueta-valor-destacado">{destinatarioNombre}</strong>
        </div>
        <div className="etiqueta-fila-doble">
          <div>
            <span className="etiqueta-label">DOC:</span> <strong>{destinatarioDoc}</strong>
          </div>
          {destinatarioTel && (
            <div>
              <span className="etiqueta-label">TEL:</span> <strong>{destinatarioTel}</strong>
            </div>
          )}
        </div>
        {encomienda.direccionDestinatario && (
          <div className="etiqueta-fila">
            <span className="etiqueta-label">ENTREGA:</span>
            <span>{encomienda.direccionDestinatario}</span>
          </div>
        )}
      </div>

      <div className="etiqueta-seccion">
        <div className="etiqueta-fila">
          <span className="etiqueta-label">REMITENTE:</span>
          <span>{remitenteNombre} ({remitenteDoc})</span>
        </div>
        <div className="etiqueta-fila-doble">
          <div>
            <span className="etiqueta-label">BULTOS:</span> <strong>{bultos.length}</strong>
          </div>
          <div>
            <span className="etiqueta-label">PESO TOTAL:</span>{' '}
            <strong>{Number(encomienda.peso || 0).toFixed(2)} Kg</strong>
          </div>
        </div>
        <div className="etiqueta-fila">
          <span className="etiqueta-label">CONTENIDO:</span>
          <span>{encomienda.descripcion || 'Carga general'}</span>
        </div>
        {(encomienda.numeroBus || encomienda.fechaViaje) && (
          <div className="etiqueta-fila-doble">
            {encomienda.numeroBus && (
              <div>
                <span className="etiqueta-label">BUS:</span> <strong>{encomienda.numeroBus}</strong>
              </div>
            )}
            {encomienda.fechaViaje && (
              <div>
                <span className="etiqueta-label">VIAJE:</span> <strong>{encomienda.fechaViaje}</strong>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="etiqueta-footer">
        <span>Emitido: {new Date().toLocaleDateString('es-PE')}</span>
        <span>Pegar en lugar visible del paquete</span>
      </div>
    </div>
  );

  return (
    <>
      <div
        className="etiqueta-modal-backdrop no-print"
        role="presentation"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onCerrar();
        }}
      >
        <section
          className="etiqueta-modal-contenedor"
          role="dialog"
          aria-modal="true"
          aria-label={`Etiqueta QR ${tracking}`}
        >
          <div className="etiqueta-modal-topbar">
            <div>
              <span className="etiqueta-modal-kicker">Vista previa de etiqueta</span>
              <h3>Ticket QR · {tracking}</h3>
            </div>
            <button
              type="button"
              className="etiqueta-modal-cerrar"
              aria-label="Cerrar vista previa"
              onClick={onCerrar}
            >
              ×
            </button>
          </div>

          <div className="etiqueta-modal-preview">{renderContenidoEtiqueta()}</div>

          <div className="etiqueta-modal-acciones">
            <button type="button" className="btn-etiqueta-secundario" onClick={onCerrar}>
              Cerrar
            </button>
            <button
              type="button"
              className="btn-etiqueta-imprimir"
              disabled={cargando || !!errorQr}
              onClick={handleImprimir}
            >
              Imprimir Etiqueta
            </button>
          </div>
        </section>
      </div>

      {/* Copia dedicada exclusivamente a la impresión */}
      <div className="etiqueta-qr-impresion" aria-hidden="true">
        {renderContenidoEtiqueta()}
      </div>
    </>
  );
}
