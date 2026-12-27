# Plan de desarrollo: Gestión de viajes compartidos por turnos

## 1. Descripción de la aplicación

Esta aplicación web permite gestionar viajes compartidos (carpooling) entre empleados de una empresa que trabajan por turnos (**mañana**, **tarde** y **noche**).

Un empleado puede actuar como **conductor** publicando un viaje desde su zona de origen para una fecha y un turno concretos con un número de plazas disponibles, o como **pasajero** solicitando reserva en el viaje de otro compañero. La aplicación asegura la integridad de los datos en la base de datos y aplica las reglas de negocio necesarias (por ejemplo, evitar reservas duplicadas, impedir que un conductor reserve en su propio viaje y controlar que no se acepten más reservas que plazas totales).

Además, ofrece una interfaz web sencilla (HTML, CSS y JavaScript sin frameworks) conectada a una API REST propia, junto con pruebas automatizadas que verifican el comportamiento del backend.

---

## 2. Funcionalidades

### Gestión de usuarios (empleados)
- Listar todos los usuarios (con filtro opcional por `turno` y `zona`).
- Consultar un usuario por su `id`.
- Crear un nuevo usuario con email único.
- Editar los datos de un usuario existente.
- Eliminar un usuario (respetando la integridad referencial).

### Gestión de viajes
- Listar todos los viajes (con filtro opcional por `fecha`, `turno` y `zona_origen`), mostrando el nombre del conductor y las plazas ocupadas y disponibles.
- Consultar el detalle de un viaje por su `id`.
- Publicar un nuevo viaje asociado a un conductor existente.
- Editar un viaje (si se reducen las plazas totales, no puede quedar por debajo de las reservas ya aceptadas).
- Eliminar un viaje.

### Gestión de reservas
- Listar todas las reservas (con filtro opcional por `viaje_id`, `pasajero_id` y `estado`), mostrando información básica del viaje y del pasajero.
- Consultar una reserva por su `id`.
- Crear una reserva para un viaje (por defecto en estado `pendiente`).
- Actualizar una reserva o cambiar su estado (`pendiente`, `aceptada`, `rechazada`).
- Cancelar/eliminar una reserva.

### Reglas de negocio
- Un email no puede repetirse entre usuarios.
- Un usuario no puede reservar dos veces el mismo viaje.
- Un conductor no puede reservar plaza en su propio viaje.
- No se pueden aceptar más reservas que las `plazas_totales` del viaje (ni al crear una reserva directamente como `aceptada`, ni al cambiar su estado a `aceptada`, ni al reducir las plazas del viaje por debajo de las ya aceptadas).

### Interfaz web (frontend)
- Navegación sencilla por secciones (Usuarios, Viajes y Reservas).
- Formularios para crear y editar registros, botones para eliminar y cambiar el estado de las reservas (aceptar/rechazar).
- Filtros básicos para localizar viajes por turno, fecha o zona.
- Mensajes claros de éxito y de error obtenidos directamente de las respuestas de la API mediante `fetch`.

---

## 3. Tecnologías seleccionadas

- **Backend:** Node.js y Express.
- **Base de datos y acceso a datos:** SQLite (`sqlite3`) con Knex.js (constructor de consultas, migraciones y *seeds*).
- **Frontend:** HTML5, CSS3 y JavaScript (ES6+) puro, sin frameworks, consumiendo la API con `fetch`.
- **Pruebas automatizadas:** Jest y Supertest, usando SQLite en memoria (`:memory:`).
- **Configuración y utilidades:**
  - `dotenv` (opcional/básico) o variable `PORT` con valor por defecto (`3000`).
  - `nodemon` como dependencia de desarrollo para recargar el servidor automáticamente.

---

## 4. Arquitectura propuesta

Se plantea una arquitectura **por capas** para separar responsabilidades y facilitar las pruebas:

