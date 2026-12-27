const AppError = require('../utils/AppError');

const TURNOS_VALIDOS = ['mañana', 'tarde', 'noche'];
const ESTADOS_VALIDOS = ['pendiente', 'aceptada', 'rechazada'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FECHA_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TEXTO = 100;
const MAX_EMAIL = 150;

function obtenerObjetoBody(req) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return null;
  }
  return req.body;
}

function esEnteroPositivoStr(valor) {
  return typeof valor === 'string' && /^[1-9]\d*$/.test(valor) && Number.isSafeInteger(Number(valor));
}

function esEnteroPositivo(valor) {
  return typeof valor === 'number' && Number.isInteger(valor) && Number.isSafeInteger(valor) && valor >= 1;
}

function esFechaValida(valor) {
  if (typeof valor !== 'string' || !FECHA_REGEX.test(valor)) {
    return false;
  }
  const [anio, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
}

function validateId(req, res, next) {
  const { id } = req.params;
  if (!esEnteroPositivoStr(id)) {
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
  } else if (nombre.length > MAX_TEXTO) {
    detalles.push(`El campo nombre no puede superar los ${MAX_TEXTO} caracteres`);
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    detalles.push('El campo email es obligatorio y debe tener un formato válido');
  } else if (email.length > MAX_EMAIL) {
    detalles.push(`El campo email no puede superar los ${MAX_EMAIL} caracteres`);
  }
  if (!zona) {
    detalles.push('El campo zona es obligatorio y debe ser texto no vacío');
  } else if (zona.length > MAX_TEXTO) {
    detalles.push(`El campo zona no puede superar los ${MAX_TEXTO} caracteres`);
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

function validateFiltrosViajes(req, res, next) {
  const filtros = {};
  const detalles = [];
  const { fecha, turno, zona_origen: zonaOrigen } = req.query;

  if (fecha !== undefined && fecha !== '') {
    if (typeof fecha !== 'string' || !esFechaValida(fecha.trim())) {
      detalles.push('El filtro fecha debe tener un formato válido YYYY-MM-DD');
    } else {
      filtros.fecha = fecha.trim();
    }
  }

  if (turno !== undefined && turno !== '') {
    if (typeof turno !== 'string' || !TURNOS_VALIDOS.includes(turno.trim())) {
      detalles.push('El filtro turno debe ser mañana, tarde o noche');
    } else {
      filtros.turno = turno.trim();
    }
  }

  if (zonaOrigen !== undefined && zonaOrigen !== '') {
    if (typeof zonaOrigen !== 'string') {
      detalles.push('El filtro zona_origen debe ser texto');
    } else {
      const zonaLimpia = zonaOrigen.trim();
      if (zonaLimpia.length > MAX_TEXTO) {
        detalles.push(`El filtro zona_origen no puede superar los ${MAX_TEXTO} caracteres`);
      } else if (zonaLimpia) {
        filtros.zona_origen = zonaLimpia;
      }
    }
  }

  if (detalles.length > 0) {
    return next(new AppError(400, 'Filtros de viajes inválidos', detalles));
  }

  // En Express 5 req.query es de solo lectura, guardamos los filtros validados aparte
  req.filtrosViajes = filtros;
  return next();
}

function validarCamposComunesViaje(body, detalles) {
  const fecha = typeof body.fecha === 'string' ? body.fecha.trim() : '';
  const turno = typeof body.turno === 'string' ? body.turno.trim() : '';
  const zonaOrigen = typeof body.zona_origen === 'string' ? body.zona_origen.trim() : '';
  const plazasTotales = body.plazas_totales;

  if (!esFechaValida(fecha)) {
    detalles.push('El campo fecha es obligatorio y debe ser una fecha válida YYYY-MM-DD');
  }
  if (!TURNOS_VALIDOS.includes(turno)) {
    detalles.push('El campo turno debe ser mañana, tarde o noche');
  }
  if (!zonaOrigen) {
    detalles.push('El campo zona_origen es obligatorio y debe ser texto no vacío');
  } else if (zonaOrigen.length > MAX_TEXTO) {
    detalles.push(`El campo zona_origen no puede superar los ${MAX_TEXTO} caracteres`);
  }
  if (!esEnteroPositivo(plazasTotales)) {
    detalles.push('El campo plazas_totales es obligatorio y debe ser un entero mayor o igual a 1');
  }

  return { fecha, turno, zona_origen: zonaOrigen, plazas_totales: plazasTotales };
}

function validateViajeCreate(req, res, next) {
  const body = obtenerObjetoBody(req);
  if (!body) {
    return next(new AppError(400, 'El cuerpo de la petición debe ser un objeto JSON válido'));
  }

  const detalles = [];
  if (!esEnteroPositivo(body.conductor_id)) {
    detalles.push('El campo conductor_id es obligatorio y debe ser un entero positivo');
  }
  const comunes = validarCamposComunesViaje(body, detalles);

  if (detalles.length > 0) {
    return next(new AppError(400, 'Datos de viaje inválidos', detalles));
  }

  req.body = { conductor_id: body.conductor_id, ...comunes };
  return next();
}

function validateViajeUpdate(req, res, next) {
  const body = obtenerObjetoBody(req);
  if (!body) {
    return next(new AppError(400, 'El cuerpo de la petición debe ser un objeto JSON válido'));
  }

  const detalles = [];
  const comunes = validarCamposComunesViaje(body, detalles);

  if (detalles.length > 0) {
    return next(new AppError(400, 'Datos de viaje inválidos', detalles));
  }

  // Conservamos conductor_id solo si viene en el cuerpo para comprobar que no lo intentan cambiar
  const datos = { ...comunes };
  if (Object.prototype.hasOwnProperty.call(body, 'conductor_id')) {
    datos.conductor_id = body.conductor_id;
  }

  req.body = datos;
  return next();
}

function validateReservaCreate(req, res, next) {
  const body = obtenerObjetoBody(req);
  if (!body) {
    return next(new AppError(400, 'El cuerpo de la petición debe ser un objeto JSON válido'));
  }

  const detalles = [];
  if (!esEnteroPositivo(body.viaje_id)) {
    detalles.push('El campo viaje_id es obligatorio y debe ser un entero positivo');
  }
  if (!esEnteroPositivo(body.pasajero_id)) {
    detalles.push('El campo pasajero_id es obligatorio y debe ser un entero positivo');
  }

  let estado = 'pendiente';
  if (Object.prototype.hasOwnProperty.call(body, 'estado') && body.estado !== undefined) {
    estado = typeof body.estado === 'string' ? body.estado.trim() : '';
    if (!ESTADOS_VALIDOS.includes(estado)) {
      detalles.push('El campo estado debe ser pendiente, aceptada o rechazada');
    }
  }

  if (detalles.length > 0) {
    return next(new AppError(400, 'Datos de reserva inválidos', detalles));
  }

  req.body = {
    viaje_id: body.viaje_id,
    pasajero_id: body.pasajero_id,
    estado,
  };
  return next();
}

function validateReservaUpdate(req, res, next) {
  const body = obtenerObjetoBody(req);
  if (!body) {
    return next(new AppError(400, 'El cuerpo de la petición debe ser un objeto JSON válido'));
  }

  const estado = typeof body.estado === 'string' ? body.estado.trim() : '';
  if (!ESTADOS_VALIDOS.includes(estado)) {
    return next(
      new AppError(400, 'Datos de reserva inválidos', [
        'El campo estado es obligatorio y debe ser pendiente, aceptada o rechazada',
      ])
    );
  }

  // Al editar una reserva solo se permite cambiar su estado
  req.body = { estado };
  return next();
}

module.exports = {
  TURNOS_VALIDOS,
  ESTADOS_VALIDOS,
  validateId,
  validateUsuario,
  validateFiltrosViajes,
  validateViajeCreate,
  validateViajeUpdate,
  validateReservaCreate,
  validateReservaUpdate,
};
