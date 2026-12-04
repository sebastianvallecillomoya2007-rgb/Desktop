
CREATE TABLE IF NOT EXISTS miembros_grupos (
    id INT NOT NULL AUTO_INCREMENT,
    grupo_id INT NOT NULL,
    usuario_id INT NOT NULL,
    rol ENUM('administrador', 'moderador', 'miembro')
        DEFAULT 'miembro',
    estado ENUM('pendiente', 'activo', 'expulsado')
        DEFAULT 'activo',
    fecha_union TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    UNIQUE KEY uk_grupo_usuario (grupo_id, usuario_id),

    KEY fk_miembros_usuario (usuario_id),

    CONSTRAINT fk_miembros_grupo
        FOREIGN KEY (grupo_id)
        REFERENCES grupos (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_miembros_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
