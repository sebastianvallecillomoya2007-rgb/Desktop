# GameTracker Backend

API REST construida con Node.js, Express 5 y MySQL 8. Expone catálogo de
videojuegos, autenticación JWT, bibliotecas, progreso, comunidad, rankings y
operaciones administrativas.

## Requisitos

- Node.js 18 o posterior.
- MySQL 8 recomendado.
- npm.

## Instalación local en Windows

Desde PowerShell, abre la carpeta `GameTracker\backend`:

```powershell
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Crea la base de datos en MySQL Workbench o desde una sesión MySQL:

```sql
CREATE DATABASE gametracker
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Edita `.env` con los datos de tu servidor. No compartas ni subas ese archivo al
control de versiones. `DB_PASSWORD` debe contener la contraseña real de MySQL;
la aplicación falla al iniciar si falta alguna variable obligatoria.

Genera un secreto JWT aleatorio de al menos 32 bytes:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Coloca el resultado en `JWT_SECRET`. No uses el valor vacío ni reutilices una
contraseña.

`CORS_ORIGINS` es una lista separada por comas de orígenes completos, sin rutas,
por ejemplo:

```dotenv
CORS_ORIGINS=http://localhost:5173,https://mi-frontend.example
```

## Migraciones: leer antes de ejecutar

Para una base nueva y vacía, después de configurar `.env`:

```powershell
npm run migrate
```

El migrador ejecuta en orden los archivos `.sql` que todavía no estén anotados
en `schema_migrations`. Las migraciones DDL no se ejecutan como una transacción
única y un error a mitad del proceso puede dejar cambios parciales.

**No ejecutes este comando contra una base con datos hasta revisar su esquema y
el historial de migraciones.** La migración
[`031_migrar_favoritos.sql`](./database/migrations/031_migrar_favoritos.sql)
traslada favoritos y elimina la columna `bibliotecas.favorito`. El esquema de
la base que se auditó no coincide completamente con los archivos históricos;
`CREATE TABLE IF NOT EXISTS` no repara tablas existentes. Haz una copia de
respaldo y ensaya primero en una base aislada.

Las migraciones 032–034 agregan tablas auxiliares para listas, comunidad y
revocación de JWT. No sustituyen una reconciliación de esquemas ya existentes.

### Roles y primer administrador

Las migraciones históricas no provisionan todas las asignaciones de permisos.
Después de instalarlas, verifica en `roles`, `permisos` y `rol_permisos` que
existan los roles y permisos requeridos. En una instalación nueva puedes crear
el rol administrativo y enlazarlo con los permisos existentes con este SQL
idempotente:

```sql
INSERT INTO roles (nombre, descripcion)
VALUES ('administrador', 'Administrador de la plataforma')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

INSERT INTO permisos (nombre, descripcion, modulo) VALUES
    ('ver_perfil', 'Consultar perfiles de usuario', 'usuarios'),
    ('editar_perfil', 'Actualizar el perfil propio', 'usuarios'),
    ('gestionar_usuarios', 'Administrar usuarios y contenido', 'usuarios'),
    ('gestionar_roles', 'Administrar roles y permisos', 'administracion'),
    ('gestionar_videojuegos', 'Administrar el catálogo', 'catalogo'),
    ('agregar_videojuegos', 'Agregar juegos a la biblioteca', 'biblioteca'),
    ('registrar_sesiones', 'Registrar sesiones de juego', 'seguimiento'),
    ('publicar_contenido', 'Crear publicaciones', 'comunidad'),
    ('comentar', 'Comentar publicaciones', 'comunidad'),
    ('gestionar_grupos', 'Gestionar grupos', 'comunidad'),
    ('consultar_rankings', 'Consultar rankings', 'rankings')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permisos p
WHERE r.nombre = 'administrador'
ON DUPLICATE KEY UPDATE permiso_id = VALUES(permiso_id);
```

El registro público siempre utiliza el rol predeterminado (ID 1); **no permite
crear administradores**.

Provisiona el primer administrador únicamente después de verificar la cuenta,
desde una sesión administrativa segura de MySQL. Conserva al menos un
administrador activo. En la base auditada no había usuarios ni administradores,
por lo que las rutas administrativas requieren aprovisionar ese primer usuario.
Por ejemplo, tras registrar y verificar la cuenta, cambia su rol por correo
usando el nombre de rol, no un ID supuesto:

