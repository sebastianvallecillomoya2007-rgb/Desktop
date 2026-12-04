
CREATE TABLE IF NOT EXISTS comentarios_publicaciones (
    id INT NOT NULL AUTO_INCREMENT,
    publicacion_id INT NOT NULL,
    usuario_id INT NOT NULL,
    comentario_padre_id INT DEFAULT NULL,
    contenido TEXT NOT NULL,
    fecha_publicacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    KEY fk_comentarios_publicacion (publicacion_id),
    KEY fk_comentarios_pub_usuario (usuario_id),
    KEY fk_comentarios_pub_padre (comentario_padre_id),

    CONSTRAINT fk_comentarios_publicacion
        FOREIGN KEY (publicacion_id)
        REFERENCES publicaciones_grupos (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_comentarios_pub_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_comentarios_pub_padre
        FOREIGN KEY (comentario_padre_id)
        REFERENCES comentarios_publicaciones (id)
        ON DELETE CASCADE

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
