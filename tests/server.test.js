process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db/knex');

beforeAll(async () => {
  await db.migrate.latest();
});

beforeEach(async () => {
  await db.seed.run();
});

afterAll(async () => {
  await db.destroy();
});

describe('Middlewares generales y seguridad', () => {
  test('devuelve 404 genérico sin reflejar la ruta inexistente', async () => {
    const res = await request(app).get('/api/no-existe-<script>');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Ruta no encontrada' });
  });

  test('devuelve 400 si el cuerpo JSON está malformado', async () => {
    const res = await request(app)
      .post('/api/usuarios')
      .set('Content-Type', 'application/json')
      .send('{ "nombre": "Ana" ');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('incluye cabeceras de seguridad básicas y oculta X-Powered-By', async () => {
    const res = await request(app).get('/api/usuarios');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['content-security-policy']).toBe("default-src 'self'");
  });
});

describe('Endpoints de Usuarios (/api/usuarios)', () => {
  test('GET /api/usuarios lista todos los usuarios del seed', async () => {
    const res = await request(app).get('/api/usuarios');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(6);
    expect(res.body[0]).toMatchObject({
      id: 1,
      nombre: 'Ana García',
      email: 'ana.garcia@empresa.com',
    });
  });

  test('GET /api/usuarios/:id devuelve un usuario existente', async () => {
    const res = await request(app).get('/api/usuarios/2');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: 2,
      nombre: 'Carlos López',
      turno: 'tarde',
    });
  });

  test('GET /api/usuarios/:id devuelve 404 si el usuario no existe', async () => {
    const res = await request(app).get('/api/usuarios/999');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Usuario no encontrado' });
  });

  test('GET /api/usuarios/:id devuelve 400 si el id tiene letras', async () => {
    const res = await request(app).get('/api/usuarios/abc');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('POST /api/usuarios crea un usuario válido', async () => {
    const nuevo = {
      nombre: 'Marta Pérez',
      email: 'Marta.Perez@Empresa.com',
      zona: 'Centro',
      turno: 'mañana',
    };
    const res = await request(app).post('/api/usuarios').send(nuevo);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      nombre: 'Marta Pérez',
      email: 'marta.perez@empresa.com',
      zona: 'Centro',
      turno: 'mañana',
    });
    expect(res.body.id).toBeDefined();
  });

  test('POST /api/usuarios devuelve 400 si faltan datos o son inválidos', async () => {
    const res = await request(app).post('/api/usuarios').send({
      nombre: '',
      email: 'correo-malo',
      turno: 'madrugada',
    });
    expect(res.status).toBe(400);
    expect(res.body.detalles.length).toBeGreaterThanOrEqual(3);
  });

  test('POST /api/usuarios devuelve 400 si el nombre supera los 100 caracteres', async () => {
    const res = await request(app).post('/api/usuarios').send({
      nombre: 'a'.repeat(101),
      email: 'largo@empresa.com',
      zona: 'Norte',
      turno: 'mañana',
    });
    expect(res.status).toBe(400);
    expect(res.body.detalles).toContain('El campo nombre no puede superar los 100 caracteres');
  });

  test('POST /api/usuarios devuelve 409 si el email está repetido', async () => {
    const res = await request(app).post('/api/usuarios').send({
      nombre: 'Duplicada',
      email: 'ana.garcia@empresa.com',
      zona: 'Norte',
      turno: 'mañana',
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/email/i);
  });

  test('PUT /api/usuarios/:id actualiza un usuario existente manteniendo su email', async () => {
    const res = await request(app).put('/api/usuarios/1').send({
      nombre: 'Ana García Actualizada',
      email: 'ana.garcia@empresa.com',
      zona: 'Oeste',
      turno: 'tarde',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: 1,
      nombre: 'Ana García Actualizada',
      zona: 'Oeste',
      turno: 'tarde',
    });
  });

  test('PUT /api/usuarios/:id devuelve 409 si usa el email de otro usuario', async () => {
    const res = await request(app).put('/api/usuarios/1').send({
      nombre: 'Ana García',
      email: 'carlos.lopez@empresa.com',
      zona: 'Norte',
      turno: 'mañana',
    });
    expect(res.status).toBe(409);
  });

  test('PUT /api/usuarios/:id devuelve 404 si el usuario no existe', async () => {
    const res = await request(app).put('/api/usuarios/999').send({
      nombre: 'Fantasma',
      email: 'fantasma@empresa.com',
      zona: 'Norte',
      turno: 'mañana',
    });
    expect(res.status).toBe(404);
  });

  test('PUT /api/usuarios/:id devuelve 400 si el id es inválido o faltan datos', async () => {
    const resId = await request(app).put('/api/usuarios/xyz').send({
      nombre: 'Test',
      email: 'test@empresa.com',
      zona: 'Norte',
      turno: 'mañana',
    });
    expect(resId.status).toBe(400);

    const resBody = await request(app).put('/api/usuarios/1').send({ nombre: 'Incompleto' });
    expect(resBody.status).toBe(400);
  });

  test('DELETE /api/usuarios/:id borra un usuario sin viajes ni reservas', async () => {
    const creado = await request(app).post('/api/usuarios').send({
      nombre: 'Temporal',
      email: 'temporal@empresa.com',
      zona: 'Sur',
      turno: 'noche',
    });
    const res = await request(app).delete(`/api/usuarios/${creado.body.id}`);
    expect(res.status).toBe(204);

    const check = await request(app).get(`/api/usuarios/${creado.body.id}`);
    expect(check.status).toBe(404);
  });

  test('DELETE /api/usuarios/:id devuelve 409 si el usuario tiene viajes asociados', async () => {
    const res = await request(app).delete('/api/usuarios/1');
    expect(res.status).toBe(409);
  });

  test('DELETE /api/usuarios/:id devuelve 404 si el usuario no existe y 400 si el id es inválido', async () => {
    expect((await request(app).delete('/api/usuarios/999')).status).toBe(404);
    expect((await request(app).delete('/api/usuarios/abc')).status).toBe(400);
  });
});

