/**
 * @OnlyCurrentDoc  Limita el permiso a ESTA planilla (no a todas las hojas de cálculo de la cuenta).
 */

/**
 * API de confirmaciones del matrimonio (Google Apps Script).
 *
 * Este código no tiene claves ni secretos: la URL /exec es pública por diseño (la usa la web).
 * Sin un link válido (código de 6 caracteres al azar) o un nombre y apellido exactos, no entrega datos.
 *
 * Va pegado a la planilla "Matrimonio - Confirmaciones" (Extensiones > Apps Script).
 * Se publica como aplicación web: Implementar > Nueva implementación > Aplicación web,
 * "Ejecutar como: Yo" y "Quién tiene acceso: Cualquier usuario".
 *
 *   GET  ?code=ABC123   -> datos de esa invitación + su última respuesta
 *   GET  ?nombre=Antonia%20Fuentes -> lo mismo, buscando por nombre y apellido
 *   POST {code, personas:[{nombre, asiste, dieta}], restriccion, mensaje}  (Content-Type text/plain)
 *
 * Las columnas se buscan por nombre de encabezado: se pueden mover sin romper nada,
 * pero no renombrar.
 */

var HOJA_INVITACIONES = 'INVITACIONES';
var HOJA_RESPUESTAS = 'RESPUESTAS';
var HOJA_LISTA = 'LISTA';
var ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
var QUITADA = 'QUITADA DE LA LISTA';
var COL_RESTRICCION = 'RESTRICCIÓN ALIMENTARIA';      // RESPUESTAS: SI / NO por persona
var COL_RESTRICCIONES = 'RESTRICCIONES ALIMENTARIAS';  // INVITACIONES: resumen "Ana: celíaca · Luis: vegetariano"
var COLUMNAS_LISTA = ['NOMBRE COMPLETO', 'ACOMPAÑANTE', 'JUNTAR CON', 'SALUDO', 'LADO', 'GRUPO', 'RELACIÓN', 'NOTAS'];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Matrimonio')
    .addItem('Actualizar invitaciones desde LISTA', 'actualizarDesdeLista')
    .addSeparator()
    .addItem('Borrar respuestas de una invitación (pruebas)', 'borrarRespuestasMenu')
    .addToUi();
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var code = normalizarCodigo(p.code || '');
  if (!code && p.nombre) {
    var r = buscarCodigoPorNombre(p.nombre);
    if (r.error) return json({ ok: false, error: r.error });
    code = r.code;
  }
  if (!code) return json({ ok: false, error: 'Falta el link de la invitación.' });
  var inv = buscarInvitacion(code);
  if (!inv) return json({ ok: false, error: 'No encontramos esa invitación.' });
  return json({
    ok: true,
    codigo: code,
    saludo: inv.saludo,
    cupos: inv.personas.length,
    personas: inv.personas,
    respuesta: ultimaRespuesta(code),
  });
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json({ ok: false, error: 'Formato inválido.' });
  }
  var code = normalizarCodigo(body.code || '');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var inv = buscarInvitacion(code);
    if (!inv) return json({ ok: false, error: 'No encontramos esa invitación.' });
    var enviadas = Array.isArray(body.personas) ? body.personas : [];
    if (enviadas.length !== inv.personas.length) {
      return json({ ok: false, error: 'La respuesta no coincide con la invitación. Recarga la página.' });
    }

    var mensaje = limpiar(body.mensaje, 1000);
    var ahora = new Date();
    var personas = inv.personas.map(function (p, i) {
      var asiste = enviadas[i].asiste === true;
      var nombre = p.nombre;
      if (p.tipo === 'ACOMPAÑANTE') {
        nombre = limpiar(enviadas[i].nombre, 80) || p.nombre;
      }
      // Respuestas de antes del cambio traían una sola "dieta" para toda la invitación.
      var dieta = asiste ? limpiar(enviadas[i].dieta !== undefined ? enviadas[i].dieta : body.dieta, 200) : '';
      return { nombre: nombre, asiste: asiste, tipo: p.tipo, dieta: dieta };
    });
    var restriccion = personas.some(function (p) { return p.dieta; });

    var hoja = SpreadsheetApp.getActive().getSheetByName(HOJA_RESPUESTAS);
    asegurarColumna(hoja, COL_RESTRICCION);
    marcarAnterioresNoVigentes(hoja, code);
    var enc = encabezados(hoja);
    var filas = personas.map(function (p) {
      var fila = enc.lista.map(function () { return ''; });
      var poner = function (col, v) { if (enc.idx[col] !== undefined) fila[enc.idx[col]] = v; };
      poner('FECHA', ahora);
      poner('CODIGO', code);
      poner('SALUDO', inv.saludo);
      poner('PERSONA', p.nombre);
      poner('ASISTE', p.asiste ? 'SI' : 'NO');
      poner('TIPO', p.tipo);
      poner(COL_RESTRICCION, p.asiste ? (p.dieta ? 'SI' : 'NO') : '');
      poner('DIETA / ALERGIAS', p.dieta);
      poner('MENSAJE PARA LOS NOVIOS', mensaje);
      poner('VIGENTE', 'SI');
      return fila;
    });
    hoja.getRange(hoja.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(filas);

    var asisten = personas.filter(function (p) { return p.asiste; }).length;
    var hojaInv = SpreadsheetApp.getActive().getSheetByName(HOJA_INVITACIONES);
    asegurarColumna(hojaInv, COL_RESTRICCIONES);
    var valores = {
      'ESTADO': 'RESPONDIÓ',
      'ASISTEN': asisten,
      'NO ASISTEN': personas.length - asisten,
      'ÚLTIMA RESPUESTA': ahora,
    };
    valores[COL_RESTRICCIONES] = restriccion
      ? personas.filter(function (p) { return p.dieta; }).map(function (p) { return p.nombre + ': ' + p.dieta; }).join(' · ')
      : (asisten ? 'NO' : '');
    actualizarInvitacion(inv.fila, valores);
    return json({ ok: true, respuesta: ultimaRespuesta(code) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Lectura de la planilla ---------- */

function leerHoja(nombre) {
  var hoja = SpreadsheetApp.getActive().getSheetByName(nombre);
  var datos = hoja.getDataRange().getValues();
  var enc = {};
  datos[0].forEach(function (h, i) { enc[String(h).trim()] = i; });
  return { hoja: hoja, datos: datos, enc: enc };
}

function buscarInvitacion(code) {
  if (!code) return null;
  var t = leerHoja(HOJA_INVITACIONES);
  for (var r = 1; r < t.datos.length; r++) {
    var fila = t.datos[r];
    if (normalizarCodigo(fila[t.enc['CODIGO']]) !== code) continue;
    if (String(fila[t.enc['ESTADO']] || '') === QUITADA) return null;
    var nombres = String(fila[t.enc['INVITADOS']] || '')
      .split('/')
      .map(function (s) { return s.trim(); })
      .filter(String);
    var extra = Math.max(0, parseInt(fila[t.enc['ACOMPAÑANTES']], 10) || 0);
    var personas = nombres.map(function (n) { return { nombre: n, tipo: 'INVITADO' }; });
    for (var i = 0; i < extra; i++) {
      var de = nombres.length === 1 ? ' de ' + nombres[0].split(' ')[0] : '';
      personas.push({ nombre: 'Acompañante' + de, tipo: 'ACOMPAÑANTE' });
    }
    return { fila: r + 1, saludo: String(fila[t.enc['SALUDO']] || nombres[0] || ''), personas: personas };
  }
  return null;
}

/**
 * Para quien abre la web sin su link: busca la invitación por nombre y apellido.
 * Exige al menos dos palabras y que cada una sea una palabra COMPLETA de un mismo nombre
 * (sin tildes ni mayúsculas), para que no se pueda tantear la lista con iniciales.
 */
function buscarCodigoPorNombre(texto) {
  var buscadas = palabras(texto);
  if (buscadas.length < 2) return { error: 'Escribe tu nombre y apellido, tal como aparece en la invitación.' };
  var t = leerHoja(HOJA_INVITACIONES);
  var encontrados = [];
  for (var r = 1; r < t.datos.length; r++) {
    var code = normalizarCodigo(t.datos[r][t.enc['CODIGO']]);
    if (!code || String(t.datos[r][t.enc['ESTADO']] || '') === QUITADA) continue;
    var nombres = String(t.datos[r][t.enc['INVITADOS']] || '').split('/');
    var calza = nombres.some(function (n) {
      var ps = palabras(n);
      return buscadas.every(function (b) {
        return ps.indexOf(b) !== -1;
      });
    });
    if (calza) encontrados.push(code);
  }
  if (encontrados.length === 1) return { code: encontrados[0] };
  if (encontrados.length > 1) return { error: 'Encontramos más de una invitación con ese nombre. Usa el link que te enviamos por WhatsApp.' };
  return { error: 'No encontramos ese nombre. Revisa cómo lo escribiste o usa el link que te enviamos por WhatsApp.' };
}

function palabras(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9ñ\s]/g, ' ')
    .split(/\s+/)
    .filter(function (w) { return w.length >= 2; });
}

function ultimaRespuesta(code) {
  var t = leerHoja(HOJA_RESPUESTAS);
  var e = t.enc;
  var filas = t.datos.slice(1).filter(function (f) {
    return normalizarCodigo(f[e['CODIGO']]) === code && f[e['VIGENTE']] === 'SI';
  });
  if (!filas.length) return null;
  return {
    fecha: Utilities.formatDate(new Date(filas[0][e['FECHA']]), 'America/Santiago', 'dd/MM/yyyy HH:mm'),
    personas: filas.map(function (f) {
      return {
        nombre: String(f[e['PERSONA']]),
        asiste: f[e['ASISTE']] === 'SI',
        tipo: String(f[e['TIPO']]),
        dieta: f[e['ASISTE']] === 'SI' ? String(f[e['DIETA / ALERGIAS']] || '') : '',
      };
    }),
    restriccion: filas.some(function (f) {
      return f[e['ASISTE']] === 'SI' && (f[e[COL_RESTRICCION]] === 'SI' || String(f[e['DIETA / ALERGIAS']] || '') !== '');
    }),
    mensaje: String(filas[0][e['MENSAJE PARA LOS NOVIOS']] || ''),
  };
}

/* ---------- Escritura ---------- */

function encabezados(hoja) {
  var lista = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var idx = {};
  lista.forEach(function (h, i) { if (h) idx[h] = i; });
  return { lista: lista, idx: idx };
}

/** Agrega la columna al final (con el estilo de los encabezados) si la hoja todavía no la tiene. */
function asegurarColumna(hoja, nombre) {
  if (encabezados(hoja).idx[nombre] !== undefined) return;
  var col = hoja.getLastColumn() + 1;
  if (col > hoja.getMaxColumns()) hoja.insertColumnAfter(hoja.getMaxColumns());
  hoja.getRange(1, col).setValue(nombre).setFontWeight('bold').setBackground('#0d2b0f').setFontColor('#fbf6e3');
}

/** Crea de una vez las columnas de restricción alimentaria (también se crean solas con la primera respuesta). */
function agregarColumnasDieta() {
  var ss = SpreadsheetApp.getActive();
  asegurarColumna(ss.getSheetByName(HOJA_RESPUESTAS), COL_RESTRICCION);
  asegurarColumna(ss.getSheetByName(HOJA_INVITACIONES), COL_RESTRICCIONES);
}

function marcarAnterioresNoVigentes(hoja, code) {
  var datos = hoja.getDataRange().getValues();
  var enc = {};
  datos[0].forEach(function (h, i) { enc[String(h).trim()] = i; });
  for (var r = 1; r < datos.length; r++) {
    if (normalizarCodigo(datos[r][enc['CODIGO']]) === code && datos[r][enc['VIGENTE']] === 'SI') {
      hoja.getRange(r + 1, enc['VIGENTE'] + 1).setValue('NO');
    }
  }
}

function actualizarInvitacion(fila, valores) {
  var t = leerHoja(HOJA_INVITACIONES);
  Object.keys(valores).forEach(function (col) {
    if (t.enc[col] !== undefined) t.hoja.getRange(fila, t.enc[col] + 1).setValue(valores[col]);
  });
}

/* ---------- Menú: actualizar INVITACIONES desde LISTA ---------- */

/**
 * LISTA tiene una fila por persona. Las personas con el mismo valor en JUNTAR CON comparten link;
 * si JUNTAR CON está vacío, la persona tiene su propia invitación. ACOMPAÑANTE = SI suma un +1.
 *
 * Cada invitación existente conserva su CODIGO (su link), su estado y sus respuestas: se reconoce
 * porque comparte al menos un nombre con el grupo de LISTA. Las nuevas reciben código y quedan con
 * ENVIADA = NO. Las que ya no tienen a nadie en LISTA no se borran: quedan como QUITADA DE LA LISTA
 * y su link deja de funcionar.
 */
function actualizarDesdeLista() {
  var ss = SpreadsheetApp.getActive();
  if (!ss.getSheetByName(HOJA_LISTA)) {
    prepararLista();
    avisar('Creé la hoja LISTA con los invitados actuales. Desde ahora agreguen, quiten o corrijan ahí y vuelvan a usar este menú.');
    return;
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var grupos = leerGruposDeLista();
    if (grupos.error) { avisar(grupos.error); return; }

    var t = leerHoja(HOJA_INVITACIONES);
    var E = t.enc;
    var datos = t.datos;
    var usados = {};
    var existentes = [];
    for (var r = 1; r < datos.length; r++) {
      var c = normalizarCodigo(datos[r][E['CODIGO']]);
      if (!c) continue;
      usados[c] = true;
      existentes.push({ r: r, nombres: String(datos[r][E['INVITADOS']] || '').split('/').map(nombreNormal), usada: false });
    }

    var nuevas = [], cambiadas = 0, quitadas = [];
    var libre = 1;
    grupos.lista.forEach(function (g) {
      var claves = g.personas.map(nombreNormal);
      var mejor = null, mejorPuntaje = 0;
      existentes.forEach(function (ex) {
        if (ex.usada) return;
        var p = claves.filter(function (k) { return ex.nombres.indexOf(k) !== -1; }).length;
        if (p > mejorPuntaje) { mejor = ex; mejorPuntaje = p; }
      });
      var valores = {
        'SALUDO': g.saludo || saludoAutomatico(g.personas),
        'INVITADOS': g.personas.join(' / '),
        'ACOMPAÑANTES': g.acompanantes,
        'CUPOS': g.personas.length + g.acompanantes,
        'LADO': g.lado,
        'GRUPO': g.grupo,
        'RELACIÓN': g.relacion,
      };
      var fila;
      if (mejor) {
        mejor.usada = true;
        fila = datos[mejor.r];
        if (String(fila[E['ESTADO']]) === QUITADA) fila[E['ESTADO']] = 'SIN RESPUESTA';
      } else {
        while (libre < datos.length && normalizarCodigo(datos[libre][E['CODIGO']])) libre++;
        if (libre >= datos.length) datos.push(datos[0].map(function () { return ''; }));
        fila = datos[libre];
        var nuevo;
        do { nuevo = codigoAlAzar(); } while (usados[nuevo]);
        usados[nuevo] = true;
        fila[E['CODIGO']] = nuevo;
        fila[E['ENVIADA']] = 'NO';
        fila[E['ESTADO']] = 'SIN RESPUESTA';
        fila[E['ASISTEN']] = 0;
        fila[E['NO ASISTEN']] = 0;
        nuevas.push(valores['SALUDO']);
      }
      var cambio = false;
      Object.keys(valores).forEach(function (k) {
        if (E[k] === undefined) return;
        if (String(fila[E[k]]) !== String(valores[k])) { fila[E[k]] = valores[k]; cambio = true; }
      });
      if (mejor && cambio) cambiadas++;
    });

    existentes.forEach(function (ex) {
      if (ex.usada || String(datos[ex.r][E['ESTADO']]) === QUITADA) return;
      datos[ex.r][E['ESTADO']] = QUITADA;
      quitadas.push(String(datos[ex.r][E['SALUDO']]));
    });

    escribirColumnas(t.hoja, datos, E, ['CODIGO', 'SALUDO', 'INVITADOS', 'ACOMPAÑANTES', 'CUPOS', 'LADO',
      'GRUPO', 'RELACIÓN', 'ENVIADA', 'ESTADO', 'ASISTEN', 'NO ASISTEN']);
  } finally {
    lock.releaseLock();
  }

  var msg = 'Listo.\n\n' +
    '• Invitaciones nuevas: ' + nuevas.length + (nuevas.length ? ' (' + nuevas.join(', ') + ')' : '') + '\n' +
    '• Invitaciones con cambios: ' + cambiadas + '\n' +
    '• Quitadas de la lista: ' + quitadas.length + (quitadas.length ? ' (' + quitadas.join(', ') + ')' : '') + '\n\n' +
    'Los links ya enviados no cambian. Las nuevas quedan con ENVIADA = NO.';
  avisar(msg);
}

/** Crea LISTA (una fila por persona) a partir de las invitaciones actuales. Solo si aún no existe. */
function prepararLista() {
  var ss = SpreadsheetApp.getActive();
  if (ss.getSheetByName(HOJA_LISTA)) { avisar('La hoja LISTA ya existe; no la toqué.'); return; }
  var t = leerHoja(HOJA_INVITACIONES);
  var E = t.enc;
  var filas = [];
  for (var r = 1; r < t.datos.length; r++) {
    var f = t.datos[r];
    if (!normalizarCodigo(f[E['CODIGO']]) || String(f[E['ESTADO']]) === QUITADA) continue;
    var personas = String(f[E['INVITADOS']] || '').split('/').map(function (s) { return s.trim(); }).filter(String);
    var acomp = parseInt(f[E['ACOMPAÑANTES']], 10) || 0;
    var saludo = String(f[E['SALUDO']] || '');
    var saludoManual = saludo !== saludoAutomatico(personas) ? saludo : '';
    personas.forEach(function (p, i) {
      filas.push([
        p,
        i < acomp ? 'SI' : 'NO',
        personas.length > 1 ? saludo : '',
        i === 0 ? saludoManual : '',
        f[E['LADO']], f[E['GRUPO']], f[E['RELACIÓN']], '',
      ]);
    });
  }
  var hoja = crearHojaLista(ss);
  if (filas.length) hoja.getRange(2, 1, filas.length, COLUMNAS_LISTA.length).setValues(filas);
  hoja.autoResizeColumns(1, COLUMNAS_LISTA.length);
  Logger.log('LISTA creada con ' + filas.length + ' personas.');
}

/** Menú: pide un CODIGO y borra sus respuestas (para limpiar pruebas). */
function borrarRespuestasMenu() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Borrar respuestas', 'Escribe el CODIGO de la invitación (columna A de INVITACIONES):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var code = normalizarCodigo(r.getResponseText());
  if (!code) return;
  if (ui.alert('¿Borrar todas las respuestas de ' + code + '? No se puede deshacer.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  ui.alert(borrarRespuestas(code) + ' fila(s) borrada(s). La invitación ' + code + ' quedó SIN RESPUESTA.');
}

/** Borra las filas de RESPUESTAS de un código y deja su invitación como SIN RESPUESTA. */
function borrarRespuestas(code) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var rs = leerHoja(HOJA_RESPUESTAS);
    var borradas = 0;
    for (var r = rs.datos.length - 1; r >= 1; r--) {
      if (normalizarCodigo(rs.datos[r][rs.enc['CODIGO']]) === code) {
        rs.hoja.deleteRow(r + 1);
        borradas++;
      }
    }
    var inv = buscarInvitacionFila(code);
    if (inv) {
      var limpio = { 'ESTADO': 'SIN RESPUESTA', 'ASISTEN': 0, 'NO ASISTEN': 0, 'ÚLTIMA RESPUESTA': '' };
      limpio[COL_RESTRICCIONES] = '';
      actualizarInvitacion(inv, limpio);
    }
    return borradas;
  } finally {
    lock.releaseLock();
  }
}

