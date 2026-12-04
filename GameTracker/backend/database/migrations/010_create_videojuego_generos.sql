CREATE TABLE IF NOT EXISTS videojuego_generos (
    videojuego_id INT NOT NULL,
    genero_id INT NOT NULL,

    PRIMARY KEY (videojuego_id, genero_id),
    KEY fk_vg_genero (genero_id),

    CONSTRAINT fk_vg_genero
        FOREIGN KEY (genero_id)
        REFERENCES generos (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_vg_videojuego
        FOREIGN KEY (videojuego_id)
        REFERENCES videojuegos (id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;