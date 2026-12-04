
CREATE TABLE IF NOT EXISTS publicaciones_grupos (
    id INT NOT NULL AUTO_INCREMENT,
    grupo_id INT NOT NULL,
    usuario_id INT NOT NULL,
    titulo VARCHAR(200) NOT NULL,
    contenido TEXT NOT NULL,
    tipo ENUM('discusion', 'anuncio', 'pregunta', 'compartir')
        DEFAULT 'discusion',
    fecha_publicacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    KEY fk_publicaciones_grupo (grupo_id),
    KEY fk_publicaciones_usuario (usuario_id),

    CONSTRAINT fk_publicaciones_grupo
        FOREIGN KEY (grupo_id)
        REFERENCES grupos (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_publicaciones_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