```sql
UPDATE usuarios u
JOIN roles r ON r.nombre = 'administrador'
SET u.rol_id = r.id
WHERE u.correo = 'correo-verificado@example.com';
```

Comprueba el usuario afectado antes y después de ejecutar esta operación.

### Provisionamiento seguro del administrador

Usa `npm run provision-admin` para asignar el rol administrativo al correo
configurado. El script crea el rol y sus permisos dentro de una transacción,
almacena la contraseña con bcrypt (12 rondas) y no la imprime. Si la cuenta ya
existe, actualiza rol y contraseña sin reactivar cuentas bloqueadas o inactivas.

En PowerShell, proporciona la contraseña en un prompt oculto y elimina las
variables de entorno al finalizar:

```powershell
$env:ADMIN_BOOTSTRAP_EMAIL = 'correo-verificado@example.com'
$securePassword = Read-Host 'Contraseña de administrador' -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $env:ADMIN_BOOTSTRAP_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    npm run provision-admin
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    Remove-Item Env:ADMIN_BOOTSTRAP_EMAIL -ErrorAction SilentlyContinue
    Remove-Item Env:ADMIN_BOOTSTRAP_PASSWORD -ErrorAction SilentlyContinue
    $securePassword.Dispose()
}
```

Ejecuta el aprovisionamiento solo en la base correcta y después de verificar
que controlas ese correo. El panel requiere el rol `administrador` en la
interfaz y en cada ruta de la API.

## Iniciar y probar

```powershell
npm run dev
```

Para ejecutar el servidor sin `nodemon`:

```powershell
npm start
```

La API escucha en `http://localhost:3000` por defecto. Pruebas automatizadas:

```powershell
npm test
```

Las pruebas actuales cubren utilidades JWT y controles HTTP básicos. No ejecutan
operaciones de escritura ni sustituyen pruebas de integración contra una base
MySQL de pruebas. La suite de integración ejecuta escrituras y solo permite el
host local y la base llamada `gametracker_test`; crea esa base separada antes de
usarla y aplica las migraciones seleccionando explícitamente ese nombre:

```sql
CREATE DATABASE gametracker_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Ejecuta ese SQL en Workbench o en una sesión MySQL. Luego, desde PowerShell en
`backend`:

```powershell
$env:DB_NAME = "gametracker_test"
$env:JWT_SECRET = "test-secret-with-more-than-32-bytes-123"
npm run migrate
npm run test:integration
Remove-Item Env:DB_NAME
Remove-Item Env:JWT_SECRET
```

La suite elimina sus filas de prueba al terminar. No la ejecutes contra otra
base: se niega a iniciar si el nombre o el host no son los esperados. Para
comprobar la conexión configurada de forma read-only:

```powershell
node src/test-db.js
```

No ejecutes `src/test-importacion.js` como una prueba inocua: ese script puede
importar registros a la base configurada.

## Autenticación

Las rutas protegidas esperan:

```http
Authorization: Bearer <token>
```

Registro:

```http
POST /api/auth/registro
Content-Type: application/json

{
  "nombre": "Nombre",
  "nombre_usuario": "jugador_01",
  "correo": "jugador@example.com",
  "password": "una-clave-de-al-menos-8-caracteres"
}
```

Inicio de sesión:

```http
POST /api/auth/login
Content-Type: application/json

