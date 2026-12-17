# Postcards from Kedi

A small browser game about a pixel cat living in a pixel world you own. You pet it, feed it and play with it, and it gets on with its own life in between: naps, stalks butterflies, brings you gifts and asks for you when it is bored. You can swap the cat, grow new worlds or build one tile by tile, then keep the moment as a postcard or a QR code.

Play it at https://github.com/dontseyit/postcards-from-kedi

<img width="320" height="400" alt="kedis-garden-postcard(1)" src="https://github.com/user-attachments/assets/d64b0da3-b76a-4f49-9553-a3948de98f6b"/>

## Run it locally

The game is plain HTML, CSS and JavaScript modules, with no build step and no dependencies. Browsers only load JavaScript modules over http, so opening `index.html` straight from disk (`file://`) shows an empty page. Serve the folder with any static server instead:

```sh
python3 -m http.server
```

Then open http://localhost:8000.

## Tests

```sh
node tests/run.mjs
```

The tests cover the world format, storage, the builder's edits, the QR encoder and seeded runs of the cat simulation. They need Node and nothing to install.

## Code map

`docs/product.md` is the spec: what the game does and how each part works. `docs/facts.md` records how the earlier version behaved, which the world format still follows so old saves and exported files keep opening.

- `index.html`: the page and its fixed markup.
- `js/main.js`: start-up and the frame loop. `js/app.js`: the open world, play and build modes, undo, saving.
- `js/world/`: the world format, browser storage, edits, the world generator and palettes.
- `js/sim/`: the cat (needs, emotions, a behaviour brain, navigation) and the creatures.
- `js/render/`: drawing the world on a canvas.
- `js/ui/`: the play view, sheets, input, the guide, and the builder in `js/ui/builder/`.
- `js/share/`: the postcard and the QR code.
- `css/`: design tokens, the play view and the builder.

## Licence

GPL-3.0. See [LICENSE](LICENSE).

## Credits

- Palettes from [Lospec](https://lospec.com/palette-list): "Lost Century" by SurrealEmber, "EPHEMERA" by K C and "Japanese Woodblock" by Polyducks.
- Fonts: [Urbanist](https://github.com/coreyhu/Urbanist) and [DM Mono](https://github.com/googlefonts/dm-mono), both under the SIL Open Font License (`fonts/OFL-*.txt`).

<!-- Ko-fi badge -->
<a href="https://ko-fi.com/dontseyit">
  <img src="https://img.shields.io/badge/ko--fi%20-Buy%20me%20a%20pretzel-ff5e5b?logo=ko-fi&logoColor=white" alt="Ko-fi">
</a>