function buscarInvitacionFila(code) {
  var t = leerHoja(HOJA_INVITACIONES);
  for (var r = 1; r < t.datos.length; r++) {
    if (normalizarCodigo(t.datos[r][t.enc['CODIGO']]) === code) return r + 1;
  }
  return null;
}

/* ---------- Mensaje de la invitación por WhatsApp ---------- */

/** Reescribe la columna MENSAJE de INVITACIONES con el texto vigente. Se puede correr varias veces. */
function actualizarMensajes() {
  var t = leerHoja(HOJA_INVITACIONES);
  var L = function (col) { return colLetra(t.enc[col] + 1); };
  var n = Math.max(t.hoja.getMaxRows() - 1, 1);
  var formulas = [];
  for (var r = 2; r <= n + 1; r++) formulas.push([formulaLocal(formulaMensaje(r, L))]);
  t.hoja.getRange(2, t.enc['MENSAJE'] + 1, n, 1).setFormulas(formulas);
  avisar('Listo: MENSAJE actualizado en ' + n + ' filas.');
}

/** Tuteo si la invitación nombra a una persona; "ustedes" si INVITADOS tiene varias (separadas por "/"). */
function formulaMensaje(r, L) {
  var pl = 'ISNUMBER(SEARCH("/",' + L('INVITADOS') + r + '))';
  var tx = function (plural, singular) { return '"&IF(' + pl + ',"' + plural + '","' + singular + '")&"'; };
  return '=IF(' + L('CODIGO') + r + '="","",' +
    '"¡Hola "&' + L('SALUDO') + r + '&"! 💍 Estamos felices de ' + tx('contarles', 'contarte') +
    ' que nos casamos y nos encantaría que nos ' + tx('acompañen', 'acompañes') +
    ' el sábado 6 de marzo de 2027 en Catamapu, Talagante. En este link está ' + tx('su', 'tu') +
    ' invitación personal con todos los detalles. Por favor ' + tx('confirmen su', 'confirma tu') +
    ' asistencia ahí antes del "&CONFIG!$B$3&" 🙌🏼"&CHAR(10)&CHAR(10)&' + L('LINK') + r +
    '&CHAR(10)&CHAR(10)&"Con cariño, "&CONFIG!$B$4)';
}

