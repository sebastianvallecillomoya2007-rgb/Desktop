
CREATE TABLE IF NOT EXISTS reportes (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_reporta_id INT NOT NULL,
    usuario_reportado_id INT DEFAULT NULL,
    administrador_id INT DEFAULT NULL,

    tipo_contenido ENUM(
        'usuario',
        'comentario',
        'publicacion',
        'grupo'
    ) NOT NULL,

    contenido_id INT DEFAULT NULL,

    motivo ENUM(
        'spam',
        'acoso',
        'contenido_inapropiado',
        'suplantacion',
        'otro'
    ) NOT NULL,

    descripcion TEXT DEFAULT NULL,

    estado ENUM(
        'pendiente',
        'en_revision',
        'resuelto',
        'rechazado'
    ) DEFAULT 'pendiente',

    resolucion TEXT DEFAULT NULL,
    fecha_reporte TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_resolucion DATETIME DEFAULT NULL,

    PRIMARY KEY (id),

    KEY fk_reportes_usuario (usuario_reporta_id),
    KEY fk_reportes_reportado (usuario_reportado_id),
    KEY fk_reportes_admin (administrador_id),
    KEY idx_reportes_estado (estado),

    CONSTRAINT fk_reportes_usuario
        FOREIGN KEY (usuario_reporta_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_reportes_reportado
        FOREIGN KEY (usuario_reportado_id)
        REFERENCES usuarios (id)
        ON DELETE SET NULL,

    CONSTRAINT fk_reportes_admin
        FOREIGN KEY (administrador_id)
        REFERENCES usuarios (id)
        ON DELETE SET NULL

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
