CREATE TABLE IF NOT EXISTS bibliotecas (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    videojuego_id INT NOT NULL,
    estado_id INT NOT NULL,
    fecha_agregado TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_inicio DATE DEFAULT NULL,
    fecha_finalizacion DATE DEFAULT NULL,
    horas_totales DECIMAL(8,2) DEFAULT 0.00,
    favorito TINYINT(1) DEFAULT 0,

    PRIMARY KEY (id),
    UNIQUE KEY usuario_id (usuario_id, videojuego_id),
    KEY fk_biblioteca_videojuego (videojuego_id),
    KEY fk_biblioteca_estado (estado_id),

    CONSTRAINT fk_biblioteca_estado
        FOREIGN KEY (estado_id)
        REFERENCES estados_juego (id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_biblioteca_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_biblioteca_videojuego
        FOREIGN KEY (videojuego_id)
        REFERENCES videojuegos (id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;