/* ---------- Reconfirmación por WhatsApp (unas semanas antes del matrimonio) ---------- */

var COLS_RECONF = ['RECONFIRMACIÓN', 'WHATSAPP RECONF.', 'RECONF. ENVIADA'];

/** Datos que usa el mensaje de reconfirmación, en CONFIG (filas 5 a 8). Solo escribe los que faltan. */
function configurarDatosReconfirmacion() {
  var cfg = SpreadsheetApp.getActive().getSheetByName('CONFIG');
  var filas = [
    ['LINK UBICACIÓN', 'https://www.google.com/maps/search/?api=1&query=Catamapu+Centro+de+Eventos+Av.+Lonqu%C3%A9n+Sur+18960+Talagante', 'Google Maps de Catamapu (va en la reconfirmación).'],
    ['LINK LISTA DE REGALOS', '', 'Link público de invitalo.cl. Si está vacío, la reconfirmación no menciona la lista.'],
    ['DATOS TRANSFERENCIA', 'Felipe Arriagada\n19.113.194-0\nBanco de Chile\nCuenta Corriente\n00-405-06675-09\nfelipe.arriagada.28@gmail.com', 'Datos que se copian tal cual en la reconfirmación.'],
    ['FECHA (TEXTO)', 'sábado 6 de marzo', 'Cómo se nombra la fecha en los mensajes.'],
  ];
  filas.forEach(function (f, i) {
    var fila = 5 + i;
    if (String(cfg.getRange(fila, 1).getValue()).trim() !== f[0]) cfg.getRange(fila, 1, 1, 3).setValues([f]);
  });
  // Formato texto: si no, Sheets convierte "6 de febrero" o "sábado 6 de marzo" en una fecha de este año.
  cfg.getRange('B3').setNumberFormat('@').setValue('6 de febrero');
  cfg.getRange('B8').setNumberFormat('@').setValue('sábado 6 de marzo');
}

