
CREATE TABLE IF NOT EXISTS grupos (
    id INT NOT NULL AUTO_INCREMENT,
    creador_id INT NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT DEFAULT NULL,
    imagen VARCHAR(255) DEFAULT NULL,
    imagen_url VARCHAR(500) DEFAULT NULL,
    privacidad ENUM('publico', 'privado')
        DEFAULT 'publico',
    fecha_creacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    KEY fk_grupos_creador (creador_id),

    CONSTRAINT fk_grupos_creador
        FOREIGN KEY (creador_id)
        REFERENCES usuarios (id)
        ON DELETE CASCADE

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