{
  "identificador": "jugador_01",
  "password": "una-clave-de-al-menos-8-caracteres"
}
```

Ambas respuestas satisfactorias incluyen `usuario` y `token`. Las contraseñas
se almacenan con bcrypt. Los JWT usan HS256, expiran en un máximo de 24 horas y
pueden revocarse al cerrar sesión o cambiar la contraseña. El cliente debe
guardar el token de forma segura y eliminarlo tras logout.

## Infraestructura de IA (preparacion)

La capa interna esta preparada para un endpoint compatible con Chat Completions. Esta fase no expone una ruta de chat ni llama al proveedor por si sola. Para habilitar solicitudes en una fase posterior, configura estas variables en el .env del backend:

~~~dotenv
AI_PROVIDER=openai-compatible
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=clave-del-proveedor
AI_MODEL=modelo-habilitado-en-tu-cuenta
AI_TIMEOUT_MS=20000
AI_MAX_OUTPUT_TOKENS=700
AI_MAX_MESSAGE_CHARS=2000
AI_RATE_LIMIT=10
AI_RATE_WINDOW_MS=60000
~~~

La URL, el modelo y la clave dependen del proveedor elegido. No copies la clave al frontend ni la guardes en el repositorio. Si falta cualquiera de los cuatro valores principales, el proveedor responde que no esta configurado y no simula respuestas. El adaptador limita tiempo, cantidad y tamano de mensajes, y no incluye detalles del proveedor en errores.

Las herramientas internas se crean ligadas al ID autenticado y solo ejecutan SELECT parametrizados para biblioteca, estadisticas, sesiones, objetivos, logros desbloqueados y catalogo. No aceptan user_id como parametro y no escriben datos. La ruta de chat debera aplicar el limitador por usuario despues de autenticar, cuando se integre en una fase posterior.

## Endpoints

Todos los cuerpos y respuestas usan JSON. Salvo los endpoints públicos del
catálogo y `/`, las rutas requieren JWT.

### Catálogo e importación

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/juegos?pagina=1&limite=20&buscar=texto&genero=RPG&plataforma=PC` | Público |
| GET | `/api/juegos/:id` | Público |
| POST | `/api/juegos` | Permiso `gestionar_videojuegos` |
| PATCH | `/api/juegos/:id` | Permiso `gestionar_videojuegos` |
| DELETE | `/api/juegos/:id` | Permiso `gestionar_videojuegos` |
| POST | `/api/importacion/freetogame` | Permiso `gestionar_videojuegos`; límite de frecuencia |

`orden` admite `nombre`, `fecha_lanzamiento`, `puntuacion_rawg`,
`puntuacion_metacritic` o `fecha_registro`; `direccion` admite `asc` o `desc`.
El límite de página es 100 elementos. La eliminación de un juego se rechaza si
hay registros relacionados.

### Cuenta

| Método | Ruta |
|---|---|
| POST | `/api/auth/registro` |
| POST | `/api/auth/login` |
| POST | `/api/auth/logout` |
| GET | `/api/auth/perfil` |
| PATCH | `/api/auth/perfil` |
| PATCH | `/api/auth/cambiar-password` |

`PATCH /api/auth/cambiar-password` requiere `password_actual` y
`password_nueva`. No existe todavía un flujo de recuperación de contraseña.

### Biblioteca y seguimiento

| Método | Ruta |
|---|---|
| GET, POST | `/api/biblioteca` |
| PATCH, DELETE | `/api/biblioteca/:videojuegoId` |
| GET | `/api/biblioteca/favoritos/lista` |
| PUT, DELETE | `/api/biblioteca/favoritos/:videojuegoId` |
| GET | `/api/biblioteca/sesiones` |
| POST | `/api/biblioteca/:videojuegoId/sesiones` |
| PATCH | `/api/biblioteca/sesiones/:sesionId/cerrar` |
| GET, POST | `/api/biblioteca/listas` |
| DELETE | `/api/biblioteca/listas/:listaId` |
| POST | `/api/biblioteca/listas/:listaId/videojuegos` |
| DELETE | `/api/biblioteca/listas/:listaId/videojuegos/:videojuegoId` |
| GET | `/api/biblioteca/estadisticas/personales` |

Para agregar un juego se envía `{"videojuego_id": 123}`. El estado inicial es
`Pendiente`; para cambiarlo se puede enviar `estado_id` o `estado`.

### Logros y objetivos

| Método | Ruta |
|---|---|
| GET | `/api/logros?videojuego_id=123` |
| GET | `/api/logros/mis-logros` |
| POST | `/api/logros/:logroId/desbloquear` |
| POST | `/api/logros` (rol administrador) |
| GET, POST | `/api/objetivos` |
| PATCH, DELETE | `/api/objetivos/:objetivoId` |
| GET | `/api/progreso` |

Los objetivos están asociados a un videojuego de la biblioteca. Su progreso se
actualiza con `valor_actual`; el porcentaje se calcula a partir de
`valor_objetivo`.

### Comunidad

