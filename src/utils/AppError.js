class AppError extends Error {
  constructor(statusCode, message, detalles = null) {
    super(message);
    this.statusCode = statusCode;
    if (detalles && detalles.length > 0) {
      this.detalles = detalles;
    }
  }
}

module.exports = AppError;
