# SPFxT

A terminal-style theme for Spotify, built on [Spicetify](https://spicetify.app). It started as a collection of ideas I liked from other themes and ended up becoming my own thing: sharp corners, framed panels, dotted dividers, a monospace typeface, and terminal details everywhere. If it clicks with you, install it.

Spanish version: [README.md](https://github.com/EDAKZIN/SPFxT/blob/main/README.md)

![SPFxT main view](https://raw.githubusercontent.com/EDAKZIN/SPFxT/main/screenshots/inicio.jpg)

## Features

- **Terminal look:** sharp corners, framed panels, dotted dividers, and `>` prompts.
- **Colors that follow the music:** the palette comes from the current cover art, or you can pick a fixed color.
- **Backgrounds your way:** blurred cover art, your own image, or a flat color.
- **Background gallery:** keep local images or add them by URL. They stay on your machine and appear as thumbnails.
- **Settings panel:** language, color, background, blur, brightness, saturation, and lyrics in one place.
- **Typewriter lyrics:** in cinema mode and the full lyrics view, the active line types itself out and upcoming lines stay hidden. The compact sidebar preview is left untouched.
- **Lyrics toggle:** turn the effect off in Settings > Lyrics to show the full text at once.
- **Lyrics that hold their place:** when a song ends or an instrumental section has no active line, everything already sung stays visible. Hovering over a line won't move the active marker.
- **Headers and cinema:** on Daily Mixes, Discover Weekly, and artist pages the header image fades out as you scroll. Cinema mode drops the frames and lets the theme background show through.
- **English and Spanish:** switch languages from the panel header.
- **Saved settings:** your configuration is stored on the device, with an IndexedDB backup.
- **Performance in mind:** gallery thumbnails are generated once and reused; finding the active lyric line reads styles without inserting elements into the DOM.

## Installation

### Spicetify Marketplace

1. Open Spicetify Marketplace.
2. Go to the Themes tab, search for **SPFxT**, and click Install.

### Manual

1. Install [Spicetify](https://spicetify.app/docs/getting-started).
2. Copy `user.css`, `color.ini`, and `theme.js` into a folder named `SPFxT` inside your Spicetify themes:
   - Windows: `%APPDATA%\spicetify\Themes\SPFxT`
   - Linux / macOS: `~/.config/spicetify/Themes/SPFxT`
3. Point Spicetify at the theme:

   ```powershell
   spicetify config current_theme SPFxT
   spicetify config color_scheme SPFxT
   spicetify config inject_theme_js 1
   spicetify apply
   ```

4. If Spotify was open, close and reopen it.

## Usage

- **Settings:** click the gear next to your profile.
- **Language:** use the `ES` / `EN` selector in the panel header.
- **Color:** dynamic mode (follows the cover art) or manual.
- **Background:** cover, image (local file or URL), or flat color.
- **Filters:** blur, brightness, and saturation affect the cover and your images.
- **Gallery:** click a thumbnail to use it. The X removes the image.
- **Lyrics:** open the lyrics view in the sidebar or turn on cinema mode. With `Typewriter lyrics` enabled, the current line types out and future lines wait hidden.

## Project layout

```
SPFxT/
├─ theme.js        Theme logic: palette, background, lyrics, and settings.
├─ user.css        Theme styles.
├─ color.ini       Base scheme for the first paint.
├─ manifest.json   Marketplace metadata.
├─ screenshots/    Screenshots.
└─ docs/
   └─ README.md    This file (English).
```

## Notes

- Tested on Windows with Spicetify 2.x and the Spotify desktop app.
- Backgrounds and settings live in Spotify's embedded browser storage (IndexedDB and localStorage). Clearing that data removes them.
- This is not an official Spotify or Spicetify theme.

## License

[MIT](https://github.com/EDAKZIN/SPFxT/blob/main/LICENSE)
