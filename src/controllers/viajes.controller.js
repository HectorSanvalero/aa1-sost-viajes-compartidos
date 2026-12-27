const viajesService = require('../services/viajes.service');

async function listar(req, res, next) {
  try {
    const viajes = await viajesService.listar(req.filtrosViajes);
    res.status(200).json(viajes);
  } catch (err) {
    next(err);
  }
}

async function obtenerPorId(req, res, next) {
  try {
    const viaje = await viajesService.obtenerPorId(req.params.id);
    res.status(200).json(viaje);
  } catch (err) {
    next(err);
  }
}

async function crear(req, res, next) {
  try {
    const nuevo = await viajesService.crear(req.body);
    res.status(201).json(nuevo);
  } catch (err) {
    next(err);
  }
}

async function actualizar(req, res, next) {
  try {
    const actualizado = await viajesService.actualizar(req.params.id, req.body);
    res.status(200).json(actualizado);
  } catch (err) {
    next(err);
  }
}

async function eliminar(req, res, next) {
  try {
    await viajesService.eliminar(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  eliminar,
};
