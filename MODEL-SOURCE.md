# Modello Microduck: provenienza e conversione

Copyright **Pollen Robotics**.

Il personaggio utilizza le mesh CAD ufficiali del Microduck, non una ricostruzione approssimativa.

- Repository: https://github.com/pollen-robotics/microduck_rl
- Revisione utilizzata: `5cb94acc14fdaeca0e0e2b20e076b18761db0aaf`
- Modello: https://github.com/pollen-robotics/microduck_rl/blob/5cb94acc14fdaeca0e0e2b20e076b18761db0aaf/src/mjlab_microduck/robot/microduck/robot_walk.xml
- Mesh: `src/mjlab_microduck/robot/microduck/assets/*.stl`
- Posa di riposo: keyframe `STAND` in `scene_walk.xml`.

Le 39 mesh distinte vengono assemblate in 67 componenti visibili, usando le trasformazioni e i 15 giunti del modello MJCF. Vengono mantenuti materiali, proporzioni, testa, occhio singolo, becco articolato, collo, servomotori e piedi del CAD ufficiale.

## Modifiche rispetto alla sorgente

Le mesh STL sono convertite in geometrie indicizzate, semplificate con errore relativo massimo dello 0,15%, dotate di normali con spigoli a 45° e compresse. Le posizioni sono quantizzate a 16 bit per asse. Il modello è orientato dagli assi MuJoCo agli assi Three.js e ingrandito uniformemente per l'arena. Le animazioni di camminata, salto e testa sono animazioni del gioco applicate alle articolazioni originali; non sono una simulazione MuJoCo né le policy RL del robot fisico.

Il file `model/microduck.model.gz.json` documenta conteggi e geometrie convertite. Il pacchetto compresso `model/microduck.model.gz` viene incorporato nel file HTML durante la compilazione. Nessuna risorsa viene caricata da Internet all'avvio.

## Licenze e attribuzione

Le mesh originali e questa loro conversione/adattamento sono distribuite secondo **CC BY-NC-SA 4.0**: https://creativecommons.org/licenses/by-nc-sa/4.0/

Testo legale: https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode

Il file `MODEL-LICENSE.md` conserva la dichiarazione della sorgente. Le descrizioni MJCF sono Apache-2.0; la licenza è conservata in `MODEL-DESCRIPTION-LICENSE.txt`. Queste attribuzioni sono incluse anche nel file HTML autonomo.

## Riprodurre la conversione

Con NumPy e le dipendenze Node del progetto installate, a partire da un checkout della revisione indicata:

```sh
python3 tools/extract-microduck.py /percorso/microduck_rl /tmp/microduck-indexed.json
node tools/pack-microduck.mjs /tmp/microduck-indexed.json model/microduck.model.gz
npm run build
```