- **`routes`:** definen las rutas HTTP con prefijo `/api` y conectan cada endpoint con sus middlewares de validación y su controlador.
- **`controllers`:** reciben `req` y `res`, llaman al servicio correspondiente y devuelven la respuesta HTTP con el código de estado adecuado. No contienen lógica de negocio ni consultas SQL.
- **`services`:** contienen la lógica de negocio, validan reglas entre tablas (conductor ≠ pasajero, plazas disponibles, duplicados) y realizan las consultas a la base de datos mediante Knex.
- **`middlewares`:** gestionan validaciones de entrada (tipos, formatos, IDs numéricos), rutas no encontradas (`404`) y el manejador centralizado de errores.
- **`db`:** configuración de Knex, migraciones de esquema y *seeds* de datos de prueba.
- **`public`:** archivos estáticos del frontend servidos directamente por Express.
- **`tests`:** pruebas de integración con Jest y Supertest sobre la app exportada sin levantar puerto de red.

### Separación entre `app.js` y `server.js`
- `src/app.js` configura Express, registra middlewares, monta las rutas `/api`, sirve `public/` y **exporta `app` sin llamar a `app.listen()`**.
- `src/server.js` importa `app` y arranca el servidor HTTP en el puerto configurado.

Así, Supertest puede importar `src/app.js` directamente y ejecutar las pruebas contra una base de datos SQLite en memoria sin conflictos de puertos ni ficheros temporales.

### Árbol de carpetas

```text
aa1-sost-viajes-compartidos/
├── PLAN.md
├── package.json
├── knexfile.js
├── data/                         # Base de datos SQLite local (dev.sqlite3, en .gitignore)
├── public/
│   ├── index.html
│   ├── styles.css
│   └── js/
│       ├── api.js                # Funciones fetch hacia /api
│       └── app.js                # Lógica de la interfaz y eventos del DOM
├── src/
│   ├── app.js                    # Configuración de Express (exportable para tests)
│   ├── server.js                 # Arranque del servidor HTTP
│   ├── db/
│   │   ├── knex.js               # Instancia de Knex según NODE_ENV
│   │   ├── migrations/
│   │   │   └── 001_create_tables.js
│   │   └── seeds/
│   │       └── 001_initial_data.js
│   ├── routes/
│   │   ├── index.js              # Agrupa rutas bajo /api
│   │   ├── usuarios.routes.js
│   │   ├── viajes.routes.js
│   │   └── reservas.routes.js
│   ├── controllers/
│   │   ├── usuarios.controller.js
│   │   ├── viajes.controller.js
│   │   └── reservas.controller.js
│   ├── services/
│   │   ├── usuarios.service.js
│   │   ├── viajes.service.js
│   │   └── reservas.service.js
│   ├── middlewares/
│   │   ├── validate.js           # Validación de IDs y cuerpos de petición
│   │   ├── notFound.js           # Respuesta 404 para rutas inexistentes
│   │   └── errorHandler.js       # Gestión centralizada de errores
│   └── utils/
│       └── AppError.js           # Error personalizado con código HTTP
└── tests/
    ├── setup.js                  # Preparación de migraciones/seeds en :memory:
    ├── usuarios.test.js
    ├── viajes.test.js
    └── reservas.test.js
```

---

## 5. Modelo de datos

En SQLite es obligatorio activar `PRAGMA foreign_keys = ON` en la configuración del pool de Knex (`afterCreate`) para que se respeten las claves foráneas y la integridad referencial.

```mermaid
erDiagram
    USUARIOS ||--o{ VIAJES : "conduce (conductor_id)"
    USUARIOS ||--o{ RESERVAS : "solicita (pasajero_id)"
    VIAJES ||--o{ RESERVAS : "recibe (viaje_id)"

    USUARIOS {
        integer id PK
        string nombre
        string email UK
        string zona
        string turno "mañana | tarde | noche"
    }

    VIAJES {
        integer id PK
        integer conductor_id FK
        string fecha "YYYY-MM-DD"
        string turno "mañana | tarde | noche"
        string zona_origen
        integer plazas_totales
    }

    RESERVAS {
        integer id PK
        integer viaje_id FK
        integer pasajero_id FK
        string estado "pendiente | aceptada | rechazada"
    }
```

### Detalle de tablas y restricciones

