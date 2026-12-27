const express = require('express');
const viajesController = require('../controllers/viajes.controller');
const {
  validateId,
  validateFiltrosViajes,
  validateViajeCreate,
  validateViajeUpdate,
} = require('../middlewares/validate');

const router = express.Router();

router.get('/', validateFiltrosViajes, viajesController.listar);
router.get('/:id', validateId, viajesController.obtenerPorId);
router.post('/', validateViajeCreate, viajesController.crear);
router.put('/:id', validateId, validateViajeUpdate, viajesController.actualizar);
router.delete('/:id', validateId, viajesController.eliminar);

module.exports = router;
