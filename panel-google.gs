/**
 * KiosKeys v1.4 · Planilla de Google para recibir los pedidos y el seguimiento de TODOS los clientes.
 * Va en una planilla de Google tuya: Extensiones > Apps Script > pegar este archivo > Implementar como "Aplicación web".
 * Guarda:  hoja "Pedidos" (uno por fila), hoja "Visitas" (cada visita a la app, aunque no termine) y hoja "Ajustes".
 *          Las fotos de las llaves van a una carpeta de tu Drive llamada "KiosKeys fotos".
 * Aviso por mail (v1.3): en Propiedades de la secuencia de comandos agregá ADMIN_MAIL con tu correo y te llega un mail
 *            con cada pedido nuevo (servicio, auto, carrito y WhatsApp del cliente). La primera vez Google pide permiso para mandar mails.
 * Cotización (v1.4): el precio que ponés en el panel queda en el pedido y el cliente lo ve en su app (solo ese cliente,
 *            con el código de su pedido). Cuando elige el turno, también llega a la planilla.
 * Seguridad: cualquiera puede MANDAR un pedido (como cualquier formulario web), pero solo quien tiene la CLAVE del
 *            panel puede LEER pedidos, visitas y fotos, o cambiar los ajustes. La clave se carga en
 *            Configuración del proyecto > Propiedades de la secuencia de comandos > PANEL_KEY.
 */
const HOJAS = { pedido: 'Pedidos', sesion: 'Visitas', ajustes: 'Ajustes' };
const CAB = {
  Pedidos: ['id', 'creado', 'estado', 'servicio', 'auto', 'cliente', 'whatsapp', 'sucursal', 'json'],
  Visitas: ['id', 'visitante', 'inicio', 'ultimo', 'paso', 'pasoMax', 'estado', 'servicio', 'auto', 'nombre', 'whatsapp', 'clics', 'fotoIntentos', 'fotoFallas', 'equipo', 'json'],
  Ajustes: ['id', 'actualizado', 'json'],
};
const MAX_CELDA = 49000;

function clave_() { return PropertiesService.getScriptProperties().getProperty('PANEL_KEY') || ''; }
function hoja_(nombre) {
  const ss = SpreadsheetApp.getActiveSpreadsheet(); let h = ss.getSheetByName(nombre);
  if (!h) { h = ss.insertSheet(nombre); h.appendRow(CAB[nombre]); h.setFrozenRows(1); }
  return h;
}
function salida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function carpeta_() { const it = DriveApp.getFoldersByName('KiosKeys fotos'); return it.hasNext() ? it.next() : DriveApp.createFolder('KiosKeys fotos'); }
function limpio_(id) { return String(id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60); }

// fila existente por id (para actualizar en lugar de duplicar)
function fila_(h, id) {
  const n = h.getLastRow(); if (n < 2) return 0;
  const ids = h.getRange(2, 1, n - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === id) return i + 2;
  return 0;
}
function poner_(h, id, valores) {
  const r = fila_(h, id);
  if (r) h.getRange(r, 1, 1, valores.length).setValues([valores]); else h.appendRow(valores);
}