#### `usuarios`
| Columna | Tipo | Restricciones |
| :--- | :--- | :--- |
| `id` | INTEGER | Clave primaria, autoincremental |
| `nombre` | VARCHAR | Obligatorio (`NOT NULL`) |
| `email` | VARCHAR | Obligatorio (`NOT NULL`), único (`UNIQUE`) |
| `zona` | VARCHAR | Obligatorio (`NOT NULL`) |
| `turno` | VARCHAR | Obligatorio (`NOT NULL`), `CHECK (turno IN ('mañana', 'tarde', 'noche'))` |

#### `viajes`
| Columna | Tipo | Restricciones |
| :--- | :--- | :--- |
| `id` | INTEGER | Clave primaria, autoincremental |
| `conductor_id` | INTEGER | Obligatorio (`NOT NULL`), FK → `usuarios.id` (`ON DELETE RESTRICT`) |
| `fecha` | VARCHAR | Obligatorio (`NOT NULL`), formato `YYYY-MM-DD` |
| `turno` | VARCHAR | Obligatorio (`NOT NULL`), `CHECK (turno IN ('mañana', 'tarde', 'noche'))` |
| `zona_origen` | VARCHAR | Obligatorio (`NOT NULL`) |
| `plazas_totales` | INTEGER | Obligatorio (`NOT NULL`), `CHECK (plazas_totales >= 1)` |

#### `reservas`
| Columna | Tipo | Restricciones |
| :--- | :--- | :--- |
| `id` | INTEGER | Clave primaria, autoincremental |
| `viaje_id` | INTEGER | Obligatorio (`NOT NULL`), FK → `viajes.id` (`ON DELETE CASCADE`) |
| `pasajero_id` | INTEGER | Obligatorio (`NOT NULL`), FK → `usuarios.id` (`ON DELETE RESTRICT`) |
| `estado` | VARCHAR | Obligatorio (`NOT NULL`), por defecto `'pendiente'`, `CHECK (estado IN ('pendiente', 'aceptada', 'rechazada'))` |

**Restricción adicional en `reservas`:**
- `UNIQUE (viaje_id, pasajero_id)` para impedir que un mismo usuario reserve dos veces el mismo viaje.

**Política de borrado (integridad referencial):**
- Si se intenta borrar un usuario que es conductor de un viaje o pasajero en una reserva, SQLite lo impide (`RESTRICT`) y la API responde **`409 Conflict`**.
- Si se borra un viaje, sus reservas asociadas se eliminan automáticamente (`CASCADE`).

### Datos de prueba (*seeds*)
- 5 o 6 usuarios repartidos entre distintas zonas y los tres turnos (`mañana`, `tarde`, `noche`).
- 3 o 4 viajes de ejemplo con distintos conductores, fechas, turnos y plazas (incluyendo alguno con 1 o 2 plazas para probar fácilmente el límite).
- Varias reservas en distintos estados (`pendiente`, `aceptada`, `rechazada`), respetando todas las reglas de negocio.

---

## 6. Especificación de la API

Todos los endpoints tienen el prefijo `/api` y trabajan con JSON (`Content-Type: application/json`).

### Formato de errores (centralizado)
```json
{
  "error": "Descripción clara del problema",
  "detalles": ["Campo opcional con el detalle de cada validación"]
}
```

### Uso de códigos HTTP
- **`200 OK`**: consulta o actualización correcta.
- **`201 Created`**: recurso creado correctamente (devuelve el registro creado).
- **`204 No Content`**: recurso eliminado correctamente (sin cuerpo).
- **`400 Bad Request`**: datos inválidos, campos obligatorios faltantes, ID no numérico, formato de fecha/email incorrecto, valor fuera de lista permitida o JSON malformado.
- **`404 Not Found`**: recurso (o ruta) no encontrado, o ID de usuario/viaje referenciado inexistente.
- **`409 Conflict`**: conflicto de negocio o de integridad (email duplicado, reserva duplicada, conductor reservando su propio viaje, viaje sin plazas suficientes para aceptar, borrado de usuario con viajes o reservas asociadas).
- **`500 Internal Server Error`**: error inesperado no controlado (respaldo del manejador centralizado).

### Endpoints de Usuarios (`/api/usuarios`)

