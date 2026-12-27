---
name: normas-api
description: >-
  Define las normas de diseño, validación y respuesta de errores para la API REST
  del proyecto de viajes compartidos (prefijo /api, rutas en plural, métodos HTTP,
  códigos de estado y arquitectura por capas). Usar siempre que se cree, modifique
  o revise una ruta, controlador, servicio o middleware de la API.
---

# Normas de la API REST

## 1. Arquitectura por capas

Separar siempre las responsabilidades:

- `src/routes/*.routes.js`: define las rutas con sus middlewares de validación y llama al controlador.
- `src/controllers/*.controller.js`: lee `req`, llama al servicio, devuelve la respuesta HTTP con el código correcto y pasa errores con `next(err)`. No contiene lógica de negocio ni consultas a base de datos.
- `src/services/*.service.js`: aplica las reglas de negocio y consulta SQLite con Knex. Lanza errores usando `AppError(statusCode, message, detalles)`.
- `src/middlewares/`: validaciones de entrada (`validate.js`), ruta no encontrada (`notFound.js`) y manejador centralizado de errores (`errorHandler.js`).

## 2. Nombres de rutas

- Todas las rutas llevan el prefijo `/api`.
- Recursos siempre en **plural, minúsculas y sin verbos**:
  - `/api/usuarios` y `/api/usuarios/:id`
  - `/api/viajes` y `/api/viajes/:id`
  - `/api/reservas` y `/api/reservas/:id`
- Solo se admiten filtros por *query string* en el listado de viajes: `GET /api/viajes?fecha=&turno=&zona_origen=`.

## 3. Métodos HTTP

No usar `PATCH`. Utilizar únicamente:

| Método | Uso | Código si todo va bien |
| :--- | :--- | :--- |
| `GET` | Listar recursos o obtener uno por `:id` | `200 OK` |
| `POST` | Crear un recurso nuevo (devolver el registro creado) | `201 Created` |
| `PUT` | Actualizar un recurso existente (devolver el registro actualizado) | `200 OK` |
| `DELETE` | Eliminar un recurso (sin cuerpo en la respuesta) | `204 No Content` |

Reglas específicas del proyecto:
- En `PUT /api/viajes/:id`: solo se actualizan `fecha`, `turno`, `zona_origen` y `plazas_totales`; **no se permite cambiar `conductor_id`**.
- En `PUT /api/reservas/:id`: solo se actualiza `estado`.

## 4. Validación de datos

- Validar siempre el parámetro `:id`: debe ser un entero positivo; si no, responder `400`.
- Seleccionar explícitamente solo los campos permitidos del `req.body` (nunca pasar `req.body` directamente a Knex).
- Comprobar tipos, formatos y valores permitidos:
  - `nombre`, `zona`, `zona_origen`: texto obligatorio no vacío (aplicar `trim()`).
  - `email`: formato de correo válido y único en `usuarios`.
  - `fecha`: formato real `YYYY-MM-DD`.
  - `turno`: solo `mañana`, `tarde` o `noche`.
  - `plazas_totales`: entero `>= 1`.
  - `conductor_id`, `viaje_id`, `pasajero_id`: enteros positivos que existan en su tabla (`404` si no existen).
  - `estado`: solo `pendiente`, `aceptada` o `rechazada` (por defecto `pendiente` al crear).
- Validar reglas de negocio en la capa `services`:
  - Email duplicado → `409`.
  - Reserva duplicada `(viaje_id, pasajero_id)` → `409`.
  - Conductor reservando su propio viaje → `409`.
  - Aceptar más reservas que `plazas_totales` → `409`.
  - Reducir `plazas_totales` por debajo de las reservas ya `aceptada`s → `409`.
  - Borrar un usuario con viajes o reservas asociados (`RESTRICT`) → `409`.

## 5. Respuestas de error y códigos HTTP

Todos los errores pasan por `errorHandler.js` y devuelven JSON con formato uniforme:

```json
{
  "error": "Descripción clara del problema",
  "detalles": ["Mensaje opcional por cada campo inválido"]
}
```

Códigos permitidos:
- `200`: lectura o actualización correcta.
- `201`: creación correcta.
- `204`: borrado correcto (sin cuerpo).
- `400`: datos inválidos, campos obligatorios faltantes, ID no numérico, formato incorrecto o JSON malformado.
- `404`: ruta inexistente, recurso no encontrado o entidad referenciada (`conductor_id`, `viaje_id`, `pasajero_id`) inexistente.
- `409`: conflicto de integridad o de regla de negocio.
- `500`: error inesperado (mensaje genérico, sin exponer trazas ni detalles internos de SQL).

## 6. Ejemplo corto de endpoint bien hecho (`GET /api/usuarios/:id`)

```js
// src/routes/usuarios.routes.js
router.get('/:id', validateId, usuariosController.obtenerPorId);

// src/controllers/usuarios.controller.js
async function obtenerPorId(req, res, next) {
  try {
    const usuario = await usuariosService.obtenerPorId(req.params.id);
    res.status(200).json(usuario);
  } catch (err) {
    next(err);
  }
}

// src/services/usuarios.service.js
async function obtenerPorId(id) {
  const usuario = await db('usuarios').where({ id }).first();
  if (!usuario) {
    throw new AppError(404, 'Usuario no encontrado');
  }
  return usuario;
}
```

## 7. Comprobación rápida

Antes de dar por terminado un endpoint, verificar que:
1. Sigue el prefijo `/api`, el plural y el método HTTP correcto (sin `PATCH`).
2. Valida `:id` y los campos permitidos de `req.body` (y *query* en `GET /api/viajes`).
3. Las reglas de negocio viven en `services` y devuelven `AppError` con el código HTTP exacto.
4. No devuelve trazas internas ni consulta SQL directamente desde `routes` o `controllers`.
