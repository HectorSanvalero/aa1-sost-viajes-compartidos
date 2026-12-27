# Viajes compartidos por turnos

Aplicación web para gestionar viajes compartidos (*carpooling*) entre empleados de una empresa que trabajan por turnos (**mañana**, **tarde** y **noche**).

## Qué se puede hacer

- **Usuarios:** listar, ver, crear, editar y borrar empleados (con email único y turno).
- **Viajes:** listar, filtrar por `fecha`, `turno` y `zona_origen`, crear, editar (sin poder cambiar el conductor) y borrar. Muestra el nombre del conductor y las plazas ocupadas y disponibles.
- **Reservas:** listar, crear (por defecto en estado `pendiente`), aceptar o rechazar (solo se edita el `estado`) y borrar.
- **Interfaz web:** página sencilla sin frameworks conectada a la API con `fetch`, que muestra mensajes claros de éxito y error devueltos por el servidor.

## Tecnologías

- **Backend:** Node.js y Express (`^5.3.0`), puerto `3000` por defecto (`process.env.PORT || 3000`).
- **Base de datos:** SQLite (`sqlite3`) con Knex.js (migraciones y *seeds*).
- **Frontend:** HTML5, CSS3 y JavaScript puro (sin frameworks ni librerías externas).
- **Pruebas:** Jest y Supertest, con base de datos SQLite en memoria (`:memory:`).
- **Desarrollo:** Nodemon.

## Instalación y puesta en marcha desde cero

> [!WARNING]
> **Aviso para Windows (terminal de VS Code / PowerShell):** si al ejecutar `npm` te sale un error de directiva de ejecución (`npm.ps1`), usa **`npm.cmd`** en lugar de `npm` (por ejemplo: `npm.cmd install`, `npm.cmd run migrate`, `npm.cmd test`).

1. **Instalar dependencias:**
   ```bash
   npm install
   ```
2. **Crear la base de datos y las tablas (migración):**
   ```bash
   npm run migrate
   ```
3. **Cargar los datos de prueba (*seed*):**
   ```bash
   npm run seed
   ```
   *(Crea 6 usuarios, 4 viajes y 5 reservas de ejemplo; se puede repetir cuando quieras reiniciar los datos).*
4. **Arrancar la aplicación:**
   ```bash
   npm start
   ```
   O en modo desarrollo con recarga automática:
   ```bash
   npm run dev
   ```
   La aplicación y la API quedan disponibles en `http://localhost:3000`.
5. **Ejecutar las pruebas automatizadas:**
   ```bash
   npm test
   ```

## Endpoints de la API

Todas las rutas usan el prefijo `/api`, responden en JSON y devuelven errores con formato `{ "error": "...", "detalles": [...] }`.

| Recurso | Método | Ruta | Descripción | Códigos |
| :--- | :--- | :--- | :--- | :--- |
| Usuarios | `GET` | `/api/usuarios` | Lista todos los usuarios | `200` |
| Usuarios | `GET` | `/api/usuarios/:id` | Obtiene un usuario por su `id` | `200`, `400`, `404` |
| Usuarios | `POST` | `/api/usuarios` | Crea un usuario | `201`, `400`, `409` |
| Usuarios | `PUT` | `/api/usuarios/:id` | Actualiza un usuario | `200`, `400`, `404`, `409` |
| Usuarios | `DELETE` | `/api/usuarios/:id` | Elimina un usuario | `204`, `400`, `404`, `409` |
| Viajes | `GET` | `/api/viajes` | Lista viajes (filtros opcionales: `?fecha=&turno=&zona_origen=`) | `200`, `400` |
| Viajes | `GET` | `/api/viajes/:id` | Obtiene un viaje por su `id` | `200`, `400`, `404` |
| Viajes | `POST` | `/api/viajes` | Crea un viaje | `201`, `400`, `404` |
| Viajes | `PUT` | `/api/viajes/:id` | Actualiza fecha, turno, zona y plazas (no cambia el conductor) | `200`, `400`, `404`, `409` |
| Viajes | `DELETE` | `/api/viajes/:id` | Elimina un viaje y sus reservas en cascada | `204`, `400`, `404` |
| Reservas | `GET` | `/api/reservas` | Lista todas las reservas | `200` |
| Reservas | `GET` | `/api/reservas/:id` | Obtiene una reserva por su `id` | `200`, `400`, `404` |
| Reservas | `POST` | `/api/reservas` | Crea una reserva (por defecto `pendiente`) | `201`, `400`, `404`, `409` |
| Reservas | `PUT` | `/api/reservas/:id` | Actualiza únicamente el `estado` (`pendiente`, `aceptada`, `rechazada`) | `200`, `400`, `404`, `409` |
| Reservas | `DELETE` | `/api/reservas/:id` | Elimina una reserva | `204`, `400`, `404` |