function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const b = JSON.parse(e.postData.contents || '{}'), op = b.op, id = limpio_(b.id); let d = b.data || {};
    if (!id) return salida_({ error: 'pedido inválido' });
    if (op === 'cotizacion' || op === 'turno') return cambiar_(op, id, d, b.key);
    if (!HOJAS[op]) return salida_({ error: 'pedido inválido' });
    if (op === 'ajustes') {
      if (!clave_() || b.key !== clave_()) return salida_({ error: 'clave' });
      const j = JSON.stringify(d); if (j.length > MAX_CELDA) return salida_({ error: 'muy grande' });
      poner_(hoja_('Ajustes'), id, [id, new Date(), j]); return salida_({ ok: true });
    }
    if (op === 'pedido') {
      if (d.foto && d.foto.dataUrl && /^data:image\/(jpeg|png|webp);base64,/.test(d.foto.dataUrl)) {
        const [cab, datos] = d.foto.dataUrl.split(','), tipo = cab.slice(5, cab.indexOf(';'));
        const f = carpeta_().createFile(Utilities.newBlob(Utilities.base64Decode(datos), tipo, id + '.jpg'));
        d = Object.assign({}, d, { foto: Object.assign({}, d.foto, { dataUrl: null, enDrive: true, driveId: f.getId() }) });
      }
      if (d.foto2 && d.foto2.dataUrl && /^data:image\/(jpeg|png|webp);base64,/.test(d.foto2.dataUrl)) {
        const [cab, datos] = d.foto2.dataUrl.split(','), tipo = cab.slice(5, cab.indexOf(';'));
        const f = carpeta_().createFile(Utilities.newBlob(Utilities.base64Decode(datos), tipo, id + '-carcasa.jpg'));
        d = Object.assign({}, d, { foto2: Object.assign({}, d.foto2, { dataUrl: null, enDrive: true, driveId: f.getId() }) });
      }
      const j = JSON.stringify(d); if (j.length > MAX_CELDA) return salida_({ error: 'muy grande' });
      const hp = hoja_('Pedidos'), rp = fila_(hp, id);
      if (rp) { try { const viejo = JSON.parse(hp.getRange(rp, 9).getValue()); if (viejo.cotizacion && !d.cotizacion) d = Object.assign({}, d, { cotizacion: viejo.cotizacion, estado: viejo.estado }); if (viejo.foto && viejo.foto.driveId && !(d.foto && d.foto.driveId)) d = Object.assign({}, d, { foto: viejo.foto }); if (viejo.foto2 && viejo.foto2.driveId && !(d.foto2 && d.foto2.driveId)) d = Object.assign({}, d, { foto2: viejo.foto2 }); } catch (x) {} }
      const c = d.cliente || {}, a = d.vehiculo || {}, nuevo = !rp;
      if (nuevo) avisar_(d);
      poner_(hoja_('Pedidos'), id, [id, d.creado || new Date().toISOString(), d.estado || 'nuevo', d.servicio || '', [a.marca, a.modelo, a.anio].filter(Boolean).join(' '), c.nombre || '', c.whatsapp || '', (d.lugar && d.lugar.sucursal) || '', j]);
      return salida_({ ok: true });
    }
    // visita
    const j = JSON.stringify(d); if (j.length > MAX_CELDA) return salida_({ error: 'muy grande' });
    const f = d.foto || {};
    poner_(hoja_('Visitas'), id, [id, d.visitante || '', d.inicio || '', d.ultimo || '', d.paso || '', d.pasoMax || 0, d.estado || '', d.servicio || '', d.auto || '', d.nombre || '', d.whatsapp || '', d.clics || 0, f.intentos || 0, (f.fallas || []).join(' · '), [d.disp, d.so].filter(Boolean).join(' '), j]);
    return salida_({ ok: true });
  } catch (err) { return salida_({ error: String(err && err.message || err) }); }
  finally { lock.releaseLock(); }
}

// v1.4 · la cotización (con la clave del panel) y el turno que eligió el cliente (con el código de su pedido)
function cambiar_(op, id, d, key) {
  const h = hoja_('Pedidos'), r = fila_(h, id); if (!r) return salida_({ error: 'no está' });
  const p = JSON.parse(h.getRange(r, 9).getValue());
  if (op === 'cotizacion') {
    if (!clave_() || key !== clave_()) return salida_({ error: 'clave' });
    const precio = Math.round(+d.precio || 0); if (!precio) return salida_({ error: 'precio' });
    p.cotizacion = { precio: precio, items: Array.isArray(d.items) ? d.items.slice(0, 12).map(x => ({ t: String(x.t || '').slice(0, 80), precio: Math.round(+x.precio || 0) })) : null, nota: String(d.nota || '').slice(0, 300), fecha: new Date().toISOString() };
    if (!['confirmado', 'listo'].includes(p.estado)) p.estado = 'cotizado';
  } else {
    if (!p.tk || d.tk !== p.tk) return salida_({ error: 'código' });
    const t = d.turno || {}; p.turno = { fecha: String(t.fecha || '').slice(0, 10), franja: String(t.franja || '').slice(0, 20) };
    if (d.lugar && d.lugar.modo === 'local') p.lugar = { modo: 'local', sucursal: String(d.lugar.sucursal || '').slice(0, 80), direccion: String(d.lugar.direccion || '').slice(0, 160) };
    p.estado = 'confirmado'; p.confirmado = new Date().toISOString(); avisarTurno_(p);
  }
  h.getRange(r, 3).setValue(p.estado); h.getRange(r, 9).setValue(JSON.stringify(p));
  return salida_({ ok: true });
}
function adminMail_() { const m = PropertiesService.getScriptProperties().getProperty('ADMIN_MAIL'); if (m) return m; try { return Session.getEffectiveUser().getEmail(); } catch (e) { return ''; } }
function avisarTurno_(p) {
  const to = adminMail_(); if (!to) return;
  try { const a = p.vehiculo || {}, c = p.cliente || {}; MailApp.sendEmail(to, 'KiosKeys: turno confirmado · ' + [a.marca, a.modelo, a.anio].filter(Boolean).join(' '), 'El cliente ' + (c.nombre || '') + ' (' + (c.whatsapp || '') + ') eligió turno para el ' + p.turno.fecha + ' a las ' + p.turno.franja + ' h' + (p.lugar && p.lugar.sucursal ? ' en ' + p.lugar.sucursal : '') + '.\nCotización: $' + ((p.cotizacion && p.cotizacion.precio) || '') + '.'); } catch (e) {}
}

