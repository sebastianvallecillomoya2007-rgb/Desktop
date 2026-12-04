CREATE TABLE IF NOT EXISTS videojuego_plataformas (
    videojuego_id INT NOT NULL,
    plataforma_id INT NOT NULL,

    PRIMARY KEY (videojuego_id, plataforma_id),
    KEY fk_vp_plataforma (plataforma_id),

    CONSTRAINT fk_vp_plataforma
        FOREIGN KEY (plataforma_id)
        REFERENCES plataformas (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_vp_videojuego
        FOREIGN KEY (videojuego_id)
        REFERENCES videojuegos (id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;