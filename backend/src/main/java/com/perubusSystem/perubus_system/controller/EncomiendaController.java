package com.perubusSystem.perubus_system.controller;

import com.perubusSystem.perubus_system.seguridad.RequiereRol;
import com.perubusSystem.perubus_system.seguridad.Rol;
import com.perubusSystem.perubus_system.model.Cliente;
import com.perubusSystem.perubus_system.model.Encomienda;
import com.perubusSystem.perubus_system.repository.EncomiendaRepository;
import com.perubusSystem.perubus_system.repository.BultoEncomiendaRepository;
import com.perubusSystem.perubus_system.service.EncomiendaService;
import com.perubusSystem.perubus_system.dto.ClienteResumen;
import com.perubusSystem.perubus_system.dto.BultoEncomiendaRespuesta;
import com.perubusSystem.perubus_system.dto.ConfirmacionEntregaSolicitud;
import com.perubusSystem.perubus_system.dto.EncomiendaConsulta;
import com.perubusSystem.perubus_system.service.CodigoQrService;
import com.google.zxing.WriterException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.NoSuchElementException;
import java.util.Locale;
import java.util.Map;
import java.util.ArrayList;
import java.util.List;
import java.io.IOException;
import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api/encomiendas")
@CrossOrigin(origins = "${app.frontend-origin}", allowCredentials = "true")
public class EncomiendaController {

    @Autowired
    private EncomiendaRepository encomiendaRepository;

    @Autowired
    private EncomiendaService encomiendaService;

    @Autowired
    private CodigoQrService codigoQrService;

    @Autowired
    private BultoEncomiendaRepository bultoRepository;

    // ==========================================
    // CUS-02: COTIZAR ENVÍO
    // ==========================================
    @RequiereRol(Rol.AGENTE)
    @PostMapping("/cotizar")
    public ResponseEntity<?> cotizarEnvio(@RequestBody Map<String, Object> datosCotizacion) {
        try {
            Double peso = Double.valueOf(datosCotizacion.get("peso").toString());
            // Ahora el frontend también debe enviarnos origen y destino
            String origen = datosCotizacion.get("origen").toString();
            String destino = datosCotizacion.get("destino").toString();

            double costoEstimado = encomiendaService.calcularCotizacion(origen, destino, peso);
            return ResponseEntity.ok(Map.of("costoEstimado", costoEstimado));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error en la cotización: " + e.getMessage());
        }
    }

