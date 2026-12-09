CREATE TABLE IF NOT EXISTS amistades (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    amigo_id INT NOT NULL,
    estado ENUM('pendiente', 'aceptada', 'rechazada')
        NOT NULL DEFAULT 'pendiente',
    fecha_solicitud TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_respuesta DATETIME DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_amistad_usuarios (usuario_id, amigo_id),
    KEY idx_amistades_amigo_estado (amigo_id, estado),
    CONSTRAINT fk_amistad_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT fk_amistad_amigo
        FOREIGN KEY (amigo_id) REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT chk_amistad_no_autoreferencia
        CHECK (usuario_id <> amigo_id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS publicaciones (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    contenido TEXT NOT NULL,
    imagen_url VARCHAR(500) DEFAULT NULL,
    privacidad ENUM('publica', 'amigos', 'privada')
        NOT NULL DEFAULT 'publica',
    fecha_publicacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_edicion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_publicaciones_usuario_fecha (usuario_id, fecha_publicacion),
    CONSTRAINT fk_publicacion_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS grupo_usuarios (
    id INT NOT NULL AUTO_INCREMENT,
    grupo_id INT NOT NULL,
    usuario_id INT NOT NULL,
    rol ENUM('administrador', 'moderador', 'miembro')
        NOT NULL DEFAULT 'miembro',
    fecha_union TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_grupo_usuarios_usuario (grupo_id, usuario_id),
    KEY idx_grupo_usuarios_usuario (usuario_id),
    CONSTRAINT fk_grupo_usuarios_grupo
        FOREIGN KEY (grupo_id) REFERENCES grupos (id) ON DELETE CASCADE,
    CONSTRAINT fk_grupo_usuarios_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reacciones (
    id INT NOT NULL AUTO_INCREMENT,
    publicacion_id INT NOT NULL,
    usuario_id INT NOT NULL,
    tipo ENUM('me_gusta', 'me_encanta', 'divertido', 'impresionante')
        NOT NULL,
    fecha_reaccion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_reaccion_publicacion_usuario (publicacion_id, usuario_id),
    KEY idx_reacciones_usuario (usuario_id),
    CONSTRAINT fk_reaccion_publicacion
        FOREIGN KEY (publicacion_id) REFERENCES publicaciones (id) ON DELETE CASCADE,
    CONSTRAINT fk_reaccion_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bloqueos_usuarios (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    usuario_bloqueado_id INT NOT NULL,
    motivo VARCHAR(255) DEFAULT NULL,
    fecha_bloqueo TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_bloqueo_usuario (usuario_id, usuario_bloqueado_id),
    KEY idx_bloqueado (usuario_bloqueado_id),
    CONSTRAINT fk_bloqueo_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT fk_bloqueo_bloqueado
        FOREIGN KEY (usuario_bloqueado_id) REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT chk_bloqueo_no_autoreferencia
        CHECK (usuario_id <> usuario_bloqueado_id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reportes (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_reporta_id INT NOT NULL,
    usuario_reportado_id INT DEFAULT NULL,
    administrador_id INT DEFAULT NULL,
    tipo_contenido ENUM('usuario', 'comentario', 'publicacion', 'grupo') NOT NULL,
    contenido_id INT DEFAULT NULL,
    motivo ENUM(
        'spam',
        'acoso',
        'contenido_inapropiado',
        'suplantacion',
        'otro'
    ) NOT NULL,
    descripcion TEXT DEFAULT NULL,
    estado ENUM('pendiente', 'en_revision', 'resuelto', 'rechazado')
        NOT NULL DEFAULT 'pendiente',
    resolucion TEXT DEFAULT NULL,
    fecha_reporte TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_resolucion DATETIME DEFAULT NULL,
    PRIMARY KEY (id),
    KEY idx_reportes_estado_fecha (estado, fecha_reporte),
    KEY idx_reportes_objetivo (tipo_contenido, contenido_id),
    CONSTRAINT fk_reporte_autor
        FOREIGN KEY (usuario_reporta_id) REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT fk_reporte_usuario_objetivo
        FOREIGN KEY (usuario_reportado_id) REFERENCES usuarios (id) ON DELETE SET NULL,
    CONSTRAINT fk_reporte_admin
        FOREIGN KEY (administrador_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS grupo_publicaciones_links (
    grupo_id INT NOT NULL,
    publicacion_id INT NOT NULL,
    PRIMARY KEY (grupo_id, publicacion_id),
    UNIQUE KEY uk_grupo_publicacion (publicacion_id),
    CONSTRAINT fk_publicacion_grupo_grupo
        FOREIGN KEY (grupo_id) REFERENCES grupos (id) ON DELETE CASCADE,
    CONSTRAINT fk_publicacion_grupo_publicacion
        FOREIGN KEY (publicacion_id) REFERENCES publicaciones (id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
