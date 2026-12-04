
CREATE TABLE IF NOT EXISTS notificaciones (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    tipo ENUM(
        'amistad',
        'comentario',
        'reaccion',
        'logro',
        'objetivo',
        'sistema'
    ) NOT NULL,
    titulo VARCHAR(150) NOT NULL,
    mensaje TEXT NOT NULL,
    enlace VARCHAR(255) DEFAULT NULL,
    leida BOOLEAN DEFAULT FALSE,
    fecha_lectura DATETIME DEFAULT NULL,
    fecha_registro TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    KEY fk_notificaciones_usuario (usuario_id),
    KEY idx_notificaciones_leida (usuario_id, leida),

    CONSTRAINT fk_notificaciones_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
