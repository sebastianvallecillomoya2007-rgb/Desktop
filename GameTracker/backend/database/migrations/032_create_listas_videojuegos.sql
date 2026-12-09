CREATE TABLE IF NOT EXISTS listas_videojuegos (
    lista_id INT NOT NULL,
    videojuego_id INT NOT NULL,
    fecha_agregado TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (lista_id, videojuego_id),
    KEY fk_listas_videojuegos_videojuego (videojuego_id),

    CONSTRAINT fk_listas_videojuegos_lista
        FOREIGN KEY (lista_id)
        REFERENCES listas_personalizadas (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_listas_videojuegos_videojuego
        FOREIGN KEY (videojuego_id)
        REFERENCES videojuegos (id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