Prefijo: `/api/comunidad`.

| Funcionalidad | Rutas |
|---|---|
| Amistades | `GET /amistades`, `GET /solicitudes`, `POST /solicitudes`, `PATCH /solicitudes/:id/:accion`, `DELETE /amistades/:usuarioId` |
| Bloqueos | `GET /bloqueos`, `POST /bloqueos/:usuarioId`, `DELETE /bloqueos/:usuarioId` |
| Publicaciones | `GET /publicaciones`, `POST /publicaciones`, `DELETE /publicaciones/:id` |
| Comentarios | `GET, POST /publicaciones/:id/comentarios`, `DELETE /comentarios/:id` |
| Reacciones | `PUT, DELETE /publicaciones/:id/reaccion` |
| Grupos | `GET, POST /grupos`, `POST /grupos/:id/unirse`, `DELETE /grupos/:id/salir`, `DELETE /grupos/:id` |
| Miembros | `GET /grupos/:id/miembros`, `PATCH /grupos/:id/miembros/:usuarioId/rol`, `DELETE /grupos/:id/miembros/:usuarioId` |
| Notificaciones | `GET /notificaciones`, `PATCH /notificaciones/:id/leida`, `DELETE /notificaciones/:id` |
| Reportes | `POST /reportes`, `GET /reportes`, `PATCH /reportes/:id` |

La consulta y moderación de reportes requiere el rol `administrador`. Los
comentarios son planos según el esquema actual; los grupos privados no tienen
flujo de solicitud de ingreso.

### Estadísticas y rankings

| Método | Ruta |
|---|---|
| GET | `/api/estadisticas/mias` |
| GET | `/api/estadisticas/usuarios/:usuarioId` |
| GET | `/api/estadisticas/general` |
| GET | `/api/rankings/:criterio` |

`criterio` puede ser `horas_jugadas`, `logros`, `puntos` o
`juegos_completados`. Para clasificar por juego, agrega `?videojuego_id=123`.
Los rankings se calculan al consultarlos y respetan la privacidad de
estadísticas.

### Administración

Prefijo: `/api/admin`. Se aplican permisos de `rol_permisos`.

| Método | Ruta | Permiso |
|---|---|---|
| GET | `/usuarios`, `/usuarios/:id` | `gestionar_usuarios` |
| PATCH | `/usuarios/:id/estado` | `gestionar_usuarios` |
| PATCH | `/usuarios/:id/rol` | `gestionar_roles` |
| GET | `/roles`, `/roles/:id/permisos` | `gestionar_roles` |
| PUT | `/roles/:id/permisos` | `gestionar_roles` |
| GET | `/grupos`, `/actividad` | `gestionar_usuarios` |
| DELETE | `/grupos/:id`, `/publicaciones/:id`, `/comentarios/:id` | `gestionar_usuarios` |

Los listados aceptan paginación limitada. No se permite quitar o desactivar al
último administrador activo.

## Respuestas y errores comunes

- `200`: consulta o modificación correcta.
- `201`: recurso creado.
- `400`: datos inválidos o JSON malformado.
- `401`: token ausente, inválido, expirado o revocado.
- `403`: cuenta sin permiso o recurso privado.
- `404`: ruta o recurso inexistente.
- `409`: duplicado o conflicto con datos relacionados.
- `413`: cuerpo de solicitud demasiado grande.
- `429`: límite de solicitudes excedido.
- `500`: error interno; la respuesta no incluye detalles SQL.

## Estructura principal

```text
src/
  config/db.js
  middleware/auth.middleware.js
  routes/
  services/freetogame.service.js
  utils/jwt.js
  server.js
  migrate.js
database/migrations/
```

## Estado y limitaciones

- No hay recuperación de contraseña ni tokens de renovación.
- Las pruebas automatizadas no cubren todos los casos CRUD de MySQL; usa una
  base de pruebas aislada para validar escrituras y migraciones.
- La base auditada tenía cero usuarios, por lo que las rutas administrativas
  requieren aprovisionar un administrador antes de usarse.
- El rate limiter usa memoria local; despliegues con varias instancias deben
  configurar un almacenamiento compartido.
- El frontend debe escapar el texto de usuarios al mostrarlo y no insertarlo
  como HTML.
