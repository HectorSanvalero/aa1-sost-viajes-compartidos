const API_BASE = '/api';

async function peticion(ruta, opciones = {}) {
  const config = {
    method: opciones.method || 'GET',
    headers: {},
  };

  if (opciones.body !== undefined) {
    config.headers['Content-Type'] = 'application/json';
    config.body = JSON.stringify(opciones.body);
  }

  let respuesta;
  try {
    respuesta = await fetch(`${API_BASE}${ruta}`, config);
  } catch {
    throw new Error('No se pudo conectar con el servidor');
  }

  if (respuesta.status === 204) {
    return null;
  }

  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  if (!respuesta.ok) {
    let mensaje = datos && datos.error ? datos.error : `Error HTTP ${respuesta.status}`;
    if (datos && Array.isArray(datos.detalles) && datos.detalles.length > 0) {
      mensaje = `${mensaje}: ${datos.detalles.join(' · ')}`;
    }
    throw new Error(mensaje);
  }

  return datos;
}

window.api = {
  // Usuarios
  listarUsuarios: () => peticion('/usuarios'),
  crearUsuario: (datos) => peticion('/usuarios', { method: 'POST', body: datos }),
  actualizarUsuario: (id, datos) => peticion(`/usuarios/${id}`, { method: 'PUT', body: datos }),
  eliminarUsuario: (id) => peticion(`/usuarios/${id}`, { method: 'DELETE' }),

  // Viajes
  listarViajes: (filtros = {}) => {
    const params = new URLSearchParams();
    if (filtros.fecha) params.set('fecha', filtros.fecha);
    if (filtros.turno) params.set('turno', filtros.turno);
    if (filtros.zona_origen) params.set('zona_origen', filtros.zona_origen);
    const query = params.toString();
    return peticion(query ? `/viajes?${query}` : '/viajes');
  },
  crearViaje: (datos) => peticion('/viajes', { method: 'POST', body: datos }),
  actualizarViaje: (id, datos) => peticion(`/viajes/${id}`, { method: 'PUT', body: datos }),
  eliminarViaje: (id) => peticion(`/viajes/${id}`, { method: 'DELETE' }),

  // Reservas
  listarReservas: () => peticion('/reservas'),
  crearReserva: (datos) => peticion('/reservas', { method: 'POST', body: datos }),
  actualizarReserva: (id, datos) => peticion(`/reservas/${id}`, { method: 'PUT', body: datos }),
  eliminarReserva: (id) => peticion(`/reservas/${id}`, { method: 'DELETE' }),
};