/**
 * Las fórmulas se escriben con comas; si la planilla usa punto y coma (configuración regional de Chile),
 * se convierten las comas que están fuera de los textos entre comillas.
 */
function formulaLocal(f) {
  if (formulaLocal.pyc === undefined) {
    var celda = SpreadsheetApp.getActive().getSheetByName('CONFIG').getRange('Z1');
    celda.setFormula('=IF(TRUE,1,0)');
    SpreadsheetApp.flush();
    formulaLocal.pyc = celda.getDisplayValue() !== '1';
    celda.clearContent();
  }
  if (!formulaLocal.pyc) return f;
  var out = '', enTexto = false;
  for (var i = 0; i < f.length; i++) {
    var ch = f.charAt(i);
    if (ch === '"') enTexto = !enTexto;
    out += !enTexto && ch === ',' ? ';' : ch;
  }
  return out;
}

/** Agrega (o refresca) las columnas de reconfirmación al final de INVITACIONES. Se puede correr varias veces. */
function agregarReconfirmacion() {
  configurarDatosReconfirmacion();
  var t = leerHoja(HOJA_INVITACIONES);
  var hoja = t.hoja;
  var ultimaCol = hoja.getLastColumn();
  COLS_RECONF.forEach(function (c) {
    if (t.enc[c] === undefined) {
      ultimaCol++;
      hoja.getRange(1, ultimaCol).setValue(c).setFontWeight('bold').setBackground('#0d2b0f').setFontColor('#fbf6e3');
      t.enc[c] = ultimaCol - 1;
    }
  });
  var n = Math.max(hoja.getMaxRows() - 1, 1);
  var L = function (col) { return colLetra(t.enc[col] + 1); };
  var formulasMsg = [], formulasWa = [];
  for (var r = 2; r <= n + 1; r++) {
    formulasMsg.push([formulaLocal(formulaReconfirmacion(r, L))]);
    formulasWa.push([formulaLocal('=IF(' + L('RECONFIRMACIÓN') + r + '="","",HYPERLINK("https://wa.me/"&SUBSTITUTE(SUBSTITUTE(' +
      L('TELÉFONO') + r + ',"+","")," ","")&"?text="&ENCODEURL(' + L('RECONFIRMACIÓN') + r + '),"Reconfirmar ↗"))')]);
  }
  hoja.getRange(2, t.enc['RECONFIRMACIÓN'] + 1, n, 1).setFormulas(formulasMsg).setWrap(false);
  hoja.getRange(2, t.enc['WHATSAPP RECONF.'] + 1, n, 1).setFormulas(formulasWa);
  var regla = SpreadsheetApp.newDataValidation().requireValueInList(['NO', 'SI'], true).build();
  hoja.getRange(2, t.enc['RECONF. ENVIADA'] + 1, n, 1).setDataValidation(regla);
  hoja.setColumnWidth(t.enc['RECONFIRMACIÓN'] + 1, 260);
  avisar('Listo: columnas de reconfirmación en INVITACIONES (aparece solo para quienes confirmaron que asisten).');
}

