# SPFxT

Tema de terminal para Spotify basado en Spicetify. Incluye un panel de ajustes, fondos personalizados (archivo local, URL o color plano) y textos en español e inglés.

## Contenido

- `color.ini`: esquema de color único `[SPFxT]`.
- `user.css`: estilos del tema y del panel.
- `theme.js`: lógica del panel, fondos e idioma.

## Requisitos

- Spotify para escritorio (Windows).
- Spicetify instalado y funcionando (`spicetify --version`).

## Instalación local

1. Copia la carpeta `SPFxT` en:

   ```
   %APPDATA%\spicetify\Themes\SPFxT
   ```

   La carpeta debe contener `color.ini`, `user.css` y `theme.js`.

2. Activa el tema:

   ```powershell
   spicetify config current_theme SPFxT
   spicetify config color_scheme SPFxT
   spicetify config inject_css 1
   spicetify config inject_theme_js 1
   spicetify config replace_colors 1
   spicetify apply
   ```

3. Si Spotify estaba abierto, ciérralo y vuelve a abrirlo.

### Actualizar una copia instalada

Copia otra vez `color.ini`, `user.css` y `theme.js` a la carpeta del tema y ejecuta:

```powershell
spicetify apply
```

## Uso del panel

- Abre el panel con el botón de engranaje junto a tu perfil.
- Idioma: selector `ES` / `EN` en la cabecera del panel.
- Color: modo dinámico (sigue la portada) o manual.
- Fondo:
  - `Portada`: usa la imagen de la canción actual.
  - `Imagen`: elige entre `Archivo local` o `URL`. Las imágenes locales se guardan en el navegador de Spotify; las de URL se descargan si el servidor lo permite.
  - `Color`: color plano con selector y código hexadecimal.
- Los controles de desenfoque, brillo y saturación solo se aplican a la portada y a las imágenes.

## Desinstalar y usar un tema del Marketplace

La forma más simple de cambiar de tema es instalar otro desde el Marketplace: al hacerlo, el Marketplace reemplaza el tema activo.

Si prefieres dejar Spotify como nuevo antes de instalar el tema del Marketplace:

```powershell
spicetify restore
```

Eso devuelve los archivos originales de Spotify. Después abre Spotify e instala el tema que quieras desde el Marketplace.

Para borrar solo este tema del disco:

```powershell
Remove-Item "$env:APPDATA\spicetify\Themes\SPFxT" -Recurse -Force
```

Si el tema se publica en el Marketplace, se instala y se quita igual que cualquier otro: instálalo desde `Marketplace > Themes > SPFxT`, y para quitarlo instala otro tema o ejecuta `spicetify restore`.

## Tipografía

El tema usa una pila monoespaciada del sistema: `Cascadia Mono`, `Consolas`, `Courier New` y, como respaldo, `monospace`. No descarga fuentes externas.

Para cambiar la tipografía, edita la variable en `user.css`:

```css
--spfxt-font: "Cascadia Mono", Consolas, "Courier New", monospace;
```

## Problemas comunes

- Los cambios no aparecen: cierra Spotify por completo y vuelve a abrirlo, o ejecuta `spicetify apply` de nuevo.
- El tema no aparece: revisa que la carpeta esté en `%APPDATA%\spicetify\Themes\SPFxT` y que `current_theme` sea `SPFxT`.
- Una URL no carga: el servidor puede bloquear la descarga; prueba con otra imagen o guárdala como archivo local.
