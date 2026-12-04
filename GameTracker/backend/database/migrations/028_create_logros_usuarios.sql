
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
