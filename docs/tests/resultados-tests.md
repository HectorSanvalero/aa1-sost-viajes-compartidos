# Resultados de las pruebas automatizadas (Jest + Supertest)

Fecha: 2026-12-27

## 1. Prueba de mutación (regla de plazas desactivada temporalmente)

Se desactivó temporalmente el control de `aceptadas >= viaje.plazas_totales` en `src/services/reservas.service.js` (tanto en `crear` como en `actualizar`) para comprobar que los tests detectan realmente el fallo.

```text
> aa1-sost-viajes-compartidos@1.0.0 test
> jest --no-color

FAIL tests/server.test.js
  Middlewares generales y seguridad
    √ devuelve 404 genérico sin reflejar la ruta inexistente (25 ms)
    √ devuelve 400 si el cuerpo JSON está malformado (14 ms)
    √ incluye cabeceras de seguridad básicas y oculta X-Powered-By (5 ms)
  Endpoints de Usuarios (/api/usuarios)
    √ GET /api/usuarios lista todos los usuarios del seed (4 ms)
    √ GET /api/usuarios/:id devuelve un usuario existente (4 ms)
    √ GET /api/usuarios/:id devuelve 404 si el usuario no existe (4 ms)
    √ GET /api/usuarios/:id devuelve 400 si el id tiene letras (4 ms)
    √ POST /api/usuarios crea un usuario válido (4 ms)
    √ POST /api/usuarios devuelve 400 si faltan datos o son inválidos (3 ms)
    √ POST /api/usuarios devuelve 400 si el nombre supera los 100 caracteres (3 ms)
    √ POST /api/usuarios devuelve 409 si el email está repetido (4 ms)
    √ PUT /api/usuarios/:id actualiza un usuario existente manteniendo su email (4 ms)
    √ PUT /api/usuarios/:id devuelve 409 si usa el email de otro usuario (3 ms)
    √ PUT /api/usuarios/:id devuelve 404 si el usuario no existe (4 ms)
    √ PUT /api/usuarios/:id devuelve 400 si el id es inválido o faltan datos (4 ms)
    √ DELETE /api/usuarios/:id borra un usuario sin viajes ni reservas (8 ms)
    √ DELETE /api/usuarios/:id devuelve 409 si el usuario tiene viajes asociados (3 ms)
    √ DELETE /api/usuarios/:id devuelve 404 si el usuario no existe y 400 si el id es inválido (4 ms)
  Endpoints de Viajes (/api/viajes)
    √ GET /api/viajes lista los viajes con conductor y plazas calculadas (4 ms)
    √ GET /api/viajes filtra por turno, fecha y zona_origen (7 ms)
    √ GET /api/viajes devuelve 400 con filtros inválidos o repetidos (6 ms)
    √ GET /api/viajes/:id devuelve el viaje, 404 si no existe y 400 si el id es inválido (7 ms)
    √ POST /api/viajes crea un viaje válido (4 ms)
    √ POST /api/viajes devuelve 400 si faltan datos o son inválidos (3 ms)
    √ POST /api/viajes devuelve 404 si el conductor no existe (3 ms)
    √ PUT /api/viajes/:id actualiza un viaje válido (incluso manteniendo conductor_id) (4 ms)
    √ PUT /api/viajes/:id devuelve 400 si intentan cambiar el conductor (4 ms)
    √ PUT /api/viajes/:id devuelve 409 si baja las plazas por debajo de las aceptadas (6 ms)
    √ PUT /api/viajes/:id devuelve 404 si no existe y 400 con id inválido o datos faltantes (6 ms)
    √ DELETE /api/viajes/:id borra un viaje y sus reservas en cascada (8 ms)
    √ DELETE /api/viajes/:id devuelve 404 si no existe y 400 si el id es inválido (5 ms)
  Endpoints de Reservas (/api/reservas)
    √ GET /api/reservas lista todas las reservas del seed (4 ms)
    √ GET /api/reservas/:id devuelve la reserva, 404 si no existe y 400 si el id es inválido (6 ms)
    √ POST /api/reservas crea una reserva pendiente por defecto (5 ms)
    √ POST /api/reservas devuelve 400 si faltan datos o el estado es inválido (4 ms)
    √ POST /api/reservas devuelve 404 si el viaje o el pasajero no existen (6 ms)
    √ POST /api/reservas devuelve 409 si el conductor intenta reservar su propio viaje (3 ms)
    √ POST /api/reservas devuelve 409 si la misma persona reserva dos veces el mismo viaje (4 ms)
    × POST /api/reservas devuelve 409 si se crea directamente aceptada en un viaje lleno (5 ms)
    √ PUT /api/reservas/:id solo cambia el estado e ignora otros campos (4 ms)
    × PUT /api/reservas/:id devuelve 409 al aceptar una reserva en un viaje lleno (6 ms)
    √ PUT /api/reservas/:id devuelve 400 con id o estado inválidos y 404 si no existe (7 ms)
    √ DELETE /api/reservas/:id borra una reserva existente (5 ms)
    √ DELETE /api/reservas/:id devuelve 404 si no existe y 400 si el id es inválido (5 ms)

  ● Endpoints de Reservas (/api/reservas) › POST /api/reservas devuelve 409 si se crea directamente aceptada en un viaje lleno

    expect(received).toBe(expected) // Object.is equality

    Expected: 409
    Received: 201

      440 |       estado: 'aceptada',
      441 |     });
    > 442 |     expect(res.status).toBe(409);
          |                        ^
      443 |     expect(res.body.error).toMatch(/plazas/i);
      444 |   });
      445 |

      at Object.toBe (tests/server.test.js:442:24)

  ● Endpoints de Reservas (/api/reservas) › PUT /api/reservas/:id devuelve 409 al aceptar una reserva en un viaje lleno

    expect(received).toBe(expected) // Object.is equality

    Expected: 409
    Received: 200

      462 |     // En el viaje 2 (1/1 lleno), la reserva 4 está rechazada; intentar aceptarla debe fallar
      463 |     const res = await request(app).put('/api/reservas/4').send({ estado: 'aceptada' });
    > 464 |     expect(res.status).toBe(409);
          |                        ^
      465 |     expect(res.body.error).toMatch(/plazas/i);
      466 |   });
      467 |

      at Object.toBe (tests/server.test.js:464:24)

Test Suites: 1 failed, 1 total
Tests:       2 failed, 42 passed, 44 total
Snapshots:   0 total
Time:        1.171 s, estimated 2 s
Ran all test suites.
```

