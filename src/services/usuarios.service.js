const db = require('../db/knex');
const AppError = require('../utils/AppError');

async function listar() {
  return db('usuarios').select('id', 'nombre', 'email', 'zona', 'turno').orderBy('id', 'asc');
}

async function obtenerPorId(id) {
  const usuario = await db('usuarios')
    .select('id', 'nombre', 'email', 'zona', 'turno')
    .where({ id })
    .first();
  if (!usuario) {
    throw new AppError(404, 'Usuario no encontrado');
  }
  return usuario;
}

async function crear(datos) {
  const existente = await db('usuarios').where({ email: datos.email }).first();
  if (existente) {
    throw new AppError(409, 'Ya existe un usuario con ese email');
  }

  const [id] = await db('usuarios').insert({
    nombre: datos.nombre,
    email: datos.email,
    zona: datos.zona,
    turno: datos.turno,
  });

  return obtenerPorId(id);
}

async function actualizar(id, datos) {
  await obtenerPorId(id);

  const duplicado = await db('usuarios')
    .where({ email: datos.email })
    .andWhereNot({ id })
    .first();
  if (duplicado) {
    throw new AppError(409, 'Ya existe otro usuario con ese email');
  }

  await db('usuarios').where({ id }).update({
    nombre: datos.nombre,
    email: datos.email,
    zona: datos.zona,
    turno: datos.turno,
  });

  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);

  try {
    await db('usuarios').where({ id }).del();
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT') {
      throw new AppError(
        409,
        'No se puede eliminar el usuario porque tiene viajes o reservas asociados'
      );
    }
    throw err;
  }
}

module.exports = {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  eliminar,
};
