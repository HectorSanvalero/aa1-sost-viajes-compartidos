const usuariosService = require('../services/usuarios.service');

async function listar(req, res, next) {
  try {
    const usuarios = await usuariosService.listar();
    res.status(200).json(usuarios);
  } catch (err) {
    next(err);
  }
}

async function obtenerPorId(req, res, next) {
  try {
    const usuario = await usuariosService.obtenerPorId(req.params.id);
    res.status(200).json(usuario);
  } catch (err) {
    next(err);
  }
}

async function crear(req, res, next) {
  try {
    const nuevo = await usuariosService.crear(req.body);
    res.status(201).json(nuevo);
  } catch (err) {
    next(err);
  }
}

async function actualizar(req, res, next) {
  try {
    const actualizado = await usuariosService.actualizar(req.params.id, req.body);
    res.status(200).json(actualizado);
  } catch (err) {
    next(err);
  }
}

async function eliminar(req, res, next) {
  try {
    await usuariosService.eliminar(req.params.id);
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
