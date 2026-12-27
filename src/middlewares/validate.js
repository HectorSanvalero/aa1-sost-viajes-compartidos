const AppError = require('../utils/AppError');

const TURNOS_VALIDOS = ['mañana', 'tarde', 'noche'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function obtenerObjetoBody(req) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return null;
  }
  return req.body;
}

function esEnteroPositivo(valor) {
  return typeof valor === 'string' && /^[1-9]\d*$/.test(valor) && Number.isSafeInteger(Number(valor));
}

function validateId(req, res, next) {
  const { id } = req.params;
  if (!esEnteroPositivo(id)) {
    return next(new AppError(400, 'El parámetro id debe ser un número entero positivo'));
  }
  req.params.id = Number(id);
  return next();
}

function validateUsuario(req, res, next) {
  const body = obtenerObjetoBody(req);
  if (!body) {
    return next(new AppError(400, 'El cuerpo de la petición debe ser un objeto JSON válido'));
  }

  const detalles = [];
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const zona = typeof body.zona === 'string' ? body.zona.trim() : '';
  const turno = typeof body.turno === 'string' ? body.turno.trim() : '';

  if (!nombre) {
    detalles.push('El campo nombre es obligatorio y debe ser texto no vacío');
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    detalles.push('El campo email es obligatorio y debe tener un formato válido');
  }
  if (!zona) {
    detalles.push('El campo zona es obligatorio y debe ser texto no vacío');
  }
  if (!TURNOS_VALIDOS.includes(turno)) {
    detalles.push('El campo turno debe ser mañana, tarde o noche');
  }

  if (detalles.length > 0) {
    return next(new AppError(400, 'Datos de usuario inválidos', detalles));
  }

  // Solo dejamos pasar los campos permitidos
  req.body = { nombre, email, zona, turno };
  return next();
}

module.exports = {
  TURNOS_VALIDOS,
  validateId,
  validateUsuario,
};
