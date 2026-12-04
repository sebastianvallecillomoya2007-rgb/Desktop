
CREATE TABLE IF NOT EXISTS historial_actividad (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,

    tipo_actividad ENUM(
        'registro',
        'inicio_sesion',
        'juego_agregado',
        'juego_eliminado',
        'sesion_juego',
        'logro_desbloqueado',
        'comentario',
        'resena',
        'amistad',
        'grupo',
        'objetivo',
        'otro'
    ) NOT NULL,

    descripcion TEXT NOT NULL,
    entidad VARCHAR(100) DEFAULT NULL,
    entidad_id INT DEFAULT NULL,
    datos_adicionales JSON DEFAULT NULL,

    fecha_actividad TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    KEY fk_historial_usuario (usuario_id),
    KEY idx_historial_tipo (tipo_actividad),
    KEY idx_historial_fecha (fecha_actividad),
    KEY idx_historial_entidad (entidad, entidad_id),

    CONSTRAINT fk_historial_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
