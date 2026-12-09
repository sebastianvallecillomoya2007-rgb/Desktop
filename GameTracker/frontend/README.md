# GameTracker frontend

Frontend de GameTracker construido con React y Vite.

## Desarrollo

```sh
npm install
npm run dev
```

En desarrollo, Vite reenvía las solicitudes `/api` a `http://localhost:3000`.
Inicia el backend de GameTracker para cargar el catálogo de videojuegos.

Si la API está alojada en otra dirección, define `VITE_API_BASE_URL` en un
archivo `.env.local` del frontend, por ejemplo:

```sh
VITE_API_BASE_URL=https://api.example.com
```

La biblioteca consulta únicamente `GET /api/juegos` y `GET /api/juegos/:id`.
No agrega ni modifica registros. El catálogo debe contener juegos para que
aparezcan en la vista. Los datos de progreso, horas y actividad siguen siendo
demostrativos y están separados del catálogo API.

## Validación

```sh
npm run lint
npm run build
```