describe('Endpoints de Viajes (/api/viajes)', () => {
  test('GET /api/viajes lista los viajes con conductor y plazas calculadas', async () => {
    const res = await request(app).get('/api/viajes');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
    expect(res.body[1]).toMatchObject({
      id: 2,
      conductor_nombre: 'Carlos López',
      plazas_totales: 1,
      plazas_ocupadas: 1,
      plazas_disponibles: 0,
    });
  });

  test('GET /api/viajes filtra por turno, fecha y zona_origen', async () => {
    const porTurno = await request(app).get('/api/viajes?turno=tarde');
    expect(porTurno.status).toBe(200);
    expect(porTurno.body).toHaveLength(1);
    expect(porTurno.body[0].id).toBe(2);

    const porFecha = await request(app).get('/api/viajes?fecha=2026-12-28');
    expect(porFecha.status).toBe(200);
    expect(porFecha.body).toHaveLength(2);

    const porZona = await request(app).get('/api/viajes?zona_origen=norte');
    expect(porZona.status).toBe(200);
    expect(porZona.body).toHaveLength(2);
  });

  test('GET /api/viajes devuelve 400 con filtros inválidos o repetidos', async () => {
    expect((await request(app).get('/api/viajes?turno=invalido')).status).toBe(400);
    expect((await request(app).get('/api/viajes?fecha=2026-02-30')).status).toBe(400);
    expect((await request(app).get('/api/viajes?turno=ma%C3%B1ana&turno=tarde')).status).toBe(400);
  });

  test('GET /api/viajes/:id devuelve el viaje, 404 si no existe y 400 si el id es inválido', async () => {
    const ok = await request(app).get('/api/viajes/1');
    expect(ok.status).toBe(200);
    expect(ok.body.id).toBe(1);

    expect((await request(app).get('/api/viajes/999')).status).toBe(404);
    expect((await request(app).get('/api/viajes/abc')).status).toBe(400);
  });

  test('POST /api/viajes crea un viaje válido', async () => {
    const res = await request(app).post('/api/viajes').send({
      conductor_id: 1,
      fecha: '2026-12-31',
      turno: 'mañana',
      zona_origen: 'Este',
      plazas_totales: 3,
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      conductor_id: 1,
      conductor_nombre: 'Ana García',
      plazas_totales: 3,
      plazas_ocupadas: 0,
      plazas_disponibles: 3,
    });
  });

  test('POST /api/viajes devuelve 400 si faltan datos o son inválidos', async () => {
    const res = await request(app).post('/api/viajes').send({
      conductor_id: 'uno',
      fecha: '2026-02-30',
      turno: 'noche',
      zona_origen: '',
      plazas_totales: 0,
    });
    expect(res.status).toBe(400);
    expect(res.body.detalles.length).toBeGreaterThanOrEqual(4);
  });

  test('POST /api/viajes devuelve 404 si el conductor no existe', async () => {
    const res = await request(app).post('/api/viajes').send({
      conductor_id: 999,
      fecha: '2026-12-31',
      turno: 'mañana',
      zona_origen: 'Norte',
      plazas_totales: 2,
    });
    expect(res.status).toBe(404);
  });

  test('PUT /api/viajes/:id actualiza un viaje válido (incluso manteniendo conductor_id)', async () => {
    const res = await request(app).put('/api/viajes/1').send({
      conductor_id: 1,
      fecha: '2026-12-28',
      turno: 'tarde',
      zona_origen: 'Oeste',
      plazas_totales: 4,
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: 1,
      conductor_id: 1,
      turno: 'tarde',
      zona_origen: 'Oeste',
      plazas_totales: 4,
    });
  });

  test('PUT /api/viajes/:id devuelve 400 si intentan cambiar el conductor', async () => {
    const res = await request(app).put('/api/viajes/1').send({
      conductor_id: 2,
      fecha: '2026-12-28',
      turno: 'mañana',
      zona_origen: 'Norte',
      plazas_totales: 3,
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/conductor/i);
  });

  test('PUT /api/viajes/:id devuelve 409 si baja las plazas por debajo de las aceptadas', async () => {
    // El viaje 1 ya tiene 1 aceptada (id 1); aceptamos la reserva 2 para tener 2 aceptadas
    const acepta = await request(app).put('/api/reservas/2').send({ estado: 'aceptada' });
    expect(acepta.status).toBe(200);

    const res = await request(app).put('/api/viajes/1').send({
      fecha: '2026-12-28',
      turno: 'mañana',
      zona_origen: 'Norte',
      plazas_totales: 1,
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/plazas/i);
  });

  test('PUT /api/viajes/:id devuelve 404 si no existe y 400 con id inválido o datos faltantes', async () => {
    const res404 = await request(app).put('/api/viajes/999').send({
      fecha: '2026-12-28',
      turno: 'mañana',
      zona_origen: 'Norte',
      plazas_totales: 2,
    });
    expect(res404.status).toBe(404);
    expect((await request(app).put('/api/viajes/abc').send({})).status).toBe(400);
    expect((await request(app).put('/api/viajes/1').send({ fecha: 'mal' })).status).toBe(400);
  });

  test('DELETE /api/viajes/:id borra un viaje y sus reservas en cascada', async () => {
    // El viaje 1 tiene las reservas 1 y 2
    const res = await request(app).delete('/api/viajes/1');
    expect(res.status).toBe(204);

    expect((await request(app).get('/api/viajes/1')).status).toBe(404);
    expect((await request(app).get('/api/reservas/1')).status).toBe(404);
    expect((await request(app).get('/api/reservas/2')).status).toBe(404);
  });

  test('DELETE /api/viajes/:id devuelve 404 si no existe y 400 si el id es inválido', async () => {
    expect((await request(app).delete('/api/viajes/999')).status).toBe(404);
    expect((await request(app).delete('/api/viajes/abc')).status).toBe(400);
  });
});

describe('Endpoints de Reservas (/api/reservas)', () => {
  test('GET /api/reservas lista todas las reservas del seed', async () => {
    const res = await request(app).get('/api/reservas');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(5);
    expect(res.body[0]).toHaveProperty('pasajero_nombre');
    expect(res.body[0]).toHaveProperty('viaje_fecha');
  });

  test('GET /api/reservas/:id devuelve la reserva, 404 si no existe y 400 si el id es inválido', async () => {
    const ok = await request(app).get('/api/reservas/1');
    expect(ok.status).toBe(200);
    expect(ok.body.id).toBe(1);

    expect((await request(app).get('/api/reservas/999')).status).toBe(404);
    expect((await request(app).get('/api/reservas/abc')).status).toBe(400);
  });

  test('POST /api/reservas crea una reserva pendiente por defecto', async () => {
    const res = await request(app).post('/api/reservas').send({
      viaje_id: 4,
      pasajero_id: 1,
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      viaje_id: 4,
      pasajero_id: 1,
      estado: 'pendiente',
    });
  });

  test('POST /api/reservas devuelve 400 si faltan datos o el estado es inválido', async () => {
    const res = await request(app).post('/api/reservas').send({
      viaje_id: 'x',
      estado: 'cancelada',
    });
    expect(res.status).toBe(400);
    expect(res.body.detalles.length).toBeGreaterThanOrEqual(3);
  });

  test('POST /api/reservas devuelve 404 si el viaje o el pasajero no existen', async () => {
    const sinViaje = await request(app).post('/api/reservas').send({
      viaje_id: 999,
      pasajero_id: 1,
    });
    expect(sinViaje.status).toBe(404);

    const sinPasajero = await request(app).post('/api/reservas').send({
      viaje_id: 1,
      pasajero_id: 999,
    });
    expect(sinPasajero.status).toBe(404);
  });

  test('POST /api/reservas devuelve 409 si el conductor intenta reservar su propio viaje', async () => {
    const res = await request(app).post('/api/reservas').send({
      viaje_id: 1,
      pasajero_id: 1,
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/conductor/i);
  });

  test('POST /api/reservas devuelve 409 si la misma persona reserva dos veces el mismo viaje', async () => {
    // La reserva 1 del seed ya es (viaje_id: 1, pasajero_id: 4)
    const res = await request(app).post('/api/reservas').send({
      viaje_id: 1,
      pasajero_id: 4,
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/ya tiene una reserva/i);
  });

  test('POST /api/reservas devuelve 409 si se crea directamente aceptada en un viaje lleno', async () => {
    // El viaje 2 tiene 1 plaza y ya tiene la reserva 3 aceptada
    const res = await request(app).post('/api/reservas').send({
      viaje_id: 2,
      pasajero_id: 1,
      estado: 'aceptada',
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/plazas/i);
  });

  test('PUT /api/reservas/:id solo cambia el estado e ignora otros campos', async () => {
    const res = await request(app).put('/api/reservas/5').send({
      viaje_id: 1,
      pasajero_id: 1,
      estado: 'aceptada',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: 5,
      viaje_id: 3,
      pasajero_id: 6,
      estado: 'aceptada',
    });
  });

  test('PUT /api/reservas/:id devuelve 409 al aceptar una reserva en un viaje lleno', async () => {
    // En el viaje 2 (1/1 lleno), la reserva 4 está rechazada; intentar aceptarla debe fallar
    const res = await request(app).put('/api/reservas/4').send({ estado: 'aceptada' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/plazas/i);
  });

  test('PUT /api/reservas/:id devuelve 400 con id o estado inválidos y 404 si no existe', async () => {
    expect((await request(app).put('/api/reservas/abc').send({ estado: 'aceptada' })).status).toBe(400);
    expect((await request(app).put('/api/reservas/5').send({ estado: 'otra' })).status).toBe(400);
    expect((await request(app).put('/api/reservas/999').send({ estado: 'aceptada' })).status).toBe(404);
  });

  test('DELETE /api/reservas/:id borra una reserva existente', async () => {
    const res = await request(app).delete('/api/reservas/5');
    expect(res.status).toBe(204);
    expect((await request(app).get('/api/reservas/5')).status).toBe(404);
  });

  test('DELETE /api/reservas/:id devuelve 404 si no existe y 400 si el id es inválido', async () => {
    expect((await request(app).delete('/api/reservas/999')).status).toBe(404);
    expect((await request(app).delete('/api/reservas/abc')).status).toBe(400);
  });
});
