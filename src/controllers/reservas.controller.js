const reservasService = require('../services/reservas.service');

async function listar(req, res, next) {
  try {
    const reservas = await reservasService.listar();
    res.status(200).json(reservas);
  } catch (err) {
    next(err);
  }
}

async function obtenerPorId(req, res, next) {
  try {
    const reserva = await reservasService.obtenerPorId(req.params.id);
    res.status(200).json(reserva);
  } catch (err) {
    next(err);
  }
}

async function crear(req, res, next) {
  try {
    const nueva = await reservasService.crear(req.body);
    res.status(201).json(nueva);
  } catch (err) {
    next(err);
  }
}

async function actualizar(req, res, next) {
  try {
    const actualizada = await reservasService.actualizar(req.params.id, req.body);
    res.status(200).json(actualizada);
  } catch (err) {
    next(err);
  }
}

async function eliminar(req, res, next) {
  try {
    await reservasService.eliminar(req.params.id);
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
