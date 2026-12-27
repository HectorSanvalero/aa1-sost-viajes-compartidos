/**
 * @param {import('knex').Knex} knex
 */
exports.seed = async function seed(knex) {
  // Borrado en orden inverso para respetar las claves foráneas
  await knex('reservas').del();
  await knex('viajes').del();
  await knex('usuarios').del();

  await knex('usuarios').insert([
    { id: 1, nombre: 'Ana García', email: 'ana.garcia@empresa.com', zona: 'Norte', turno: 'mañana' },
    { id: 2, nombre: 'Carlos López', email: 'carlos.lopez@empresa.com', zona: 'Sur', turno: 'tarde' },
    { id: 3, nombre: 'Lucía Martín', email: 'lucia.martin@empresa.com', zona: 'Centro', turno: 'noche' },
    { id: 4, nombre: 'David Sánchez', email: 'david.sanchez@empresa.com', zona: 'Norte', turno: 'mañana' },
    { id: 5, nombre: 'Elena Ruiz', email: 'elena.ruiz@empresa.com', zona: 'Este', turno: 'tarde' },
    { id: 6, nombre: 'Javier Torres', email: 'javier.torres@empresa.com', zona: 'Oeste', turno: 'noche' },
  ]);

  await knex('viajes').insert([
    { id: 1, conductor_id: 1, fecha: '2026-12-28', turno: 'mañana', zona_origen: 'Norte', plazas_totales: 3 },
    { id: 2, conductor_id: 2, fecha: '2026-12-28', turno: 'tarde', zona_origen: 'Sur', plazas_totales: 1 },
    { id: 3, conductor_id: 3, fecha: '2026-12-29', turno: 'noche', zona_origen: 'Centro', plazas_totales: 2 },
    { id: 4, conductor_id: 4, fecha: '2026-12-30', turno: 'mañana', zona_origen: 'Norte', plazas_totales: 2 },
  ]);

  await knex('reservas').insert([
    { id: 1, viaje_id: 1, pasajero_id: 4, estado: 'aceptada' },
    { id: 2, viaje_id: 1, pasajero_id: 5, estado: 'pendiente' },
    { id: 3, viaje_id: 2, pasajero_id: 5, estado: 'aceptada' },
    { id: 4, viaje_id: 2, pasajero_id: 6, estado: 'rechazada' },
    { id: 5, viaje_id: 3, pasajero_id: 6, estado: 'pendiente' },
  ]);
};
