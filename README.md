# Last Patient

[Play Last Patient](https://last-patient.github.io/) in a desktop browser.

Explore an abandoned hospital by flashlight, collect three keys and escape before the monster catches you.

Use WASD to move, the mouse to look around and Shift to run. Press F for the flashlight, E to interact, M to mute and Esc to pause. The game includes a sudden jump scare.

## Development

The [Vite project](game/) includes the source code, tests and [game guide](game/README.md). Use Node.js 22.12 or newer.

```sh
cd game
npm ci
npm test
npm run dev
```

## GitHub Pages

The repository root contains the published build. Run `npm run build` inside `game/` and copy the contents of `game/dist/` into the repository root. Commit the updated index, assets and source to main. Keep the .nojekyll file in place. The build also creates a standalone Last Patient.html for offline play.