/** Mensaje de reconfirmación: solo si la invitación tiene al menos una persona que confirmó que asiste. */
function formulaReconfirmacion(r, L) {
  var saludo = L('SALUDO') + r, link = L('LINK') + r, asisten = L('ASISTEN') + r;
  var pl = 'N(' + asisten + ')>1';
  var tx = function (plural, singular) { return 'IF(' + pl + ',"' + plural + '","' + singular + '")'; };
  return '=IF(OR(' + L('CODIGO') + r + '="",N(' + asisten + ')<1),"",' +
    '"¡Hola "&' + saludo + '&"! 😁"&CHAR(10)&CHAR(10)&' +
    '"Ya queda muy poco para nuestro matrimonio y estamos terminando de organizar los últimos detalles. Queríamos reconfirmar "&' +
    tx('su', 'tu') + '&" asistencia para este "&CONFIG!$B$8&" 💍✨"&CHAR(10)&CHAR(10)&' +
    '"Si por algún motivo cambiaron "&' + tx('sus planes, les', 'tus planes, te') + '&" agradeceríamos que nos "&' +
    tx('avisaran', 'avisaras') + '&" a la brevedad."&CHAR(10)&CHAR(10)&' +
    '"En caso de que no "&' + tx('hayan', 'hayas') + '&" podido abrir los links de la invitación, "&' + tx('se', 'te') +
    '&" los dejamos nuevamente a continuación:"&CHAR(10)&CHAR(10)&' +
    '"💌 Invitación: "&' + link + '&CHAR(10)&' +
    '"📍 Ubicación Catamapu: "&CONFIG!$B$5&CHAR(10)&CHAR(10)&' +
    tx('Su', 'Tu') + '&" asistencia es lo más importante para nosotros. Si además "&' + tx('desean', 'deseas') +
    '&" hacernos un regalo, "&' + tx('les', 'te') + '&" dejamos estas opciones:"&CHAR(10)&CHAR(10)&' +
    'IF(CONFIG!$B$6="","","🎁 Lista de regalos: "&CONFIG!$B$6&CHAR(10)&CHAR(10))&' +
    '"Algunos nos han pedido los datos para realizar una transferencia directa. "&' + tx('Se', 'Te') +
    '&" los compartimos si así lo "&' + tx('prefieren', 'prefieres') + '&":"&CHAR(10)&CHAR(10)&' +
    'CONFIG!$B$7&CHAR(10)&CHAR(10)&' +
    '"¡Estamos muy felices de poder celebrar este día "&' + tx('con ustedes', 'contigo') + '&"! ⭐️"&CHAR(10)&CONFIG!$B$4)';
}