| Método | Ruta | Descripción | Códigos |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/usuarios` | Lista usuarios. Filtros opcionales: `?turno=&zona=` | `200`, `400` |
| `GET` | `/api/usuarios/:id` | Obtiene un usuario por su `id` | `200`, `400`, `404` |
| `POST` | `/api/usuarios` | Crea un usuario | `201`, `400`, `409` |
| `PUT` | `/api/usuarios/:id` | Actualiza todos los datos de un usuario | `200`, `400`, `404`, `409` |
| `DELETE` | `/api/usuarios/:id` | Elimina un usuario (si no tiene viajes ni reservas) | `204`, `400`, `404`, `409` |

**Validaciones:**
- `nombre`: texto obligatorio no vacío.
- `email`: texto obligatorio, formato de correo válido y único en la tabla (`409` si ya existe).
- `zona`: texto obligatorio no vacío.
- `turno`: obligatorio; solo `mañana`, `tarde` o `noche`.

### Endpoints de Viajes (`/api/viajes`)

| Método | Ruta | Descripción | Códigos |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/viajes` | Lista viajes (con nombre del conductor, `plazas_ocupadas` y `plazas_disponibles`). Filtros opcionales: `?fecha=&turno=&zona_origen=` | `200`, `400` |
| `GET` | `/api/viajes/:id` | Obtiene un viaje por su `id` | `200`, `400`, `404` |
| `POST` | `/api/viajes` | Crea un viaje | `201`, `400`, `404` |
| `PUT` | `/api/viajes/:id` | Actualiza un viaje | `200`, `400`, `404`, `409` |
| `DELETE` | `/api/viajes/:id` | Elimina un viaje (y sus reservas en cascada) | `204`, `400`, `404` |

**Validaciones:**
- `conductor_id`: entero positivo obligatorio; debe existir en `usuarios` (`404` si no existe).
- `fecha`: texto obligatorio en formato `YYYY-MM-DD` correspondiente a una fecha real.
- `turno`: obligatorio; solo `mañana`, `tarde` o `noche`.
- `zona_origen`: texto obligatorio no vacío.
- `plazas_totales`: entero obligatorio mayor o igual a `1`.
- Al actualizar (`PUT`): si `plazas_totales` es menor que el número de reservas ya `aceptada`s del viaje, devolver `409`. Si se cambia `conductor_id` a un usuario que ya tenía una reserva como pasajero en ese viaje, devolver `409`.

### Endpoints de Reservas (`/api/reservas`)

