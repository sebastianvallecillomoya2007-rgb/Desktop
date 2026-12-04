
CREATE TABLE IF NOT EXISTS bloqueos_usuarios (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    usuario_bloqueado_id INT NOT NULL,
    motivo VARCHAR(255) DEFAULT NULL,
    fecha_bloqueo TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    UNIQUE KEY uk_bloqueo_usuario (
        usuario_id,
        usuario_bloqueado_id
    ),

    KEY fk_bloqueos_usuario_bloqueado (
        usuario_bloqueado_id
    ),

    CONSTRAINT fk_bloqueos_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_bloqueos_usuario_bloqueado
        FOREIGN KEY (usuario_bloqueado_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT chk_bloqueo_diferente
        CHECK (usuario_id <> usuario_bloqueado_id)

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
