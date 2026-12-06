# PROASTEC · Gestión comercial

Frontend en **React + Vite** (puerto 5173) y backend en **Express + MongoDB** (`server/`, puerto 4000). Diseñado para desplegarse como **monolito en Render** (el backend sirve el `dist` del frontend).

## Requisitos
- Node.js 20+
- Cuenta/cluster de MongoDB Atlas (para persistencia real)

## Desarrollo local

### 1) Frontend (funciona ya con datos de demostración en localStorage)
```bash
npm install
npm run dev
```
Abre `http://localhost:5173`.

### 2) Backend (API)
```bash
cd server
npm install
cp .env.example .env   # configura MONGODB_URI
npm run dev
```
La API queda en `http://localhost:4000/api/health`. El frontend (Vite) proxyea `/api` al backend.

## Build / despliegue (monolito Render)
```bash
npm install
npm run build          # genera dist/
cd server
npm install
npm start              # sirve dist/ y /api en el mismo puerto (PORT)
```
En Render: build command `npm install && npm run build && cd server && npm install`; start command `cd server && npm start`. Variables de entorno: `MONGODB_URI`, `JWT_SECRET`, `PORT`.

## Estructura
- `src/` — frontend React (rutas: login, dashboard, clientes potenciales, oportunidades, tareas, usuarios).
- `src/utils/datos.js` — modelo de datos/semilla y reglas (fuente canónica mientras se conecta la API).
- `src/store.jsx` — estado (hoy localStorage; se migrará a API).
- `src/services/api.js` — cliente Axios (`/api`).
- `server/` — Express + Mongoose (esqueleto; conectar rutas a MongoDB Atlas).

## Notas
- Los datos actuales son de demostración (localStorage, clave `proastec_h2_v1`).
- No inventar resultados de pruebas ni evidencias.
