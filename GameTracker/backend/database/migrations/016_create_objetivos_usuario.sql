
CREATE TABLE IF NOT EXISTS objetivos_usuario (
    id INT NOT NULL AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT DEFAULT NULL,
    tipo_objetivo VARCHAR(50) NOT NULL,
    meta INT NOT NULL,
    progreso_actual INT DEFAULT 0,
    fecha_inicio DATE NOT NULL,
    fecha_limite DATE DEFAULT NULL,
    estado ENUM('pendiente', 'en_progreso', 'completado', 'cancelado')
        DEFAULT 'pendiente',
    fecha_registro TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY fk_objetivos_usuario (usuario_id),

    CONSTRAINT fk_objetivos_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
