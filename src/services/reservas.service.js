const db = require('../db/knex');
const AppError = require('../utils/AppError');

function consultaBaseReservas(knexClient = db) {
  return knexClient('reservas as r')
    .join('viajes as v', 'r.viaje_id', 'v.id')
    .join('usuarios as p', 'r.pasajero_id', 'p.id')
    .select(
      'r.id',
      'r.viaje_id',
      'r.pasajero_id',
      'r.estado',
      'v.fecha as viaje_fecha',
      'v.turno as viaje_turno',
      'v.zona_origen as viaje_zona_origen',
      'p.nombre as pasajero_nombre',
      'p.email as pasajero_email'
    );
}

async function contarAceptadas(trx, viajeId) {
  const resultado = await trx('reservas')
    .where({ viaje_id: viajeId, estado: 'aceptada' })
    .count('id as total')
    .first();
  return Number(resultado.total);
}

async function listar() {
  return consultaBaseReservas().orderBy('r.id', 'asc');
}

async function obtenerPorId(id, knexClient = db) {
  const reserva = await consultaBaseReservas(knexClient).where('r.id', id).first();
  if (!reserva) {
    throw new AppError(404, 'Reserva no encontrada');
  }
  return reserva;
}

async function crear(datos) {
  const nuevoId = await db.transaction(async (trx) => {
    const viaje = await trx('viajes').where({ id: datos.viaje_id }).first();
    if (!viaje) {
      throw new AppError(404, 'El viaje indicado no existe');
    }

    const pasajero = await trx('usuarios').where({ id: datos.pasajero_id }).first();
    if (!pasajero) {
      throw new AppError(404, 'El pasajero indicado no existe');
    }

    if (viaje.conductor_id === datos.pasajero_id) {
      throw new AppError(409, 'Un conductor no puede reservar plaza en su propio viaje');
    }

    const duplicada = await trx('reservas')
      .where({ viaje_id: datos.viaje_id, pasajero_id: datos.pasajero_id })
      .first();
    if (duplicada) {
      throw new AppError(409, 'El usuario ya tiene una reserva para este viaje');
    }

    if (datos.estado === 'aceptada') {
      const aceptadas = await contarAceptadas(trx, datos.viaje_id);
      if (aceptadas >= viaje.plazas_totales) {
        throw new AppError(409, 'No quedan plazas disponibles en este viaje');
      }
    }

    const [id] = await trx('reservas').insert({
      viaje_id: datos.viaje_id,
      pasajero_id: datos.pasajero_id,
      estado: datos.estado,
    });

    return id;
  });

  return obtenerPorId(nuevoId);
}

async function actualizar(id, datos) {
  await db.transaction(async (trx) => {
    const reservaActual = await trx('reservas').where({ id }).first();
    if (!reservaActual) {
      throw new AppError(404, 'Reserva no encontrada');
    }

    if (datos.estado === 'aceptada' && reservaActual.estado !== 'aceptada') {
      const viaje = await trx('viajes').where({ id: reservaActual.viaje_id }).first();
      const aceptadas = await contarAceptadas(trx, reservaActual.viaje_id);
      if (aceptadas >= viaje.plazas_totales) {
        throw new AppError(409, 'No quedan plazas disponibles en este viaje');
      }
    }

    await trx('reservas').where({ id }).update({ estado: datos.estado });
  });

  return obtenerPorId(id);
}

async function eliminar(id) {
  const eliminadas = await db('reservas').where({ id }).del();
  if (eliminadas === 0) {
    throw new AppError(404, 'Reserva no encontrada');
  }
}

module.exports = {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  eliminar,
};