    // ==========================================
    // CUS-01: REGISTRAR ENCOMIENDA
    // ==========================================
    @RequiereRol(Rol.AGENTE)
    @PostMapping("/registrar")
    public ResponseEntity<?> registrarEncomienda(@RequestBody Encomienda encomienda) {
        try {
            // Toda la lógica pesada ahora vive en el Service
            Encomienda encomiendaGuardada = encomiendaService.registrarEncomienda(encomienda);
            return ResponseEntity.ok(encomiendaGuardada);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ==========================================
    // CONSULTAS (Get)
    // ==========================================
    @RequiereRol({ Rol.AGENTE, Rol.OPERARIO })
    @GetMapping
    public ResponseEntity<?> listarEncomiendas() {
        return ResponseEntity.ok(encomiendaRepository.findAll().stream()
                .map(this::convertirAConsulta)
                .toList());
    }

    @GetMapping("/buscar/{codigoTracking}")
    public ResponseEntity<?> consultarEncomienda(@PathVariable String codigoTracking) {
        String trackingNormalizado = codigoTracking == null
                ? ""
                : codigoTracking.trim().toUpperCase(Locale.ROOT);

        if (!trackingNormalizado.matches("PERU-[A-Z0-9]{8}")) {
            return ResponseEntity.badRequest().body("El código de tracking no tiene un formato válido.");
        }

        return encomiendaRepository.findByCodigoTracking(trackingNormalizado)
                .map(encomienda -> ResponseEntity.ok(convertirAConsulta(encomienda)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @RequiereRol({ Rol.AGENTE, Rol.OPERARIO })
    @GetMapping("/{codigoTracking}/qr")
    public ResponseEntity<?> generarCodigoQr(@PathVariable String codigoTracking) {
        final String tracking;
        try {
            tracking = CodigoQrService.normalizarTracking(codigoTracking);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", e.getMessage()));
        }

        if (encomiendaRepository.findByCodigoTracking(tracking).isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "No se encontró la encomienda."));
        }

        try {
            byte[] imagen = codigoQrService.generarCodigoQr(tracking);
            return ResponseEntity.ok()
                    .contentType(MediaType.IMAGE_PNG)
                    .header(HttpHeaders.CACHE_CONTROL, "no-store")
                    .body(imagen);
        } catch (WriterException | IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("mensaje", "No se pudo generar el código QR."));
        }
    }

    @RequiereRol(Rol.AGENTE)
    @PostMapping("/{codigoTracking}/simular-pago")
    public ResponseEntity<?> simularPago(
            @PathVariable String codigoTracking,
            @RequestBody(required = false) Map<String, String> datos) {
        try {
            String tipoSolicitado = datos == null ? null : datos.get("tipoComprobante");
            var comprobante = encomiendaService.simularPago(
                    codigoTracking.trim().toUpperCase(Locale.ROOT),
                    tipoSolicitado);
            var respuestaComprobante = com.perubusSystem.perubus_system.dto.ComprobanteRespuesta.desde(comprobante);
            return ResponseEntity.ok(Map.of(
                    "codigoTracking", comprobante.getEncomienda().getCodigoTracking(),
                    "estadoLogistico", comprobante.getEncomienda().getEstadoLogistico(),
                    "estadoPago", comprobante.getEstadoPago(),
                    "tipoComprobante", respuestaComprobante.tipoComprobante(),
                    "numeroSerie", respuestaComprobante.numeroSerie(),
                    "subtotal", comprobante.getMontoSubtotal(),
                    "igv", comprobante.getMontoIgv(),
                    "total", comprobante.getMontoTotal(),
                    "fechaEmision", respuestaComprobante.fechaEmision(),
                    "fechaPago", comprobante.getFechaPago()));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", e.getMessage()));
        }
    }

    @RequiereRol(Rol.OPERARIO)
    @PostMapping("/{codigoTracking}/confirmar-llegada")
    public ResponseEntity<?> confirmarLlegada(
            @PathVariable String codigoTracking,
            HttpSession session) {
        Object usuarioId = session.getAttribute("idUsuario");
        if (!(usuarioId instanceof Long id)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("mensaje", "Inicia sesión como personal para confirmar la llegada."));
        }
        try {
            Encomienda encomienda = encomiendaService.confirmarLlegada(
                    codigoTracking.trim().toUpperCase(Locale.ROOT), id);
            return ResponseEntity.ok(Map.of(
                    "codigoTracking", encomienda.getCodigoTracking(),
                    "estadoLogistico", encomienda.getEstadoLogistico()));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", e.getMessage()));
        }
    }

    @RequiereRol(Rol.OPERARIO)
    @PostMapping("/{codigoTracking}/disponible-recojo")
    public ResponseEntity<?> marcarDisponibleParaRecojo(
            @PathVariable String codigoTracking,
            HttpSession session) {
        Object usuarioId = session.getAttribute("idUsuario");
        if (!(usuarioId instanceof Long id)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("mensaje", "Inicia sesión como personal para actualizar el estado."));
        }
        try {
            Encomienda encomienda = encomiendaService.marcarDisponibleParaRecojo(
                    codigoTracking.trim().toUpperCase(Locale.ROOT), id);
            return ResponseEntity.ok(Map.of(
                    "codigoTracking", encomienda.getCodigoTracking(),
                    "estadoLogistico", encomienda.getEstadoLogistico()));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", e.getMessage()));
        }
    }

