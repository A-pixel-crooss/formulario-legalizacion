/**
 * Backend del Formulario de Legalización.
 * Se instala como script ATADO a la hoja de cálculo (Extensiones > Apps Script),
 * así no necesita ID de spreadsheet ni credenciales: usa el dueño de la hoja.
 *
 * Hojas que administra dentro del mismo Spreadsheet (se crean solas si no existen):
 *   - "Registros"      -> cada legalización enviada desde el formulario
 *   - "Legalizadores"  -> lista editable de personas que pueden registrar (columna A)
 *   - "Proyectos"      -> lista editable de proyectos disponibles (columna A)
 *
 * Despliegue: Implementar > Nueva implementación > Aplicación web
 *   - Ejecutar como: Yo (tu cuenta)
 *   - Quién tiene acceso: Cualquier usuario
 * Copia la URL que te da y pégala en CONFIG.SCRIPT_URL dentro de index.html.
 */

var SHEET_REGISTROS = 'Registros';
var SHEET_LEGALIZADORES = 'Legalizadores';
var SHEET_PROYECTOS = 'Proyectos';
var CARPETA_RAIZ = 'Legalizaciones - Adjuntos';

var ENCABEZADOS = [
  'Folio',
  'Fecha y hora',
  'Legalizador',
  'Proyecto',
  'Novedades',
  'Observaciones novedades',
  'Enlace estampa',
  'Enlace memo de novedades'
];

function doGet(e) {
  var accion = e.parameter.action;

  if (accion === 'listas') {
    return salidaJSON({
      ok: true,
      legalizadores: leerLista(SHEET_LEGALIZADORES),
      proyectos: leerLista(SHEET_PROYECTOS)
    });
  }

  return ContentService.createTextOutput(
    'API de legalizaciones activa. Usa el formulario publicado en GitHub Pages.'
  ).setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    var datos = JSON.parse(e.postData.contents);
    validarDatos(datos);

    var carpeta = obtenerCarpetaDestino(datos.proyecto, datos.fecha);

    var urlEstampa = guardarArchivo(carpeta, datos.estampa, 'Estampa');
    var urlMemo = 'Sin novedad';
    if (datos.novedades === 'si') {
      urlMemo = guardarArchivo(carpeta, datos.memoNovedades, 'MemoNovedades');
    }

    var folio = siguienteFolio();
    var hoja = obtenerOCrearHoja(SHEET_REGISTROS, ENCABEZADOS);
    var fechaHora = construirFechaHora(datos.fecha, datos.hora);

    hoja.appendRow([
      folio,
      fechaHora,
      datos.legalizador,
      datos.proyecto,
      datos.novedades === 'si' ? 'Sí' : 'No',
      datos.observaciones || '',
      urlEstampa,
      urlMemo
    ]);

    return salidaJSON({ ok: true, folio: folio });
  } catch (err) {
    return salidaJSON({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

function validarDatos(datos) {
  if (!datos.legalizador) throw new Error('Falta el legalizador.');
  if (!datos.proyecto) throw new Error('Falta el proyecto.');
  if (!datos.fecha || !datos.hora) throw new Error('Falta fecha u hora.');
  if (!datos.estampa || !datos.estampa.base64) throw new Error('Falta la estampa.');
  if (datos.novedades === 'si' && (!datos.memoNovedades || !datos.memoNovedades.base64)) {
    throw new Error('Marcaste novedades pero falta el memo escaneado.');
  }
}

function construirFechaHora(fecha, hora) {
  // fecha: 'YYYY-MM-DD', hora: 'HH:MM:SS'
  var partes = fecha.split('-');
  var horaPartes = hora.split(':');
  return new Date(
    Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]),
    Number(horaPartes[0]), Number(horaPartes[1]), Number(horaPartes[2] || 0)
  );
}

function guardarArchivo(carpeta, archivo, etiqueta) {
  var bytes = Utilities.base64Decode(archivo.base64);
  var nombre = etiqueta + '_' + archivo.filename;
  var blob = Utilities.newBlob(bytes, archivo.mimeType || 'application/pdf', nombre);
  var file = carpeta.createFile(blob);
  return file.getUrl();
}

function obtenerCarpetaDestino(proyecto, fecha) {
  var raiz = obtenerOCrearCarpeta(DriveApp.getRootFolder(), CARPETA_RAIZ);
  var porProyecto = obtenerOCrearCarpeta(raiz, proyecto || 'Sin proyecto');
  var porFecha = obtenerOCrearCarpeta(porProyecto, fecha || 'Sin fecha');
  return porFecha;
}

function obtenerOCrearCarpeta(padre, nombre) {
  var it = padre.getFoldersByName(nombre);
  if (it.hasNext()) return it.next();
  return padre.createFolder(nombre);
}

function obtenerOCrearHoja(nombre, encabezados) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = ss.getSheetByName(nombre);
  if (!hoja) {
    hoja = ss.insertSheet(nombre);
    hoja.appendRow(encabezados);
    hoja.setFrozenRows(1);
  }
  return hoja;
}

function leerLista(nombreHoja) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = ss.getSheetByName(nombreHoja);
  if (!hoja) {
    hoja = ss.insertSheet(nombreHoja);
    hoja.appendRow(['Nombre']);
    hoja.setFrozenRows(1);
    return [];
  }
  var filas = hoja.getRange(2, 1, Math.max(hoja.getLastRow() - 1, 0), 1).getValues();
  return filas
    .map(function (f) { return String(f[0] || '').trim(); })
    .filter(function (v) { return v.length > 0; });
}

function siguienteFolio() {
  var props = PropertiesService.getScriptProperties();
  var actual = Number(props.getProperty('ULTIMO_FOLIO') || '0') + 1;
  props.setProperty('ULTIMO_FOLIO', String(actual));
  var hoy = new Date();
  var yyyymmdd = Utilities.formatDate(hoy, Session.getScriptTimeZone(), 'yyyyMMdd');
  return 'LEG-' + yyyymmdd + '-' + String(actual).padStart(4, '0');
}

function salidaJSON(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Ejecuta esto UNA vez manualmente desde el editor de Apps Script
 * para crear las hojas con sus encabezados antes de publicar el formulario.
 */
function inicializar() {
  obtenerOCrearHoja(SHEET_REGISTROS, ENCABEZADOS);
  leerLista(SHEET_LEGALIZADORES);
  leerLista(SHEET_PROYECTOS);
}

/**
 * Ejecuta esto UNA vez si ya tenías la hoja "Registros" creada con el
 * encabezado anterior (Fecha/Hora/Estampa 1/Estampa 2/Timestamp separados).
 * Solo reemplaza la fila 1 (encabezados); no borra ni reordena filas de datos.
 */
function migrarEncabezados() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = ss.getSheetByName(SHEET_REGISTROS);
  if (!hoja) {
    inicializar();
    return;
  }
  hoja.getRange(1, 1, 1, ENCABEZADOS.length).setValues([ENCABEZADOS]);
}