### Reglas y validaciones principales

- **Integridad referencial activa** (`PRAGMA foreign_keys = ON` en `development` y `test`).
- **Email único:** no puede repetirse entre usuarios (`409`).
- **No auto-reserva:** un conductor no puede reservar plaza en su propio viaje (`409`).
- **Sin reservas duplicadas:** un mismo usuario no puede reservar dos veces el mismo viaje (`UNIQUE (viaje_id, pasajero_id)` → `409`).
- **Control de plazas:** no se puede crear una reserva ya `aceptada` ni aceptar una reserva si el viaje está lleno (`409`), ni bajar `plazas_totales` por debajo de las reservas ya aceptadas (`409`).
- **Conductor fijo:** si al editar un viaje se intenta cambiar `conductor_id`, la API responde `400`.
- **Política de borrado:** no se puede borrar un usuario con viajes o reservas asociados (`RESTRICT` → `409`); borrar un viaje elimina sus reservas automáticamente (`CASCADE` → `204`).
- **Validación de entrada:** IDs enteros positivos, fechas reales `YYYY-MM-DD`, turnos (`mañana`, `tarde`, `noche`), estados (`pendiente`, `aceptada`, `rechazada`), tipos estrictos en filtros y límites de longitud (`100` caracteres para textos y `150` para email).

## Organización del proyecto

```text
aa1-sost-viajes-compartidos/
├── PLAN.md                        # Plan de diseño y pasos seguidos
├── README.md                      # Documentación del proyecto
├── package.json                   # Scripts y dependencias
├── knexfile.js                    # Configuración SQLite (development y test :memory:)
├── .agents/skills/
│   ├── normas-api/SKILL.md        # Normas de diseño de la API REST
│   └── revision-seguridad/SKILL.md# Checklist de seguridad OWASP Top 10
├── data/                          # BD local (dev.sqlite3 ignorado en Git; .gitkeep versionado)
├── docs/
│   ├── tests/                     # Resultados guardados de los tests
│   └── conversaciones/            # Conversaciones exportadas en .md
├── public/                        # Frontend (HTML, CSS y JS sin frameworks)
│   ├── index.html
│   ├── styles.css
│   └── js/
│       ├── api.js                 # Cliente fetch hacia /api
│       └── app.js                 # Lógica de la interfaz y manipulación segura del DOM
├── src/
│   ├── app.js                     # Configuración de Express (exportable para Supertest)
│   ├── server.js                  # Arranque del servidor HTTP (puerto 3000 por defecto)
│   ├── db/                        # Instancia Knex, migraciones y seeds
│   ├── routes/                    # Definición de rutas bajo /api
│   ├── controllers/               # Gestión de peticiones y respuestas HTTP
│   ├── services/                  # Lógica de negocio y consultas con Knex
│   ├── middlewares/               # Validaciones, 404 y manejador central de errores
│   └── utils/AppError.js          # Error personalizado con código HTTP
└── tests/
    └── server.test.js             # Pruebas de integración con Jest y Supertest
```

## Skills utilizadas

Antes de programar la API se crearon dos *skills* en `.agents/skills/`:

1. **`normas-api`:** usada al programar los middlewares, `usuarios`, `viajes` y `reservas` para mantener una arquitectura por capas coherente, rutas en plural bajo `/api`, métodos HTTP correctos (sin `PATCH`), validaciones y formato uniforme de errores.
2. **`revision-seguridad`:** usada al terminar el backend y al terminar el frontend para auditar el código y las dependencias según el **OWASP Top 10**, reportando cada hallazgo con fichero, motivo y solución.

