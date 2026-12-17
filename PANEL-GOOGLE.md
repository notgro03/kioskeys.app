# KiosKeys v1.4 · Cómo hacer que los pedidos de TODOS los clientes lleguen al panel

Dentro de claude.ai, la app guarda pedidos y visitas en la base de datos de la página, pero solo pueden escribir ahí
las personas que la abren con una cuenta de Claude que vos invitaste. Para que llegue cualquier cliente, la app tiene
que estar en tu sitio y mandar todo a una planilla de Google tuya (gratis). Son unos 10 minutos:

1. En Google Drive creá una planilla nueva, por ejemplo "KiosKeys pedidos".
2. Menú Extensiones > Apps Script. Borrá lo que aparece y pegá todo el archivo panel-google.gs. Guardá.
3. Ícono de engranaje (Configuración del proyecto) > Propiedades de la secuencia de comandos > Agregar:
   nombre PANEL_KEY, valor una clave larga que solo sepas vos (no es el PIN del panel).
   El mail con cada pedido nuevo y cada turno confirmado va a la cuenta de Google dueña de la planilla. Si lo querés
   en otro correo, agregá también: nombre ADMIN_MAIL, valor ese correo.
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
- Mail: te llega un mail por cada pedido nuevo (servicio, auto, carrito y WhatsApp) y otro cuando el cliente elige turno.

Cotización (v1.4): en el panel ves la foto de la llave y la de la carcasa, sumás lo que le querés ofrecer (carcasa nueva,
otra llave, botones), ajustás el precio de cada cosa y tocás "Mandar cotización". Queda guardada en la planilla y al
cliente le aparece en la app (solo a él, con el código de su pedido); también se abre WhatsApp con el mismo texto.
Cuando elige día y horario, el pedido pasa a Confirmado en la planilla y en el panel.

Seguridad: cualquiera puede mandar un pedido (como un formulario web). Solo con la clave se pueden leer pedidos,
visitas y fotos o cambiar los ajustes. El PIN del panel protege la app en tu equipo.

WhatsApp automático: para que el pedido le llegue solo a tu WhatsApp, sin que el cliente toque "Enviar", hace falta la
API de WhatsApp Business (Meta), que pide verificar la empresa y tiene costo por conversación. Mientras tanto, el panel
avisa con sonido cuando entra un pedido y tiene el botón "Escribirle" para cada cliente.
