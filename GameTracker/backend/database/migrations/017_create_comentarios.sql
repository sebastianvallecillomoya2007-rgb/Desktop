
CREATE TABLE IF NOT EXISTS comentarios (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    videojuego_id INT DEFAULT NULL,
    publicacion_id INT DEFAULT NULL,
    comentario_padre_id INT DEFAULT NULL,
    contenido TEXT NOT NULL,
    fecha_publicacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_comentario TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    KEY fk_comentarios_usuario (usuario_id),
    KEY fk_comentarios_videojuego (videojuego_id),
    KEY fk_comentarios_padre (comentario_padre_id),
    KEY idx_comentarios_publicacion (publicacion_id),

    CONSTRAINT fk_comentarios_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_comentarios_videojuego
        FOREIGN KEY (videojuego_id)
        REFERENCES videojuegos (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_comentarios_padre
        FOREIGN KEY (comentario_padre_id)
        REFERENCES comentarios (id)
        ON DELETE CASCADE

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