// mail al dueño con cada pedido nuevo (ADMIN_MAIL, o si no está cargado, la cuenta dueña de la planilla)
function avisar_(d) {
  const to = adminMail_(); if (!to) return;
  try {
    const c = d.cliente || {}, a = d.vehiculo || {}, auto = [a.marca, a.modelo, a.anio].filter(Boolean).join(' ');
    const items = (d.items || []).map(x => '- ' + x.t + (x.regalo ? ' (de regalo)' : x.desde ? ' (le mostramos desde $' + x.desde + ')' : '')).join('\n');
    const cuerpo = 'Llegó un pedido nuevo en KiosKeys.\n\nServicio: ' + (d.servicio || '') + '\nAuto: ' + auto + '\nCliente: ' + (c.nombre || '') + '\nWhatsApp: ' + (c.whatsapp || '') +
      (d.lugar && d.lugar.sucursal ? '\nSucursal: ' + d.lugar.sucursal : '') + (d.comentario ? '\nComentario: ' + d.comentario : '') +
      (items ? '\n\nCarrito:\n' + items : '') + '\n\nFotos: ' + (d.foto ? 'de la llave' : 'sin foto de la llave') + (d.foto2 ? ' y de la carcasa' : '') + '. Están en la carpeta "KiosKeys fotos" de tu Drive.\n\nPara cotizarlo, entrá al panel de administrador.';
    MailApp.sendEmail(to, 'KiosKeys: pedido nuevo · ' + auto, cuerpo);
  } catch (e) {}
}

function doGet(e) {
  const p = e.parameter || {};
  try {
    if (p.op === 'ajustes') {   // público: sucursales, horarios y textos (nunca los precios)
      const h = hoja_('Ajustes'), r = fila_(h, 'app');
      return salida_({ ajustes: r ? JSON.parse(h.getRange(r, 3).getValue()) : null });
    }
    if (p.op === 'estado') {   // público solo con el código del pedido: devuelve el estado y la cotización, nada más
      const h = hoja_('Pedidos'), r = fila_(h, limpio_(p.id)); if (!r) return salida_({ estado: null });
      const d = JSON.parse(h.getRange(r, 9).getValue()); if (!d.tk || p.tk !== d.tk) return salida_({ estado: null });
      return salida_({ estado: d.estado || 'nuevo', cotizacion: d.cotizacion || null, turno: d.turno || null });
    }
    if (!clave_() || p.key !== clave_()) return salida_({ error: 'clave' });
    if (p.op === 'todo') {
      const leer = (nombre, col) => { const h = hoja_(nombre), n = h.getLastRow(); if (n < 2) return []; const desde = Math.max(2, n - 799);
        return h.getRange(desde, col, n - desde + 1, 1).getValues().map(v => { try { return JSON.parse(v[0]); } catch (x) { return null; } }).filter(Boolean); };
      return salida_({ pedidos: leer('Pedidos', 9), sesiones: leer('Visitas', 16) });
    }
    if (p.op === 'foto') {
      const h = hoja_('Pedidos'), r = fila_(h, limpio_(p.id)); if (!r) return salida_({ error: 'no está' });
      const d = JSON.parse(h.getRange(r, 9).getValue()), fo = p.de === 'carcasa' ? d.foto2 : d.foto; if (!fo || !fo.driveId) return salida_({ dataUrl: null });
      const b = DriveApp.getFileById(fo.driveId).getBlob();
      return salida_({ dataUrl: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) });
    }
    return salida_({ error: 'op' });
  } catch (err) { return salida_({ error: String(err && err.message || err) }); }
}
