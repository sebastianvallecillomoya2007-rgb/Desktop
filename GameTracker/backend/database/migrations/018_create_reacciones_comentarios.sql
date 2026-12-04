
CREATE TABLE IF NOT EXISTS reacciones_comentarios (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    comentario_id INT NOT NULL,
    tipo_reaccion ENUM('me_gusta', 'me_encanta', 'interesante')
        DEFAULT 'me_gusta',
    fecha_registro TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    UNIQUE KEY uk_usuario_comentario (usuario_id, comentario_id),

    KEY fk_reacciones_usuario (usuario_id),
    KEY fk_reacciones_comentario (comentario_id),

    CONSTRAINT fk_reacciones_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_reacciones_comentario
        FOREIGN KEY (comentario_id)
        REFERENCES comentarios (id)
        ON DELETE CASCADE

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
