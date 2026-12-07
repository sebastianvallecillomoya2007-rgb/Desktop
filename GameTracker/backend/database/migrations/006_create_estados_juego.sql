CREATE TABLE IF NOT EXISTS estados_juego (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(50) COLLATE utf8mb4_unicode_ci NOT NULL,
    descripcion VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,

    PRIMARY KEY (id),
    UNIQUE KEY nombre (nombre)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

INSERT INTO estados_juego (nombre, descripcion)
VALUES
    ('Pendiente', 'Juego agregado, todavía no iniciado'),
    ('En progreso', 'Juego actualmente en curso'),
    ('Completado', 'Juego terminado'),
    ('Abandonado', 'Juego que no se continuará')
ON DUPLICATE KEY UPDATE nombre = estados_juego.nombre;