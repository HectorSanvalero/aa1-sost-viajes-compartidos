const express = require('express');
const reservasController = require('../controllers/reservas.controller');
const {
  validateId,
  validateReservaCreate,
  validateReservaUpdate,
} = require('../middlewares/validate');

const router = express.Router();

router.get('/', reservasController.listar);
router.get('/:id', validateId, reservasController.obtenerPorId);
router.post('/', validateReservaCreate, reservasController.crear);
router.put('/:id', validateId, validateReservaUpdate, reservasController.actualizar);
router.delete('/:id', validateId, reservasController.eliminar);

module.exports = router;
