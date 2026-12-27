const express = require('express');
const usuariosController = require('../controllers/usuarios.controller');
const { validateId, validateUsuario } = require('../middlewares/validate');

const router = express.Router();

router.get('/', usuariosController.listar);
router.get('/:id', validateId, usuariosController.obtenerPorId);
router.post('/', validateUsuario, usuariosController.crear);
router.put('/:id', validateId, validateUsuario, usuariosController.actualizar);
router.delete('/:id', validateId, usuariosController.eliminar);

module.exports = router;
