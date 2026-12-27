/**
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  await knex.schema.createTable('usuarios', (table) => {
    table.increments('id').primary();
    table.string('nombre').notNullable();
    table.string('email').notNullable().unique();
    table.string('zona').notNullable();
    table.string('turno').notNullable().checkIn(['mañana', 'tarde', 'noche']);
  });

  await knex.schema.createTable('viajes', (table) => {
    table.increments('id').primary();
    table
      .integer('conductor_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('usuarios')
      .onDelete('RESTRICT');
    table.string('fecha').notNullable();
    table.string('turno').notNullable().checkIn(['mañana', 'tarde', 'noche']);
    table.string('zona_origen').notNullable();
    table.integer('plazas_totales').notNullable().checkPositive();
  });

  await knex.schema.createTable('reservas', (table) => {
    table.increments('id').primary();
    table
      .integer('viaje_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('viajes')
      .onDelete('CASCADE');
    table
      .integer('pasajero_id')
      .unsigned()
      .notNullable()
      .references('id')
      .inTable('usuarios')
      .onDelete('RESTRICT');
    table
      .string('estado')
      .notNullable()
      .defaultTo('pendiente')
      .checkIn(['pendiente', 'aceptada', 'rechazada']);
    table.unique(['viaje_id', 'pasajero_id']);
  });
};

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('reservas');
  await knex.schema.dropTableIfExists('viajes');
  await knex.schema.dropTableIfExists('usuarios');
};
