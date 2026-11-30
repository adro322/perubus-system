package com.perubusSystem.perubus_system.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "encomienda")
@Getter
@Setter
public class Encomienda {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idEncomienda;

    @Column(length = 50, unique = true, nullable = false)
    private String codigoTracking;

    @JdbcTypeCode(SqlTypes.NUMERIC)
    @Column(precision = 10, scale = 2, nullable = false)
    private Double peso;

    @JdbcTypeCode(SqlTypes.NUMERIC)
    @Column(name = "peso_original", precision = 10, scale = 2)
    private Double pesoOriginal;

    @Column(name = "estado", columnDefinition = "TEXT", nullable = false)
    private String estadoLogistico;

    // --- NUEVOS CAMPOS ---
    @Column(columnDefinition = "TEXT")
    private String descripcion;

    @JdbcTypeCode(SqlTypes.NUMERIC)
    @Column(precision = 10, scale = 2, nullable = false)
    private Double tarifaBase;

    @Column(length = 50)
    private String ruta;

    @Column(name = "direccion_destinatario", columnDefinition = "TEXT")
    private String direccionDestinatario;

    @Column(name = "fecha_registro")
    private LocalDateTime fechaRegistro;

    // --- NUEVAS RELACIONES DE CLIENTE ---
    @ManyToOne
    @JoinColumn(name = "idRemitente", nullable = false)
    private Cliente remitente;

    @ManyToOne
    @JoinColumn(name = "idDestinatario", nullable = false)
    private Cliente destinatario;

    @ManyToOne
    @JoinColumn(name = "idUsuario", nullable = false)
    private Usuario usuario;

    // Este NO lleva nullable = false porque al registrar la caja aún no hay bus
    @ManyToOne
    @JoinColumn(name = "idManifiesto")
    private Manifiesto manifiesto;

    @PrePersist
    private void asignarFechaRegistro() {
        if (fechaRegistro == null) {
            fechaRegistro = LocalDateTime.now();
        }
        if (pesoOriginal == null) {
            pesoOriginal = peso;
        }
    }

    public Encomienda() {
    }
}