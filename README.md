# SPFxT

Hice este tema basado en ideas de otras personas y extrayendo cosas que me llamaron la atención de cada uno para hacer uno a mi medida. Si te gusta, siéntete libre de instalarlo.

SPFxT es un tema de terminal para Spotify, construido sobre [Spicetify](https://spicetify.app). Usa esquinas rectas, paneles enmarcados, separadores punteados y prompts `>`; los colores salen de la portada de la canción que está sonando.

## Capturas

![Vista principal de SPFxT](screenshots/inicio.jpg)

## Características

- **Estilo terminal:** esquinas rectas, paneles enmarcados, separadores punteados y prompts `>`.
- **Color dinámico:** los colores salen de la portada de la canción que está sonando, o eliges uno fijo.
- **Fondos a tu gusto:** portada desenfocada, una imagen propia o un color plano.
- **Galería de fondos:** guarda archivos locales o agrega imágenes por URL, todo en tu equipo.
- **Panel de ajustes:** idioma, color, fondo, desenfoque, brillo y saturación en un solo lugar.
- **Animación de impresión:** el panel aparece como si una terminal lo escribiera, sin scanlines.
- **Español e inglés:** cambia el idioma desde la cabecera del panel.
- **Controles nativos corregidos:** los selectores de Spotify, incluido el de idioma, se ven como el resto del tema.

## Instalación

### Spicetify Marketplace

Busca **SPFxT** en la pestaña Themes del Marketplace y pulsa Install.

### Manual

1. Instala [Spicetify](https://spicetify.app/docs/getting-started).
2. Copia `user.css`, `color.ini` y `theme.js` en una carpeta llamada `SPFxT` dentro de los temas de Spicetify:
   - Windows: `%APPDATA%\spicetify\Themes\SPFxT`
   - Linux / macOS: `~/.config/spicetify/Themes/SPFxT`
3. Ejecuta:

   ```powershell
   spicetify config current_theme SPFxT
   spicetify config color_scheme SPFxT
   spicetify config inject_theme_js 1
   spicetify apply
   ```

4. Si Spotify estaba abierto, ciérralo y vuelve a abrirlo.

## Uso

- Abre el panel con el botón de engranaje junto a tu perfil.
- Idioma: selector `ES` / `EN` en la cabecera del panel.
- Color: modo dinámico (sigue la portada) o manual.
- Fondo: portada, imagen (archivo local o URL) o color plano.
- Desenfoque, brillo y saturación ajustan la portada y las imágenes.
