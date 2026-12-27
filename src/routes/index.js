const express = require('express');
const usuariosRoutes = require('./usuarios.routes');
const viajesRoutes = require('./viajes.routes');
const reservasRoutes = require('./reservas.routes');

const router = express.Router();

router.use('/usuarios', usuariosRoutes);
router.use('/viajes', viajesRoutes);
router.use('/reservas', reservasRoutes);

module.exports = router;
