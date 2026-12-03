CREATE TABLE IF NOT EXISTS plataformas (
    id INT NOT NULL AUTO_INCREMENT,
    rawg_platform_id INT DEFAULT NULL,
    nombre VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
    fabricante VARCHAR(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    fecha_creacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY nombre (nombre),
    UNIQUE KEY rawg_platform_id (rawg_platform_id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;