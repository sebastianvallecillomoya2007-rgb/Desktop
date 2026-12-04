
CREATE TABLE IF NOT EXISTS solicitudes_amistad (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_envia_id INT NOT NULL,
    usuario_recibe_id INT NOT NULL,

    estado ENUM(
        'pendiente',
        'aceptada',
        'rechazada',
        'cancelada'
    ) DEFAULT 'pendiente',

    fecha_envio TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_respuesta DATETIME DEFAULT NULL,

    PRIMARY KEY (id),

    UNIQUE KEY uk_solicitud_amistad (
        usuario_envia_id,
        usuario_recibe_id
    ),

    KEY fk_solicitud_recibe (usuario_recibe_id),
    KEY idx_solicitudes_estado (estado),

    CONSTRAINT fk_solicitud_envia
        FOREIGN KEY (usuario_envia_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_solicitud_recibe
        FOREIGN KEY (usuario_recibe_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT chk_solicitud_diferente
        CHECK (usuario_envia_id <> usuario_recibe_id)

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
