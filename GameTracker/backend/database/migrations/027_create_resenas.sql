
CREATE TABLE IF NOT EXISTS resenas (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    videojuego_id INT NOT NULL,
    calificacion DECIMAL(3,1) NOT NULL,
    titulo VARCHAR(200) DEFAULT NULL,
    contenido TEXT NOT NULL,
    horas_jugadas DECIMAL(10,2) DEFAULT 0.00,
    fecha_publicacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    UNIQUE KEY uk_resena_usuario_juego (
        usuario_id,
        videojuego_id
    ),

    KEY fk_resenas_videojuego (videojuego_id),

    CONSTRAINT fk_resenas_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_resenas_videojuego
        FOREIGN KEY (videojuego_id)
        REFERENCES videojuegos (id)
        ON DELETE CASCADE,

    CONSTRAINT chk_resena_calificacion
        CHECK (calificacion >= 0 AND calificacion <= 10),

    CONSTRAINT chk_resena_horas
        CHECK (horas_jugadas >= 0)

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
