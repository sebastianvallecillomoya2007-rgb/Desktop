CREATE TABLE IF NOT EXISTS sesiones_juego (
    id INT NOT NULL AUTO_INCREMENT,
    biblioteca_id INT NOT NULL,
    fecha_inicio DATETIME NOT NULL,
    fecha_fin DATETIME DEFAULT NULL,
    duracion_minutos INT DEFAULT 0,
    notas TEXT DEFAULT NULL,
    fecha_registro TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY fk_sesion_biblioteca (biblioteca_id),

    CONSTRAINT fk_sesion_biblioteca
        FOREIGN KEY (biblioteca_id)
        REFERENCES bibliotecas (id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;