const db = require('../db/knex');
const AppError = require('../utils/AppError');

function consultaBaseViajes(knexClient = db) {
  return knexClient('viajes as v')
    .join('usuarios as u', 'v.conductor_id', 'u.id')
    .leftJoin('reservas as r', function joinReservasAceptadas() {
      this.on('v.id', '=', 'r.viaje_id').andOnVal('r.estado', '=', 'aceptada');
    })
    .select(
      'v.id',
      'v.conductor_id',
      'u.nombre as conductor_nombre',
      'v.fecha',
      'v.turno',
      'v.zona_origen',
      'v.plazas_totales'
    )
    .count('r.id as plazas_ocupadas')
    .groupBy('v.id');
}

function formatearViaje(fila) {
  const plazasOcupadas = Number(fila.plazas_ocupadas);
  return {
    id: fila.id,
    conductor_id: fila.conductor_id,
    conductor_nombre: fila.conductor_nombre,
    fecha: fila.fecha,
    turno: fila.turno,
    zona_origen: fila.zona_origen,
    plazas_totales: fila.plazas_totales,
    plazas_ocupadas: plazasOcupadas,
    plazas_disponibles: fila.plazas_totales - plazasOcupadas,
  };
}

async function listar(filtros = {}) {
  const query = consultaBaseViajes();

  if (filtros.fecha) {
    query.where('v.fecha', filtros.fecha);
  }
  if (filtros.turno) {
    query.where('v.turno', filtros.turno);
  }
  if (filtros.zona_origen) {
    query.whereRaw('LOWER(v.zona_origen) = LOWER(?)', [filtros.zona_origen]);
  }

  const filas = await query.orderBy('v.id', 'asc');
  return filas.map(formatearViaje);
}

async function obtenerPorId(id, knexClient = db) {
  const fila = await consultaBaseViajes(knexClient).where('v.id', id).first();
  if (!fila) {
    throw new AppError(404, 'Viaje no encontrado');
  }
  return formatearViaje(fila);
}

async function crear(datos) {
  const conductor = await db('usuarios').where({ id: datos.conductor_id }).first();
  if (!conductor) {
    throw new AppError(404, 'El conductor indicado no existe');
  }

  const [id] = await db('viajes').insert({
    conductor_id: datos.conductor_id,
    fecha: datos.fecha,
    turno: datos.turno,
    zona_origen: datos.zona_origen,
    plazas_totales: datos.plazas_totales,
  });

  return obtenerPorId(id);
}

async function actualizar(id, datos) {
  await db.transaction(async (trx) => {
    const viajeActual = await trx('viajes').where({ id }).first();
    if (!viajeActual) {
      throw new AppError(404, 'Viaje no encontrado');
    }

    if (
      Object.prototype.hasOwnProperty.call(datos, 'conductor_id') &&
      datos.conductor_id !== viajeActual.conductor_id
    ) {
      throw new AppError(400, 'No se puede cambiar el conductor de un viaje');
    }

    const resultado = await trx('reservas')
      .where({ viaje_id: id, estado: 'aceptada' })
      .count('id as total')
      .first();
    const aceptadas = Number(resultado.total);

    if (datos.plazas_totales < aceptadas) {
      throw new AppError(
        409,
        `No se pueden reducir las plazas totales a ${datos.plazas_totales} porque ya hay ${aceptadas} reservas aceptadas`
      );
    }

    await trx('viajes').where({ id }).update({
      fecha: datos.fecha,
      turno: datos.turno,
      zona_origen: datos.zona_origen,
      plazas_totales: datos.plazas_totales,
    });
  });

  return obtenerPorId(id);
}

async function eliminar(id) {
  const eliminados = await db('viajes').where({ id }).del();
  if (eliminados === 0) {
    throw new AppError(404, 'Viaje no encontrado');
  }
}

module.exports = {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  eliminar,
};
