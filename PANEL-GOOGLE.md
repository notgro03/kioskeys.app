# KiosKeys v1.3 · Cómo hacer que los pedidos de TODOS los clientes lleguen al panel

Dentro de claude.ai, la app guarda pedidos y visitas en la base de datos de la página, pero solo pueden escribir ahí
las personas que la abren con una cuenta de Claude que vos invitaste. Para que llegue cualquier cliente, la app tiene
que estar en tu sitio y mandar todo a una planilla de Google tuya (gratis). Son unos 10 minutos:

1. En Google Drive creá una planilla nueva, por ejemplo "KiosKeys pedidos".
2. Menú Extensiones > Apps Script. Borrá lo que aparece y pegá todo el archivo panel-google.gs. Guardá.
3. Ícono de engranaje (Configuración del proyecto) > Propiedades de la secuencia de comandos > Agregar:
   nombre PANEL_KEY, valor una clave larga que solo sepas vos (no es el PIN del panel).
   Para que te llegue un mail con cada pedido nuevo, agregá también: nombre ADMIN_MAIL, valor tu correo.
4. Botón Implementar > Nueva implementación > tipo "Aplicación web".
   Ejecutar como: Yo. Quién tiene acceso: Cualquier usuario. Implementar y aceptar los permisos que pide Google
   (pide usar la planilla, una carpeta de Drive para las fotos y mandar mails para el aviso de pedidos nuevos).
   Si ya lo tenías implementado: pegá el archivo nuevo, guardá y en Implementar > Administrar implementaciones editá la
   que tenías y elegí "Nueva versión" (así no cambia la dirección).
5. Copiá la dirección que termina en /exec.
6. En la app: Panel > Conexión: pegá esa dirección y la clave del paso 3 > Guardar y probar.
7. Para que los clientes también manden ahí: en index.html buscá la línea
       const PANEL_URL = '';
   y poné la dirección entre las comillas. Subí ese index.html (y las imágenes .jpg) a tu sitio.

Qué queda en la planilla:
- Hoja Pedidos: un pedido por fila (cliente, WhatsApp, auto, servicio, sucursal). Las fotos van a la carpeta "KiosKeys fotos".
- Hoja Visitas: cada visita a la app, aunque no termine: hasta qué paso llegó, clics, intentos y fallas de la foto, equipo.
- Hoja Ajustes: sucursales, horarios y textos que ven los clientes. De los precios solo se manda el "desde" de los
  extras (carcasa nueva, llave de repuesto, arreglo de botones), que el cliente ve como oferta.
- Mail: con ADMIN_MAIL cargado, te llega un mail por cada pedido nuevo con el servicio, el auto, el carrito y el WhatsApp.

Seguridad: cualquiera puede mandar un pedido (como un formulario web). Solo con la clave se pueden leer pedidos,
visitas y fotos o cambiar los ajustes. El PIN del panel protege la app en tu equipo.

WhatsApp automático: para que el pedido le llegue solo a tu WhatsApp, sin que el cliente toque "Enviar", hace falta la
API de WhatsApp Business (Meta), que pide verificar la empresa y tiene costo por conversación. Mientras tanto, el panel
avisa con sonido cuando entra un pedido y tiene el botón "Escribirle" para cada cliente.