## 2. Ejecución final con el código restaurado (todo en verde)

Se restauró `src/services/reservas.service.js` exactamente a su estado original y se volvió a ejecutar la suite completa.

```text
> aa1-sost-viajes-compartidos@1.0.0 test
> jest --no-color

PASS tests/server.test.js
  Middlewares generales y seguridad
    √ devuelve 404 genérico sin reflejar la ruta inexistente (27 ms)
    √ devuelve 400 si el cuerpo JSON está malformado (17 ms)
    √ incluye cabeceras de seguridad básicas y oculta X-Powered-By (5 ms)
  Endpoints de Usuarios (/api/usuarios)
    √ GET /api/usuarios lista todos los usuarios del seed (4 ms)
    √ GET /api/usuarios/:id devuelve un usuario existente (5 ms)
    √ GET /api/usuarios/:id devuelve 404 si el usuario no existe (5 ms)
    √ GET /api/usuarios/:id devuelve 400 si el id tiene letras (3 ms)
    √ POST /api/usuarios crea un usuario válido (4 ms)
    √ POST /api/usuarios devuelve 400 si faltan datos o son inválidos (4 ms)
    √ POST /api/usuarios devuelve 400 si el nombre supera los 100 caracteres (4 ms)
    √ POST /api/usuarios devuelve 409 si el email está repetido (3 ms)
    √ PUT /api/usuarios/:id actualiza un usuario existente manteniendo su email (4 ms)
    √ PUT /api/usuarios/:id devuelve 409 si usa el email de otro usuario (4 ms)
    √ PUT /api/usuarios/:id devuelve 404 si el usuario no existe (4 ms)
    √ PUT /api/usuarios/:id devuelve 400 si el id es inválido o faltan datos (4 ms)
    √ DELETE /api/usuarios/:id borra un usuario sin viajes ni reservas (7 ms)
    √ DELETE /api/usuarios/:id devuelve 409 si el usuario tiene viajes asociados (4 ms)
    √ DELETE /api/usuarios/:id devuelve 404 si el usuario no existe y 400 si el id es inválido (5 ms)
  Endpoints de Viajes (/api/viajes)
    √ GET /api/viajes lista los viajes con conductor y plazas calculadas (3 ms)
    √ GET /api/viajes filtra por turno, fecha y zona_origen (9 ms)
    √ GET /api/viajes devuelve 400 con filtros inválidos o repetidos (6 ms)
    √ GET /api/viajes/:id devuelve el viaje, 404 si no existe y 400 si el id es inválido (7 ms)
    √ POST /api/viajes crea un viaje válido (4 ms)
    √ POST /api/viajes devuelve 400 si faltan datos o son inválidos (3 ms)
    √ POST /api/viajes devuelve 404 si el conductor no existe (3 ms)
    √ PUT /api/viajes/:id actualiza un viaje válido (incluso manteniendo conductor_id) (5 ms)
    √ PUT /api/viajes/:id devuelve 400 si intentan cambiar el conductor (4 ms)
    √ PUT /api/viajes/:id devuelve 409 si baja las plazas por debajo de las aceptadas (6 ms)
    √ PUT /api/viajes/:id devuelve 404 si no existe y 400 con id inválido o datos faltantes (7 ms)
    √ DELETE /api/viajes/:id borra un viaje y sus reservas en cascada (10 ms)
    √ DELETE /api/viajes/:id devuelve 404 si no existe y 400 si el id es inválido (4 ms)
  Endpoints de Reservas (/api/reservas)
    √ GET /api/reservas lista todas las reservas del seed (5 ms)
    √ GET /api/reservas/:id devuelve la reserva, 404 si no existe y 400 si el id es inválido (7 ms)
    √ POST /api/reservas crea una reserva pendiente por defecto (4 ms)
    √ POST /api/reservas devuelve 400 si faltan datos o el estado es inválido (3 ms)
    √ POST /api/reservas devuelve 404 si el viaje o el pasajero no existen (6 ms)
    √ POST /api/reservas devuelve 409 si el conductor intenta reservar su propio viaje (4 ms)
    √ POST /api/reservas devuelve 409 si la misma persona reserva dos veces el mismo viaje (3 ms)
    √ POST /api/reservas devuelve 409 si se crea directamente aceptada en un viaje lleno (4 ms)
    √ PUT /api/reservas/:id solo cambia el estado e ignora otros campos (5 ms)
    √ PUT /api/reservas/:id devuelve 409 al aceptar una reserva en un viaje lleno (4 ms)
    √ PUT /api/reservas/:id devuelve 400 con id o estado inválidos y 404 si no existe (7 ms)
    √ DELETE /api/reservas/:id borra una reserva existente (5 ms)
    √ DELETE /api/reservas/:id devuelve 404 si no existe y 400 si el id es inválido (4 ms)

Test Suites: 1 passed, 1 total
Tests:       44 passed, 44 total
Snapshots:   0 total
Time:        1.003 s
Ran all test suites.
```
