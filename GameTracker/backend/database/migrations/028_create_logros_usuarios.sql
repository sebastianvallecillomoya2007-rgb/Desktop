
CREATE TABLE IF NOT EXISTS logros (
    id INT NOT NULL AUTO_INCREMENT,
    categoria_id INT DEFAULT NULL,
    nombre VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
    descripcion TEXT COLLATE utf8mb4_unicode_ci DEFAULT NULL,

    PRIMARY KEY (id),
    KEY fk_logros_categoria (categoria_id),

    CONSTRAINT fk_logros_categoria
        FOREIGN KEY (categoria_id)
        REFERENCES categorias_logros (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS logros_usuarios (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    logro_id INT NOT NULL,
    fecha_desbloqueo DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observaciones TEXT DEFAULT NULL,

    PRIMARY KEY (id),

    UNIQUE KEY uk_usuario_logro (
        usuario_id,
        logro_id
    ),

    KEY fk_logros_usuario_logro (logro_id),

    CONSTRAINT fk_logros_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_logros_usuario_logro
        FOREIGN KEY (logro_id)
        REFERENCES logros (id)
        ON DELETE CASCADE

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
