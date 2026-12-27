const ESTADOS_VALIDOS = ['pendiente', 'aceptada', 'rechazada'];
let estadoUsuarios = [];
let estadoViajes = [];
let estadoViajesTodos = [];
let filtrosActuales = {};

// --- Utilidades de interfaz seguras (sin innerHTML) ---

function mostrarMensaje(texto, tipo = 'exito') {
  const caja = document.getElementById('mensaje');
  const span = document.getElementById('mensaje-texto');
  span.textContent = texto;
  caja.className = `mensaje ${tipo}`;
}

function ocultarMensaje() {
  const caja = document.getElementById('mensaje');
  caja.className = 'mensaje oculto';
}

function crearCeldaTexto(texto) {
  const td = document.createElement('td');
  td.textContent = texto;
  return td;
}

function crearBoton(texto, clase, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `btn btn-pequeno ${clase}`;
  btn.textContent = texto;
  btn.addEventListener('click', onClick);
  return btn;
}

function crearFilaVacia(columnas, texto) {
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  td.colSpan = columnas;
  td.className = 'celda-vacia';
  td.textContent = texto;
  tr.appendChild(td);
  return tr;
}

function limpiarHijos(elemento) {
  while (elemento.firstChild) {
    elemento.removeChild(elemento.firstChild);
  }
}

// --- Navegación por pestañas ---

function activarSeccion(nombre) {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.classList.toggle('activa', tab.dataset.seccion === nombre);
  });
  document.querySelectorAll('.seccion').forEach((sec) => {
    sec.classList.toggle('oculto', sec.id !== `seccion-${nombre}`);
  });
}

// --- Desplegables dinámicos ---

function actualizarSelectsUsuarios() {
  const selectConductor = document.getElementById('viaje-conductor');
  const selectPasajero = document.getElementById('reserva-pasajero');
  const valorConductor = selectConductor.value;
  const valorPasajero = selectPasajero.value;

  [selectConductor, selectPasajero].forEach((select) => {
    limpiarHijos(select);
    estadoUsuarios.forEach((usuario) => {
      const option = document.createElement('option');
      option.value = String(usuario.id);
      option.textContent = `${usuario.nombre} (${usuario.turno})`;
      select.appendChild(option);
    });
  });

  if (valorConductor) selectConductor.value = valorConductor;
  if (valorPasajero) selectPasajero.value = valorPasajero;
}

function actualizarSelectViajes() {
  const selectViaje = document.getElementById('reserva-viaje');
  const valorActual = selectViaje.value;
  limpiarHijos(selectViaje);

  estadoViajesTodos.forEach((viaje) => {
    const option = document.createElement('option');
    option.value = String(viaje.id);
    option.textContent = `#${viaje.id} · ${viaje.fecha} (${viaje.turno}) · ${viaje.zona_origen} · ${viaje.conductor_nombre} [${viaje.plazas_disponibles} libres]`;
    selectViaje.appendChild(option);
  });

  if (valorActual) selectViaje.value = valorActual;
}

// --- Usuarios ---

function pintarUsuarios() {
  const tbody = document.getElementById('tabla-usuarios');
  limpiarHijos(tbody);

  if (estadoUsuarios.length === 0) {
    tbody.appendChild(crearFilaVacia(6, 'No hay usuarios registrados.'));
    return;
  }

  estadoUsuarios.forEach((usuario) => {
    const tr = document.createElement('tr');
    tr.appendChild(crearCeldaTexto(String(usuario.id)));
    tr.appendChild(crearCeldaTexto(usuario.nombre));
    tr.appendChild(crearCeldaTexto(usuario.email));
    tr.appendChild(crearCeldaTexto(usuario.zona));
    tr.appendChild(crearCeldaTexto(usuario.turno));

    const tdAcciones = document.createElement('td');
    const divAcciones = document.createElement('div');
    divAcciones.className = 'celda-acciones';
    divAcciones.appendChild(
      crearBoton('Editar', 'btn-secundario', () => cargarUsuarioEnFormulario(usuario))
    );
    divAcciones.appendChild(
      crearBoton('Borrar', 'btn-peligro', () => borrarUsuario(usuario))
    );
    tdAcciones.appendChild(divAcciones);
    tr.appendChild(tdAcciones);

    tbody.appendChild(tr);
  });
}

