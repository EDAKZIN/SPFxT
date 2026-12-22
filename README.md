# SPFxT

Tema de terminal para Spotify, hecho con [Spicetify](https://spicetify.app). Empecé tomando ideas de otros temas y terminé armando uno a mi medida: esquinas rectas, paneles enmarcados, separadores punteados, tipografía monoespaciada y detalles de terminal por todas partes. Si te gusta, instálalo.

English version: [docs/README.md](https://github.com/EDAKZIN/SPFxT/blob/main/docs/README.md)

![Vista principal de SPFxT](https://raw.githubusercontent.com/EDAKZIN/SPFxT/main/screenshots/inicio.jpg)

## Características

- **Estilo terminal:** esquinas rectas, paneles enmarcados, separadores punteados y prompts `>`.
- **Color dinámico:** la paleta sale de la portada de la canción que está sonando, o eliges un color fijo.
- **Fondos a tu gusto:** portada desenfocada, una imagen propia o un color plano.
- **Galería de fondos:** guarda archivos locales o añade imágenes por URL. Quedan en tu equipo y se muestran como miniaturas.
- **Panel de ajustes:** idioma, color, fondo, desenfoque, brillo, saturación y letras en un solo lugar.
- **Letras tipo terminal:** en cinema y en la vista completa de letras del panel lateral, la línea activa se escribe carácter a carácter y las que todavía no se cantan quedan ocultas. La muestra compacta del panel no se anima.
- **Ajuste de escritura:** puedes desactivar la animación desde Ajustes > Letras. Con el ajuste apagado, la letra aparece completa.
- **Letras estables:** al terminar la canción o en un tramo instrumental, lo ya cantado sigue visible. Pasar el mouse por encima no cambia la línea activa.
- **Cabeceras y cinema:** en Mix Diario, Descubrimiento Semanal y perfiles de artistas la imagen de cabecera se desvanece al hacer scroll. En cinema se quitan los marcos y se deja ver el fondo del tema.
- **Español e inglés:** cambia el idioma desde la cabecera del panel.
- **Ajustes guardados:** la configuración se guarda en el equipo y tiene un respaldo en IndexedDB.
- **Rendimiento cuidado:** las miniaturas de la galería se generan una vez y se reutilizan; la detección de la línea activa lee estilos sin insertar elementos en el DOM.

## Instalación

### Spicetify Marketplace

1. Abre Spicetify Marketplace.
2. Ve a la pestaña Themes, busca **SPFxT** y pulsa Install.

### Manual

1. Instala [Spicetify](https://spicetify.app/docs/getting-started).
2. Copia `user.css`, `color.ini` y `theme.js` en una carpeta llamada `SPFxT` dentro de los temas de Spicetify:
   - Windows: `%APPDATA%\spicetify\Themes\SPFxT`
   - Linux / macOS: `~/.config/spicetify/Themes/SPFxT`
3. Configura el tema:

   ```powershell
   spicetify config current_theme SPFxT
   spicetify config color_scheme SPFxT
   spicetify config inject_theme_js 1
   spicetify apply
   ```

4. Si Spotify estaba abierto, ciérralo y vuelve a abrirlo.

## Uso

- **Ajustes:** pulsa el engranaje junto a tu perfil.
- **Idioma:** selector `ES` / `EN` en la cabecera del panel.
- **Color:** modo dinámico (sigue la portada) o manual.
- **Fondo:** portada, imagen (archivo local o URL) o color plano.
- **Filtros:** desenfoque, brillo y saturación afectan a la portada y a las imágenes.
- **Galería:** toca una miniatura para usarla. La X elimina la imagen.
- **Letras:** abre la vista de letras del panel lateral o activa cinema. Con `Escribir letras` activado, la línea actual se escribe y las futuras esperan ocultas.

## Estructura del proyecto

```
SPFxT/
├─ theme.js        Lógica del tema: paleta, fondo, letras y ajustes.
├─ user.css        Estilos del tema.
├─ color.ini       Esquema base para el primer pintado.
├─ manifest.json   Metadatos para Spicetify Marketplace.
├─ screenshots/    Capturas.
└─ docs/
   └─ README.md    Versión en inglés.
```

## Notas

- Probado con Spicetify 2.x y Spotify de escritorio en Windows.
- Los fondos y la configuración se guardan en el navegador interno de Spotify (IndexedDB y localStorage). Si borras esos datos, se pierden.
- No es un tema oficial de Spotify ni de Spicetify.

## Licencia

[MIT](https://github.com/EDAKZIN/SPFxT/blob/main/LICENSE)
