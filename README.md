# Formulario de Legalización (gratis: Google Sheets + Apps Script + GitHub Pages)

Formulario web para que los legalizadores registren cada legalización: quién registra, proyecto,
las 2 estampas escaneadas (foto → PDF automático) y, si hubo novedades, el memo escaneado.
Todo queda guardado en tu hoja de Google Sheets y los archivos en Google Drive. Sin Vercel, sin costos.

## Archivos

- `apps-script/Code.gs` → backend (se pega en el editor de Apps Script de tu Sheet).
- `index.html` → el formulario (se publica en GitHub Pages).

---

## Paso 1 — Backend en Google Sheets

1. Abre tu hoja: https://docs.google.com/spreadsheets/d/1MXLc-sI8YD5yy4B2kefYRzpNgVEUBh85zQw9hfKCXpc/edit
2. Menú **Extensiones → Apps Script**.
3. Borra el contenido de `Code.gs` que aparece por defecto y pega todo el contenido del archivo
   `apps-script/Code.gs` de esta carpeta.
4. Guarda (ícono de disco o `Ctrl+S`).
5. En el selector de funciones (arriba, junto al ícono de ejecutar ▶) elige `inicializar` y presiona **Ejecutar**.
   - La primera vez te pedirá autorizar permisos (es tu propia cuenta de Google, es seguro). Acepta.
   - Esto crea automáticamente las hojas `Registros`, `Legalizadores` y `Proyectos` dentro de tu Spreadsheet.
6. Ve a la hoja (pestaña) **Legalizadores** y escribe en la columna A, una por fila, los nombres de las
   personas que pueden registrar (fila 1 es el encabezado "Nombre", los nombres van desde la fila 2).
7. Ve a la hoja **Proyectos** y haz lo mismo con los nombres de los proyectos.
   - Puedes editar estas dos listas cuando quieras, sin tocar el código ni el formulario.

### Publicar como Aplicación Web

1. En el editor de Apps Script: **Implementar → Nueva implementación**.
2. Tipo de implementación: **Aplicación web**.
3. Configura:
   - **Ejecutar como:** Yo (tu cuenta)
   - **Quién tiene acceso:** Cualquier usuario
4. Haz clic en **Implementar** y autoriza de nuevo si te lo pide.
5. Copia la **URL de la aplicación web** que te entrega (termina en `/exec`). La vas a necesitar en el paso 2.

> Cada vez que modifiques `Code.gs` más adelante, debes volver a **Implementar → Gestionar implementaciones →
> ✏️ editar → Nueva versión → Implementar** para que los cambios surtan efecto en la URL publicada.

---

## Paso 2 — Configurar el formulario

1. Abre `index.html` con un editor de texto.
2. Busca esta línea cerca del inicio del `<script>`:
   ```js
   const CONFIG = {
     SCRIPT_URL: "PEGA_AQUI_LA_URL_DE_TU_APPS_SCRIPT_WEB_APP"
   };
   ```
3. Reemplaza el texto entre comillas por la URL que copiaste en el paso anterior (la que termina en `/exec`).
4. Guarda el archivo.

---

## Paso 3 — Publicar gratis en GitHub Pages

1. Crea un repositorio nuevo en GitHub (puede ser público o privado si tienes GitHub Pro; Pages gratis
   funciona directo con repos públicos).
2. Sube el archivo `index.html` (ya editado con tu URL) a la raíz del repositorio.
3. Entra a **Settings → Pages** del repositorio.
4. En "Build and deployment" elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`. Guarda.
5. Espera 1-2 minutos. GitHub te dará una URL tipo:
   `https://tu-usuario.github.io/tu-repositorio/`
6. Esa es la URL que compartes con los legalizadores (funciona perfecto desde el celular).

Dime si quieres que lo suba yo mismo a un repositorio de GitHub tuyo — necesito que me confirmes el
nombre de usuario/repositorio y que el repo ya exista (o me autorices a crearlo).

---

## Cómo funciona el flujo para el legalizador

1. **Datos**: elige quién registra y el proyecto (listas que tú administras en el Sheet). La fecha/hora
   se toma automáticamente en el momento de finalizar.
2. **Estampas**: toma foto (o varias páginas) de la Estampa 1 y la Estampa 2, o adjunta el PDF si ya
   lo tiene escaneado. Las fotos se combinan automáticamente en un PDF.
3. **Novedades**: si no hubo novedad, pasa directo a confirmar. Si hubo, debe escanear/adjuntar el memo
   y puede añadir observaciones.
4. **Confirmar y finalizar**: revisa el resumen y envía. Recibe un folio de confirmación
   (ej. `LEG-20261207-0001`).

## Dónde queda guardada la información

- **Google Sheets**, pestaña `Registros`: una fila por legalización con folio, fecha, hora, legalizador,
  proyecto, si hubo novedades, observaciones y los enlaces a los PDF en Drive.
- **Google Drive**: carpeta `Legalizaciones - Adjuntos / <Proyecto> / <Fecha>` con los PDF de cada estampa
  y, si aplica, el memo de novedades.

## Notas

- No se requiere que el legalizador tenga cuenta de Google para usar el formulario.
- Las imágenes se comprimen automáticamente antes de generar el PDF para que el envío sea rápido incluso
  con datos móviles.
- Si cambias los nombres de las columnas o agregas campos, ajusta `ENCABEZADOS` y el `appendRow` en
  `Code.gs`, y el payload correspondiente en `index.html`.