function colLetra(n) {
  var s = '';
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

/** Deja en CONFIG la dirección pública de la web (de ahí salen los links de INVITACIONES). */
function configurarLinkWeb() {
  SpreadsheetApp.getActive().getSheetByName('CONFIG').getRange('B2')
    .setValue('https://felipearriagadaaguilar.github.io/PagWebMatri/');
}

/** Reescribe la hoja LEEME con las instrucciones vigentes. */
function escribirLeeme() {
  var ss = SpreadsheetApp.getActive();
  var hoja = ss.getSheetByName('LEEME') || ss.insertSheet('LEEME');
  hoja.clear();
  var lineas = [
    'CÓMO SE USA ESTA PLANILLA',
    '',
    'LISTA DE INVITADOS (hoja LISTA)',
    '• La lista maestra está en "Organizacion Matrimonio 2.0" → INVITADOS: las filas con el mismo código en INVITACIÓN (ej. J1) comparten un link y ACOMPAÑANTE (NOMBRE) pone el nombre del +1.',
    '• Cuando esa lista esté lista, se vuelca aquí en LISTA (herramientas/lista_desde_organizacion.py) y se usa el menú de abajo.',
    '• Una fila por persona. ACOMPAÑANTE = SI si puede traer a alguien sin nombre (+1).',
    '• Para que varias personas reciban UN solo link (pareja, familia), escriban el mismo texto en JUNTAR CON (ej. "Familia Luo").',
    '• SALUDO es opcional: si lo dejan vacío se arma solo ("Rosa y Julio"). Úsenlo para casos como "Familia Luo".',
    '• Para quitar a alguien: borren su fila. Para corregir un nombre: escríbanlo bien.',
    '• Cuando terminen de editar: menú Matrimonio → Actualizar invitaciones desde LISTA.',
    '',
    'INVITACIONES — una fila = un link (se actualiza sola desde LISTA)',
    '• Las invitaciones que ya existían conservan su link y sus respuestas. Las nuevas aparecen con ENVIADA = NO.',
    '• Si sacan a todos los de una invitación, queda como QUITADA DE LA LISTA y su link deja de funcionar.',
    '• Para enviar: escriban el TELÉFONO (56912345678), hagan clic en "Enviar ↗" y cambien ENVIADA a SI.',
    '• No editen a mano CODIGO, SALUDO, INVITADOS, CUPOS ni las columnas celestes: se pisan al actualizar.',
    '• TELÉFONO, ENVIADA y NOTAS sí son de ustedes: no se pisan.',
    '',
    'RECONFIRMACIÓN — unas semanas antes del matrimonio',
    '• La columna RECONFIRMACIÓN se llena sola solo para quienes confirmaron que asisten. Hagan clic en \"Reconfirmar ↗\" y marquen RECONF. ENVIADA = SI.',
    '• El link de la lista de regalos, los datos de transferencia y la fecha salen de CONFIG (filas 5 a 8).',
    '',
    'RESPUESTAS y RESUMEN se llenan solos cuando los invitados confirman en la web.',
    '• Restricción alimentaria: en RESPUESTAS hay una fila por persona (RESTRICCIÓN ALIMENTARIA = SI/NO y el detalle en DIETA / ALERGIAS).',
    '• En INVITACIONES, RESTRICCIONES ALIMENTARIAS resume cada invitación (ej. "Ana Pérez: celíaca"). NO = confirmaron sin restricciones.',
  ];
  hoja.getRange(1, 1, lineas.length, 1).setValues(lineas.map(function (l) { return [l]; }));
  hoja.getRange(1, 1).setFontWeight('bold').setFontSize(14);
  [3, 12].forEach(function (r) { hoja.getRange(r, 1).setFontWeight('bold'); });
  hoja.setColumnWidth(1, 900);
}

/** Muestra el mensaje en la planilla, o en el registro si se ejecuta desde el editor. */
function avisar(msg) {
  try {
    SpreadsheetApp.getUi().alert(msg);
  } catch (e) {
    Logger.log(msg);
  }
}

function leerGruposDeLista() {
  var t = leerHoja(HOJA_LISTA);
  var L = t.enc;
  var faltan = ['NOMBRE COMPLETO', 'ACOMPAÑANTE', 'JUNTAR CON'].filter(function (c) { return L[c] === undefined; });
  if (faltan.length) return { error: 'A la hoja LISTA le faltan las columnas: ' + faltan.join(', ') + '. No cambies los títulos de la fila 1.' };
  var porClave = {}, lista = [], vistos = {}, repetidos = [];
  for (var r = 1; r < t.datos.length; r++) {
    var f = t.datos[r];
    var nombre = String(f[L['NOMBRE COMPLETO']] || '').replace(/\s+/g, ' ').trim();
    if (!nombre) continue;
    var n = nombreNormal(nombre);
    if (vistos[n]) repetidos.push(nombre);
    vistos[n] = true;
    var juntar = String(f[L['JUNTAR CON']] || '').trim();
    var clave = juntar ? 'G:' + nombreNormal(juntar) : 'P:' + r;
    var g = porClave[clave];
    if (!g) {
      g = porClave[clave] = { personas: [], acompanantes: 0, saludo: '', lado: '', grupo: '', relacion: '' };
      lista.push(g);
    }
    g.personas.push(nombre);
    if (/^s[ií]/i.test(String(f[L['ACOMPAÑANTE']] || ''))) g.acompanantes++;
    if (L['SALUDO'] !== undefined && !g.saludo) g.saludo = String(f[L['SALUDO']] || '').trim();
    if (L['LADO'] !== undefined && !g.lado) g.lado = String(f[L['LADO']] || '').trim();
    if (L['GRUPO'] !== undefined && !g.grupo) g.grupo = String(f[L['GRUPO']] || '').trim();
    if (L['RELACIÓN'] !== undefined && !g.relacion) g.relacion = String(f[L['RELACIÓN']] || '').trim();
  }
  if (repetidos.length) return { error: 'Estos nombres están repetidos en LISTA: ' + repetidos.join(', ') + '. Deja uno solo.' };
  return { lista: lista };
}

/** Escribe columnas completas de una vez (sin tocar las columnas con fórmulas como LINK o MENSAJE). */
function escribirColumnas(hoja, datos, E, columnas) {
  var n = datos.length - 1;
  var filasAntes = hoja.getLastRow();
  columnas.forEach(function (col) {
    if (E[col] === undefined) return;
    hoja.getRange(2, E[col] + 1, n, 1).setValues(datos.slice(1).map(function (f) { return [f[E[col]]]; }));
  });
  // Filas agregadas al final: copiar las fórmulas (LINK, MENSAJE, WHATSAPP) de la fila 2.
  if (datos.length > filasAntes) {
    ['LINK', 'MENSAJE', 'WHATSAPP', 'RECONFIRMACIÓN', 'WHATSAPP RECONF.'].forEach(function (col) {
      if (E[col] === undefined) return;
      var origen = hoja.getRange(2, E[col] + 1);
      for (var r = filasAntes + 1; r <= datos.length; r++) origen.copyTo(hoja.getRange(r, E[col] + 1));
    });
  }
}

function crearHojaLista(ss) {
  var hoja = ss.insertSheet(HOJA_LISTA, 0);
  hoja.getRange(1, 1, 1, COLUMNAS_LISTA.length).setValues([COLUMNAS_LISTA])
    .setFontWeight('bold').setBackground('#0d2b0f').setFontColor('#fbf6e3');
  hoja.setFrozenRows(1);
  var reglaSiNo = SpreadsheetApp.newDataValidation().requireValueInList(['SI', 'NO'], true).build();
  hoja.getRange(2, 2, 500, 1).setDataValidation(reglaSiNo);
  return hoja;
}

/** "Rosa" · "Rosa y Julio" · "Ana, Luis y Tomás" (con nombres compuestos como "Maria José"). */
function saludoAutomatico(personas) {
  var nombres = personas.map(function (p) {
    var ps = p.split(/\s+/);
    return ps.length > 2 && /^(maria|maría|juan|josé|jose)$/i.test(ps[0]) ? ps[0] + ' ' + ps[1] : ps[0];
  });
  if (nombres.length === 1) return nombres[0];
  return nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1];
}

/** Nombre comparable: sin tildes ni mayúsculas, pero conservando iniciales ("Ana Pérez G." ≠ "Ana Pérez"). */
function nombreNormal(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9ñ\s]/g, ' ')
    .split(/\s+/).filter(String).join(' ');
}

/* ---------- Utilidades ---------- */

function codigoAlAzar() {
  var s = '';
  for (var i = 0; i < 6; i++) s += ALFABETO.charAt(Math.floor(Math.random() * ALFABETO.length));
  return s;
}

function normalizarCodigo(c) {
  return String(c || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Recorta el texto y evita que la planilla lo interprete como fórmula. */
function limpiar(v, max) {
  var s = String(v || '').replace(/\s+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
