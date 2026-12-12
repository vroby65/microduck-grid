# Microduck: Into the Grid

[**Play on GitHub Pages**](https://vroby65.github.io/microduck-grid/) · [Italian edition](https://github.com/vroby65/microduck-grid/tree/italiano)

Collect **8 cyan crystals** and reach the **orange portal** before the 120-second lockdown. You have three shields. Jump over barriers and dash through magenta drones to disable them temporarily.

Play through four distinct arenas. Time runs shorter and drones get faster as you advance. After the fourth arena, the circuit starts over at a higher difficulty. A loss lets you retry the same stage.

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

The soundtrack starts when you start the game. Use **♪** to mute it and the sound effects. Music pauses with the game and continues uninterrupted between completed levels. The background loop is [Penguin Planet (Authentic Edit)](MUSIC-LICENSE.md) by Void Main, released under the Green OpenMusic License v1.1.

## Build from source

```sh
npm ci
npm run build
```

Edit `src/template.html` for the interface or `src/game.js` for gameplay. The build regenerates the standalone `index.html` without any runtime CDN dependency.

## Model and credits

The 3D meshes are by [Pollen Robotics](https://github.com/pollen-robotics/microduck_rl). They were converted, simplified, reoriented and animated for the game. The original and adapted meshes are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See [source and conversion details](MODEL-SOURCE.md), [model attribution and licensing](MODEL-LICENSE.md), and the bundled Three.js and fflate notices.