function cargarUsuarioEnFormulario(usuario) {
  document.getElementById('usuario-id').value = String(usuario.id);
  document.getElementById('usuario-nombre').value = usuario.nombre;
  document.getElementById('usuario-email').value = usuario.email;
  document.getElementById('usuario-zona').value = usuario.zona;
  document.getElementById('usuario-turno').value = usuario.turno;
  document.getElementById('titulo-form-usuario').textContent = `Editar usuario #${usuario.id}`;
  document.getElementById('btn-guardar-usuario').textContent = 'Guardar cambios';
  document.getElementById('btn-cancelar-usuario').classList.remove('oculto');
  activarSeccion('usuarios');
}

function resetearFormUsuario() {
  document.getElementById('form-usuario').reset();
  document.getElementById('usuario-id').value = '';
  document.getElementById('titulo-form-usuario').textContent = 'Nuevo usuario';
  document.getElementById('btn-guardar-usuario').textContent = 'Crear usuario';
  document.getElementById('btn-cancelar-usuario').classList.add('oculto');
}

async function guardarUsuario(evento) {
  evento.preventDefault();
  const idStr = document.getElementById('usuario-id').value;
  const datos = {
    nombre: document.getElementById('usuario-nombre').value.trim(),
    email: document.getElementById('usuario-email').value.trim(),
    zona: document.getElementById('usuario-zona').value.trim(),
    turno: document.getElementById('usuario-turno').value,
  };

  try {
    if (idStr) {
      await window.api.actualizarUsuario(Number(idStr), datos);
      mostrarMensaje('Usuario actualizado correctamente.');
    } else {
      await window.api.crearUsuario(datos);
      mostrarMensaje('Usuario creado correctamente.');
    }
    resetearFormUsuario();
    await recargarTodo();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

async function borrarUsuario(usuario) {
  if (!window.confirm(`¿Seguro que quieres borrar al usuario "${usuario.nombre}"?`)) {
    return;
  }
  try {
    await window.api.eliminarUsuario(usuario.id);
    mostrarMensaje('Usuario eliminado correctamente.');
    if (document.getElementById('usuario-id').value === String(usuario.id)) {
      resetearFormUsuario();
    }
    await recargarTodo();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

// --- Viajes ---

function pintarViajes() {
  const tbody = document.getElementById('tabla-viajes');
  limpiarHijos(tbody);

  if (estadoViajes.length === 0) {
    tbody.appendChild(crearFilaVacia(8, 'No hay viajes que coincidan con la búsqueda.'));
    return;
  }

  estadoViajes.forEach((viaje) => {
    const tr = document.createElement('tr');
    tr.appendChild(crearCeldaTexto(String(viaje.id)));
    tr.appendChild(crearCeldaTexto(viaje.conductor_nombre));
    tr.appendChild(crearCeldaTexto(viaje.fecha));
    tr.appendChild(crearCeldaTexto(viaje.turno));
    tr.appendChild(crearCeldaTexto(viaje.zona_origen));
    tr.appendChild(crearCeldaTexto(`${viaje.plazas_ocupadas} / ${viaje.plazas_totales}`));
    tr.appendChild(crearCeldaTexto(String(viaje.plazas_disponibles)));

    const tdAcciones = document.createElement('td');
    const divAcciones = document.createElement('div');
    divAcciones.className = 'celda-acciones';
    divAcciones.appendChild(
      crearBoton('Editar', 'btn-secundario', () => cargarViajeEnFormulario(viaje))
    );
    divAcciones.appendChild(
      crearBoton('Borrar', 'btn-peligro', () => borrarViaje(viaje))
    );
    tdAcciones.appendChild(divAcciones);
    tr.appendChild(tdAcciones);

    tbody.appendChild(tr);
  });
}

function cargarViajeEnFormulario(viaje) {
  document.getElementById('viaje-id').value = String(viaje.id);
  const selectConductor = document.getElementById('viaje-conductor');
  selectConductor.value = String(viaje.conductor_id);
  selectConductor.disabled = true;
  document.getElementById('viaje-fecha').value = viaje.fecha;
  document.getElementById('viaje-turno').value = viaje.turno;
  document.getElementById('viaje-zona').value = viaje.zona_origen;
  document.getElementById('viaje-plazas').value = String(viaje.plazas_totales);
  document.getElementById('titulo-form-viaje').textContent = `Editar viaje #${viaje.id} (el conductor no se puede cambiar)`;
  document.getElementById('btn-guardar-viaje').textContent = 'Guardar cambios';
  document.getElementById('btn-cancelar-viaje').classList.remove('oculto');
  activarSeccion('viajes');
}

function resetearFormViaje() {
  document.getElementById('form-viaje').reset();
  document.getElementById('viaje-id').value = '';
  document.getElementById('viaje-conductor').disabled = false;
  document.getElementById('titulo-form-viaje').textContent = 'Nuevo viaje';
  document.getElementById('btn-guardar-viaje').textContent = 'Crear viaje';
  document.getElementById('btn-cancelar-viaje').classList.add('oculto');
}

async function guardarViaje(evento) {
  evento.preventDefault();
  const idStr = document.getElementById('viaje-id').value;
  const plazas = Number(document.getElementById('viaje-plazas').value);
  const datosComunes = {
    fecha: document.getElementById('viaje-fecha').value,
    turno: document.getElementById('viaje-turno').value,
    zona_origen: document.getElementById('viaje-zona').value.trim(),
    plazas_totales: plazas,
  };

  try {
    if (idStr) {
      // No enviamos conductor_id al editar para respetar la regla de negocio
      await window.api.actualizarViaje(Number(idStr), datosComunes);
      mostrarMensaje('Viaje actualizado correctamente.');
    } else {
      const conductorId = Number(document.getElementById('viaje-conductor').value);
      await window.api.crearViaje({ conductor_id: conductorId, ...datosComunes });
      mostrarMensaje('Viaje creado correctamente.');
    }
    resetearFormViaje();
    await recargarTodo();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

async function borrarViaje(viaje) {
  if (!window.confirm(`¿Seguro que quieres borrar el viaje #${viaje.id}? Se eliminarán también sus reservas.`)) {
    return;
  }
  try {
    await window.api.eliminarViaje(viaje.id);
    mostrarMensaje('Viaje eliminado correctamente.');
    if (document.getElementById('viaje-id').value === String(viaje.id)) {
      resetearFormViaje();
    }
    await recargarTodo();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

async function aplicarFiltrosViajes(evento) {
  evento.preventDefault();
  filtrosActuales = {
    fecha: document.getElementById('filtro-fecha').value,
    turno: document.getElementById('filtro-turno').value,
    zona_origen: document.getElementById('filtro-zona').value.trim(),
  };
  try {
    estadoViajes = await window.api.listarViajes(filtrosActuales);
    pintarViajes();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

async function limpiarFiltrosViajes() {
  document.getElementById('form-filtros-viajes').reset();
  filtrosActuales = {};
  try {
    estadoViajes = await window.api.listarViajes();
    pintarViajes();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

// --- Reservas ---

function pintarReservas(reservas) {
  const tbody = document.getElementById('tabla-reservas');
  limpiarHijos(tbody);

  if (reservas.length === 0) {
    tbody.appendChild(crearFilaVacia(5, 'No hay reservas registradas.'));
    return;
  }

  reservas.forEach((reserva) => {
    const tr = document.createElement('tr');
    tr.appendChild(crearCeldaTexto(String(reserva.id)));
    tr.appendChild(
      crearCeldaTexto(
        `#${reserva.viaje_id} · ${reserva.viaje_fecha} (${reserva.viaje_turno}) · ${reserva.viaje_zona_origen}`
      )
    );
    tr.appendChild(crearCeldaTexto(`${reserva.pasajero_nombre} (${reserva.pasajero_email})`));

    const tdEstado = document.createElement('td');
    const etiqueta = document.createElement('span');
    const claseEstado = ESTADOS_VALIDOS.includes(reserva.estado) ? reserva.estado : 'pendiente';
    etiqueta.className = `etiqueta etiqueta-${claseEstado}`;
    etiqueta.textContent = reserva.estado;
    tdEstado.appendChild(etiqueta);
    tr.appendChild(tdEstado);

    const tdAcciones = document.createElement('td');
    const divAcciones = document.createElement('div');
    divAcciones.className = 'celda-acciones';

    if (reserva.estado !== 'aceptada') {
      divAcciones.appendChild(
        crearBoton('Aceptar', 'btn-aceptar', () => cambiarEstadoReserva(reserva.id, 'aceptada'))
      );
    }
    if (reserva.estado !== 'rechazada') {
      divAcciones.appendChild(
        crearBoton('Rechazar', 'btn-secundario', () => cambiarEstadoReserva(reserva.id, 'rechazada'))
      );
    }
    divAcciones.appendChild(
      crearBoton('Borrar', 'btn-peligro', () => borrarReserva(reserva))
    );
    tdAcciones.appendChild(divAcciones);
    tr.appendChild(tdAcciones);

    tbody.appendChild(tr);
  });
}

async function crearReserva(evento) {
  evento.preventDefault();
  const datos = {
    viaje_id: Number(document.getElementById('reserva-viaje').value),
    pasajero_id: Number(document.getElementById('reserva-pasajero').value),
    estado: document.getElementById('reserva-estado').value,
  };

  try {
    await window.api.crearReserva(datos);
    mostrarMensaje('Reserva creada correctamente.');
    document.getElementById('form-reserva').reset();
    await recargarTodo();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

async function cambiarEstadoReserva(id, nuevoEstado) {
  try {
    await window.api.actualizarReserva(id, { estado: nuevoEstado });
    mostrarMensaje(`Reserva #${id} marcada como ${nuevoEstado}.`);
    await recargarTodo();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

async function borrarReserva(reserva) {
  if (!window.confirm(`¿Seguro que quieres borrar la reserva #${reserva.id}?`)) {
    return;
  }
  try {
    await window.api.eliminarReserva(reserva.id);
    mostrarMensaje('Reserva eliminada correctamente.');
    await recargarTodo();
  } catch (err) {
    mostrarMensaje(err.message, 'error');
  }
}

// --- Carga inicial ---

async function recargarTodo() {
  const [usuarios, viajesTodos, viajesFiltrados, reservas] = await Promise.all([
    window.api.listarUsuarios(),
    window.api.listarViajes(),
    window.api.listarViajes(filtrosActuales),
    window.api.listarReservas(),
  ]);

  estadoUsuarios = usuarios;
  estadoViajesTodos = viajesTodos;
  estadoViajes = viajesFiltrados;

  pintarUsuarios();
  pintarViajes();
  pintarReservas(reservas);
  actualizarSelectsUsuarios();
  actualizarSelectViajes();
}

function inicializar() {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => activarSeccion(tab.dataset.seccion));
  });

  document.getElementById('mensaje-cerrar').addEventListener('click', ocultarMensaje);

  document.getElementById('form-usuario').addEventListener('submit', guardarUsuario);
  document.getElementById('btn-cancelar-usuario').addEventListener('click', resetearFormUsuario);

  document.getElementById('form-viaje').addEventListener('submit', guardarViaje);
  document.getElementById('btn-cancelar-viaje').addEventListener('click', resetearFormViaje);
  document.getElementById('form-filtros-viajes').addEventListener('submit', aplicarFiltrosViajes);
  document.getElementById('btn-limpiar-filtros').addEventListener('click', limpiarFiltrosViajes);

  document.getElementById('form-reserva').addEventListener('submit', crearReserva);

  recargarTodo().catch((err) => mostrarMensaje(err.message, 'error'));
}

document.addEventListener('DOMContentLoaded', inicializar);
