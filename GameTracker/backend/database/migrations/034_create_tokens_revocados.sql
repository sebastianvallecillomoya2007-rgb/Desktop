CREATE TABLE IF NOT EXISTS tokens_revocados (
    token_hash CHAR(64) NOT NULL,
    usuario_id INT NOT NULL,
    expira_en DATETIME NOT NULL,
    fecha_revocacion TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (token_hash),
    KEY idx_tokens_revocados_expiracion (expira_en),
    CONSTRAINT fk_token_revocado_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
