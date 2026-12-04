
CREATE TABLE IF NOT EXISTS estadisticas (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    total_horas DECIMAL(10,2) DEFAULT 0.00,
    total_juegos INT DEFAULT 0,
    juegos_completados INT DEFAULT 0,
    juegos_abandonados INT DEFAULT 0,
    logros_desbloqueados INT DEFAULT 0,
    fecha_actualizacion TIMESTAMP NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uk_estadisticas_usuario (usuario_id),
    KEY fk_estadisticas_usuario (usuario_id),

    CONSTRAINT fk_estadisticas_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
