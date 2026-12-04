CREATE TABLE IF NOT EXISTS rol_permisos (
    id INT NOT NULL AUTO_INCREMENT,
    rol_id INT NOT NULL,
    permiso_id INT NOT NULL,

    PRIMARY KEY (id),
    UNIQUE KEY rol_id (rol_id, permiso_id),
    KEY fk_rol_permisos_permiso (permiso_id),

    CONSTRAINT fk_rol_permisos_permiso
        FOREIGN KEY (permiso_id)
        REFERENCES permisos (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_rol_permisos_rol
        FOREIGN KEY (rol_id)
        REFERENCES roles (id)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;