## Pruebas automatizadas

Todas las pruebas están en [tests/server.test.js](tests/server.test.js) y usan una base de datos SQLite en memoria (`:memory:` con `pool: { min: 1, max: 1 }` y `PRAGMA foreign_keys = ON`) que ejecuta la migración y recarga el *seed* antes de cada prueba.

- **Resultado actual:** `44 passed, 44 total`.
- **Evidencia guardada:** en [docs/tests/resultados-tests.md](docs/tests/resultados-tests.md) se incluye tanto la salida con los **2 fallos** provocados al desactivar temporalmente la regla de plazas en `reservas.service.js` (para verificar que los tests detectan errores reales) como la ejecución final con las **44 pruebas en verde**.

## Revisión de seguridad

Se pasó la revisión OWASP Top 10 sobre el backend y el frontend:

- **Qué se encontró y arregló en el backend:**
  - Dependencias: se ejecutó `npm audit fix` sin `--force` (actualizó 1 paquete transitivo sin tocar `sqlite3` ni `jest`).
  - Cabeceras de seguridad: se añadió un middleware propio en `src/app.js` (sin instalar `helmet`) con `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` y `Content-Security-Policy: default-src 'self'` (además de `app.disable('x-powered-by')`).
  - Validaciones de entrada: en `src/middlewares/validate.js` se añadieron comprobaciones `typeof === 'string'` en los filtros de viajes (evitando parámetros repetidos u objetos) y límites de longitud en textos y emails.
  - Respuesta `404`: en `src/middlewares/notFound.js` se dejó un mensaje genérico (`Ruta no encontrada`) sin reflejar la URL original.
- **Qué se encontró y arregló en el frontend:**
  - Sin XSS ni violaciones de CSP (no hay `innerHTML`, scripts *inline*, estilos *inline* ni `on*=`).
  - En `public/js/app.js` se valida `reserva.estado` frente a `['pendiente', 'aceptada', 'rechazada']` antes de usarlo para construir la clase CSS de la etiqueta.

## Cosas pendientes y mejoras futuras

### Avisos de `npm audit` sin resolver
Tras ejecutar `npm audit fix` sin `--force`, siguen quedando avisos en dependencias transitivas:
- **1 vulnerabilidad alta en `tar <= 8.0.1`:** viene arrastrada por `sqlite3@6.0.1` (y `node-gyp@12.4.0`). Nuestra aplicación no extrae archivos `.tar` en ejecución, así que no hay exposición directa en la API.
- **19 vulnerabilidades moderadas en `devDependencies`:** vienen de `glob` y `minimatch` dentro de `jest@30.5.2` y `nodemon@3.1.14`. Solo afectan a herramientas de desarrollo y pruebas, no a producción.
- **Por qué no se usó `npm audit fix --force`:** porque obligaría a degradar/cambiar versiones mayores (por ejemplo, bajar `jest` a `30.4.2` o `nodemon` a `3.1.11`), con riesgo de romper el entorno y la compatibilidad del proyecto.

### Mejoras de seguridad dejadas para más adelante
1. **Validación de formato `fecha` en SQLite (`src/db/migrations/001_create_tables.js`):** actualmente la fecha real `YYYY-MM-DD` se comprueba en la API; como defensa adicional en profundidad podría añadirse una restricción `CHECK` en la propia tabla `viajes`.
2. **Eliminar el global `window.api` en el frontend (`public/js/api.js`):** pasar a módulos ES (`<script type="module">` con `import`/`export`) para no exponer `api` en el objeto global `window`.

## Desarrollo asistido con IA

Este proyecto se ha desarrollado con la ayuda de **Antigravity** utilizando el modelo **Gemini Helium High**. Además, se ha utilizado **Claude** para revisar el código escrito y proponer ajustes en los prompts (qué modificar, añadir, borrar o cambiar). Las conversaciones mantenidas durante el desarrollo se encuentran exportadas en la carpeta `docs/conversaciones/`.
