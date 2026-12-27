function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // JSON malformado enviado por el cliente
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'El JSON enviado no es válido' });
  }

  // Errores controlados de la aplicación
  if (err.statusCode) {
    const respuesta = { error: err.message };
    if (err.detalles) {
      respuesta.detalles = err.detalles;
    }
    return res.status(err.statusCode).json(respuesta);
  }

  // Respaldo por si salta una restricción directa de SQLite
  if (err.code === 'SQLITE_CONSTRAINT') {
    return res.status(409).json({ error: 'Conflicto de integridad con los datos existentes' });
  }

  console.error('Error inesperado:', err);
  return res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = errorHandler;
