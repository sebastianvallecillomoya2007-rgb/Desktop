CREATE TABLE IF NOT EXISTS categorias_logros (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(80) COLLATE utf8mb4_unicode_ci NOT NULL,
    descripcion VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,

    PRIMARY KEY (id),
    UNIQUE KEY nombre (nombre)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;