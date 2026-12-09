INSERT INTO favoritos (usuario_id, videojuego_id, fecha_registro)
SELECT usuario_id, videojuego_id, fecha_agregado
FROM bibliotecas
WHERE favorito = 1
ON DUPLICATE KEY UPDATE id = favoritos.id;

ALTER TABLE bibliotecas
    DROP COLUMN favorito;
