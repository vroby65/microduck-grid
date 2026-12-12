# Microduck: Into the Grid

[**Play on GitHub Pages**](https://vroby65.github.io/microduck-grid/) · [Italian edition](https://github.com/vroby65/microduck-grid/tree/italiano)

Collect **8 cyan crystals** and reach the **orange portal** before the 120-second lockdown. You have three shields. Jump over barriers and dash through magenta drones to disable them temporarily.

The game is a single HTML file with Three.js, sound effects, and a 3D model adapted from Pollen Robotics' official Microduck CAD. The page also works offline: open `index.html` in a browser with WebGL 2 and hardware acceleration. On phones, use the on-screen movement, jump and dash controls.

| Input | Action |
| --- | --- |
| WASD or arrows | Move relative to the camera |
| Drag / mouse wheel | Orbit / zoom the camera |
| C | Switch between the close and wide views |
| Space / Shift | Jump / dash |
| P or Esc | Pause or resume |
| Enter | Start or retry |

The 2D prototype is kept in [the archive](archivio-2d/index.html) in its original Italian.

Press **♪** to enable the chiptune soundtrack and arcade sound effects. Audio starts muted; music pauses with the game. The background loop is [8-Bit Curious Theme](https://opengameart.org/content/8-bit-curious-theme) by emanresU, released under CC0 (see [music credits](MUSIC-LICENSE.md)).

## Build from source

```sh
npm ci
npm run build
```

Edit `src/template.html` for the interface or `src/game.js` for gameplay. The build regenerates the standalone `index.html` without any runtime CDN dependency.

## Model and credits

The 3D meshes are by [Pollen Robotics](https://github.com/pollen-robotics/microduck_rl). They were converted, simplified, reoriented and animated for the game. The original and adapted meshes are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [source and conversion details](MODEL-SOURCE.md), [model attribution and licensing](MODEL-LICENSE.md), and the bundled Three.js and fflate notices.
