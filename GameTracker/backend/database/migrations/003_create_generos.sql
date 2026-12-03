CREATE TABLE IF NOT EXISTS generos (
    id INT NOT NULL AUTO_INCREMENT,
    rawg_genre_id INT DEFAULT NULL,
    nombre VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
    descripcion VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    fecha_creacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY nombre (nombre),
    UNIQUE KEY rawg_genre_id (rawg_genre_id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;