    @RequiereRol(Rol.OPERARIO)
    @PostMapping("/{codigoTracking}/iniciar-reparto")
    public ResponseEntity<?> iniciarReparto(
            @PathVariable String codigoTracking,
            HttpSession session) {
        Object usuarioId = session.getAttribute("idUsuario");
        if (!(usuarioId instanceof Long id)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("mensaje", "Inicia sesión como personal para actualizar el estado."));
        }
        try {
            Encomienda encomienda = encomiendaService.iniciarReparto(
                    codigoTracking.trim().toUpperCase(Locale.ROOT), id);
            return ResponseEntity.ok(Map.of(
                    "codigoTracking", encomienda.getCodigoTracking(),
                    "estadoLogistico", encomienda.getEstadoLogistico()));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", e.getMessage()));
        }
    }

    @RequiereRol(Rol.OPERARIO)
    @PostMapping("/{codigoTracking}/confirmar-entrega")
    public ResponseEntity<?> confirmarEntrega(
            @PathVariable String codigoTracking,
            @RequestBody ConfirmacionEntregaSolicitud solicitud,
            HttpSession session) {
        Object usuarioId = session.getAttribute("idUsuario");
        if (!(usuarioId instanceof Long id)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("mensaje", "Inicia sesión como personal para confirmar la entrega."));
        }
        try {
            if (solicitud == null || solicitud.dniReceptor() == null || solicitud.dniReceptor().isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("mensaje", "El DNI o RUC de la persona que recibe es obligatorio para verificar la entrega."));
            }
            Encomienda encomienda = encomiendaService.confirmarEntrega(
                    codigoTracking.trim().toUpperCase(Locale.ROOT),
                    id,
                    solicitud.recibidoPor(),
                    solicitud.dniReceptor());
            return ResponseEntity.ok(Map.of(
                    "codigoTracking", encomienda.getCodigoTracking(),
                    "estadoLogistico", encomienda.getEstadoLogistico()));
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", e.getMessage()));
        }
    }

    // Métodos DTO privados (Estos se quedan aquí porque son para transformar la
    // salida del endpoint)
    private EncomiendaConsulta convertirAConsulta(Encomienda encomienda) {
        String fechaViaje = encomienda.getManifiesto() == null || encomienda.getManifiesto().getFechaViaje() == null
                ? null
                : encomienda.getManifiesto().getFechaViaje().toString();
        String numeroBus = encomienda.getManifiesto() == null ? null : encomienda.getManifiesto().getNumBus();

        return new EncomiendaConsulta(
                encomienda.getCodigoTracking(),
                encomienda.getPeso(),
                encomienda.getEstadoLogistico(),
                encomienda.getDescripcion(),
                encomienda.getTarifaBase(),
                convertirCliente(encomienda.getRemitente()),
                convertirCliente(encomienda.getDestinatario()),
                encomienda.getRuta(),
                encomienda.getDireccionDestinatario(),
                fechaViaje,
                numeroBus,
                convertirBultos(encomienda));
    }

    private List<BultoEncomiendaRespuesta> convertirBultos(Encomienda encomienda) {
        Double pesoOriginal = encomienda.getPesoOriginal() == null
                ? encomienda.getPeso()
                : encomienda.getPesoOriginal();
        List<BultoEncomiendaRespuesta> bultos = new ArrayList<>();
        bultos.add(new BultoEncomiendaRespuesta(encomienda.getDescripcion(), pesoOriginal, true));
        bultos.addAll(bultoRepository
                .findByEncomienda_IdEncomiendaOrderByFechaRegistroAsc(encomienda.getIdEncomienda())
                .stream()
                .map(bulto -> new BultoEncomiendaRespuesta(bulto.getDescripcion(), bulto.getPeso(), false))
                .toList());
        return bultos;
    }

    private ClienteResumen convertirCliente(Cliente cliente) {
        if (cliente == null)
            return null;
        return new ClienteResumen(
                cliente.getNombres(), cliente.getApellidos(),
                cliente.getNumDocumento(), cliente.getTelefono(), cliente.getCorreo());
    }
}