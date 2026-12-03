CREATE TABLE IF NOT EXISTS videojuegos (
    id INT NOT NULL AUTO_INCREMENT,
    rawg_id INT DEFAULT NULL,
    freetogame_id INT DEFAULT NULL,
    nombre VARCHAR(200) COLLATE utf8mb4_unicode_ci NOT NULL,
    slug VARCHAR(250) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    descripcion TEXT COLLATE utf8mb4_unicode_ci,
    fecha_lanzamiento DATE DEFAULT NULL,
    imagen_url VARCHAR(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    puntuacion_rawg DECIMAL(4,2) DEFAULT NULL,
    puntuacion_metacritic INT DEFAULT NULL,
    fecha_registro TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    ultima_actualizacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    desarrollador VARCHAR(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    distribuidor VARCHAR(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    url_juego VARCHAR(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,

    PRIMARY KEY (id),
    UNIQUE KEY rawg_id (rawg_id),
    UNIQUE KEY slug (slug),
    UNIQUE KEY freetogame_id (freetogame_id)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;