---
name: revision-seguridad
description: >-
  Revisa el código del backend y del frontend en busca de los fallos de seguridad
  más comunes de aplicaciones web según el OWASP Top 10 (inyección SQL, XSS,
  validación de entradas, errores expuestos, configuración insegura, dependencias,
  etc.). Usar al terminar el backend, antes de entregar la aplicación o cuando el
  usuario pida una auditoría o revisión de seguridad.
---

# Revisión de seguridad (OWASP Top 10)

Ejecuta esta revisión sobre el código real del proyecto (`src/`, `public/`, `knexfile.js` y `package.json`). No des por hecho que algo está bien sin comprobar el fichero.

## 1. Lista de comprobación (OWASP Top 10: 2021)

1. **A01 – Pérdida de control de acceso**
   - Comprobar que no hay *mass assignment*: en `POST` y `PUT` solo se leen los campos permitidos de `req.body`.
   - Comprobar que `PUT /api/viajes/:id` impide cambiar `conductor_id` y `PUT /api/reservas/:id` solo permite cambiar `estado`.
   - Comprobar que no se puede acceder a ficheros fuera de `public/` (*path traversal*).
   - *(Nota: esta práctica no tiene autenticación de usuarios; si no existe login, indicarlo como no aplicable en permisos por rol).*

2. **A02 – Fallos criptográficos**
   - Verificar que no hay contraseñas, tokens, claves API ni secretos escritos en el código.
   - Comprobar que `.gitignore` excluye `data/*.sqlite3` y cualquier fichero local sensible o de entorno.

3. **A03 – Inyección (SQL y XSS)**
   - **SQL Injection:** comprobar que todas las consultas usan el constructor parametrizado de Knex. Revisar que no haya `db.raw()` ni cadenas SQL concatenadas con datos de `req.params`, `req.query` o `req.body`.
   - **XSS en frontend:** revisar `public/js/*.js` en busca de `innerHTML`, `outerHTML`, `insertAdjacentHTML` o `document.write` con datos procedentes de la API o de formularios. Preferir `textContent` o creación segura de nodos DOM.

4. **A04 – Diseño inseguro**
   - Confirmar que todas las reglas de negocio se validan en el servidor (no solo en el HTML/JS):
     - No auto-reserva del conductor.
     - No reservas duplicadas `(viaje_id, pasajero_id)`.
     - No aceptar más reservas que `plazas_totales`.
     - No reducir `plazas_totales` por debajo de las reservas aceptadas.
   - Comprobar que los cambios de estado y comprobación de plazas evitan condiciones de carrera evidentes (por ejemplo, usando transacción si aplica).

5. **A05 – Configuración de seguridad incorrecta**
   - Comprobar que `PRAGMA foreign_keys = ON` está activado en `knexfile.js` (entornos `development` y `test`).
   - Comprobar que `express.json()` tiene un límite razonable de tamaño (por ejemplo, `limit: '1mb'`).
   - Comprobar que `errorHandler.js` **no** devuelve `err.stack`, consultas SQL ni rutas internas en las respuestas JSON.
   - Comprobar que Express desactiva la cabecera `X-Powered-By` (`app.disable('x-powered-by')`) y evita configuraciones de CORS demasiado abiertas si no son necesarias.

6. **A06 – Componentes vulnerables y desactualizados**
   - Revisar las dependencias de `package.json` y ejecutar `npm audit` para detectar vulnerabilidades conocidas relevantes.

7. **A07 – Fallos de identificación y autenticación**
   - *(Esta aplicación no incluye login ni sesiones; dejar constancia de que no aplica o señalar si en el futuro se añade autenticación).*

8. **A08 – Fallos en la integridad del software y los datos**
   - Verificar que el esquema de base de datos refuerza la integridad (`NOT NULL`, `UNIQUE`, `CHECK`, claves foráneas) y no depende solo de la validación en JavaScript.
   - Verificar que no se usan `eval`, `new Function` ni carga dinámica de código no confiable.

9. **A09 – Fallos en el registro y monitoreo**
   - Comprobar que los errores inesperados (`500`) se registran en consola del servidor para poder depurarlos, sin exponer datos internos al cliente.

10. **A10 – Falsificación de peticiones del lado del servidor (SSRF)**
    - Comprobar si el backend realiza peticiones HTTP salientes con URLs controladas por el usuario (en este proyecto no debería haber ninguna; confirmar y anotar si no aplica).

## 2. Pasos de ejecución

1. Leer los ficheros clave de `src/`, `knexfile.js`, `package.json` y (si ya existe) `public/js/`.
2. Comprobar cada punto de la lista OWASP Top 10 anterior.
3. Si procede y hay red disponible, ejecutar `npm audit` para revisar dependencias.
4. Elaborar el informe siguiendo el formato obligatorio del apartado 3.
5. Si el usuario lo pide o forma parte del paso del plan, corregir los fallos encontrados y volver a ejecutar `npm test` para confirmar que todo sigue funcionando.

## 3. Formato obligatorio al reportar un fallo

Para cada problema encontrado, indicar siempre:

- **Fichero:** ruta del fichero (y línea o función concreta).
- **Categoría OWASP y gravedad:** por ejemplo, `A03 – Inyección (Alta)`.
- **Por qué es un problema:** explicación sencilla del riesgo real y cómo podría explotarse o fallar.
- **Cómo arreglarlo:** cambio concreto recomendado (con un fragmento corto si ayuda).

Si no se encuentra ningún fallo en una categoría, resumirlo brevemente como revisado y sin hallazgos.