| Método | Ruta | Descripción | Códigos |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reservas` | Lista reservas (con datos básicos del viaje y pasajero). Filtros opcionales: `?viaje_id=&pasajero_id=&estado=` | `200`, `400` |
| `GET` | `/api/reservas/:id` | Obtiene una reserva por su `id` | `200`, `400`, `404` |
| `POST` | `/api/reservas` | Crea una reserva (estado por defecto: `pendiente`) | `201`, `400`, `404`, `409` |
| `PUT` | `/api/reservas/:id` | Actualiza completamente una reserva (`viaje_id`, `pasajero_id`, `estado`) | `200`, `400`, `404`, `409` |
| `PATCH` | `/api/reservas/:id` | Actualiza parcialmente el `estado` de una reserva | `200`, `400`, `404`, `409` |
| `DELETE` | `/api/reservas/:id` | Elimina una reserva | `204`, `400`, `404` |

**Validaciones y reglas de negocio:**
- `viaje_id`: entero positivo obligatorio; debe existir en `viajes` (`404` si no existe).
- `pasajero_id`: entero positivo obligatorio; debe existir en `usuarios` (`404` si no existe).
- `estado`: opcional al crear (por defecto `pendiente`); solo `pendiente`, `aceptada` o `rechazada`.
- Si `pasajero_id` coincide con el `conductor_id` del viaje → `409`.
- Si ya existe otra reserva con el mismo `(viaje_id, pasajero_id)` → `409`.
- Si el estado resultante es `aceptada` (y antes no lo era, o cambió de viaje) y el viaje ya tiene `reservas_aceptadas >= plazas_totales` → `409`.

---

## 7. Criterios para comprobar que la aplicación funciona correctamente

1. **Base de datos y *seeds*:** las migraciones crean las tres tablas con claves foráneas y restricciones activas (`PRAGMA foreign_keys = ON`), y los *seeds* se cargan sin errores y son repetibles.
2. **Arquitectura modular:** el código está separado en `routes`, `controllers`, `services` y `middlewares`; `src/app.js` se puede importar sin abrir ningún puerto.
3. **CRUD completo:** funcionan las operaciones `GET`, `POST`, `PUT`, `PATCH` (en reservas) y `DELETE` para `usuarios`, `viajes` y `reservas` bajo el prefijo `/api`.
4. **Códigos HTTP y validaciones:** la API responde correctamente con `200`, `201`, `204`, `400`, `404` y `409` en cada caso previsto, usando un formato de error JSON consistente.
5. **Reglas de negocio verificadas:**
   - Se rechaza un email duplicado (`409`).
   - Se rechaza una segunda reserva del mismo usuario al mismo viaje (`409`).
   - Se rechaza que un conductor reserve su propio viaje (`409`).
   - Se rechaza aceptar una reserva cuando ya no quedan plazas libres (`409`).
   - Se rechaza reducir `plazas_totales` por debajo de las reservas ya aceptadas (`409`).
   - Se respeta la integridad referencial al borrar usuarios con registros asociados (`409`) y al borrar viajes con reservas (`204`, borrado en cascada).
6. **Pruebas automatizadas:** `npm test` ejecuta la suite de Jest y Supertest usando SQLite en memoria (`:memory:`) sin modificar la base de datos local, y todos los tests pasan en verde.
7. **Frontend operativo:** desde el navegador se pueden crear, listar, filtrar, editar y borrar usuarios, viajes y reservas, así como aceptar/rechazar reservas y ver los errores devueltos por la API sin recargar la página.

---

## 8. Plan de ejecución paso a paso

- [ ] **Paso 1:** Inicializar `package.json`, `.gitignore` e instalar las dependencias (`express`, `knex`, `sqlite3`) y dependencias de desarrollo (`jest`, `supertest`, `nodemon`).
- [ ] **Paso 2:** Configurar `knexfile.js` (entornos `development` y `test` en `:memory:`, con `PRAGMA foreign_keys = ON`) y `src/db/knex.js`.
- [ ] **Paso 3:** Crear la migración `001_create_tables.js` para `usuarios`, `viajes` y `reservas` con claves foráneas y restricciones, y el *seed* `001_initial_data.js`.
- [ ] **Paso 4:** Añadir scripts en `package.json` (`start`, `dev`, `migrate`, `seed`, `test`) y ejecutar la migración y el *seed* en desarrollo para comprobar la base de datos.
- [ ] **Paso 5:** Crear utilidades y middlewares base: `AppError.js`, `validate.js`, `notFound.js` y `errorHandler.js`.
- [ ] **Paso 6:** Implementar la capa completa de **usuarios** (`service`, `controller`, `routes`).
- [ ] **Paso 7:** Implementar la capa completa de **viajes** (`service`, `controller`, `routes`), incluyendo filtros y cálculo de plazas ocupadas/disponibles.
- [ ] **Paso 8:** Implementar la capa completa de **reservas** (`service`, `controller`, `routes`) con todas las reglas de negocio (no auto-reserva, no duplicados, límite de plazas).
- [ ] **Paso 9:** Crear `src/routes/index.js`, `src/app.js` (exportable sin arrancar el servidor) y `src/server.js`.
- [ ] **Paso 10:** Configurar Jest (`setup.js` con SQLite en memoria) y escribir las pruebas de integración con Supertest para `usuarios`, `viajes`, `reservas` y reglas de negocio.
- [ ] **Paso 11:** Ejecutar `npm test` y corregir cualquier fallo hasta que todas las pruebas pasen.
- [ ] **Paso 12:** Crear el frontend en `public/` (`index.html`, `styles.css`, `js/api.js` y `js/app.js`) conectado a `/api` mediante `fetch`.
- [ ] **Paso 13:** Probar manualmente la aplicación completa en el navegador y verificar todos los criterios de aceptación del apartado 7.
