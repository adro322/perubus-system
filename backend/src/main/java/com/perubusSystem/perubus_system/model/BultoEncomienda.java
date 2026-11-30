package com.perubusSystem.perubus_system.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "bulto_encomienda")
@Getter
@Setter
public class BultoEncomienda {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idBulto;

    @ManyToOne(optional = false)
    @JoinColumn(name = "idEncomienda", nullable = false)
    private Encomienda encomienda;

    @Column(length = 250, nullable = false)
    private String descripcion;

    @JdbcTypeCode(SqlTypes.NUMERIC)
    @Column(nullable = false, precision = 10, scale = 2)
    private Double peso;

    @Column(nullable = false)
    private LocalDateTime fechaRegistro;

    @PrePersist
    private void asignarFechaRegistro() {
        if (fechaRegistro == null) {
            fechaRegistro = LocalDateTime.now();
        }
    }
}
