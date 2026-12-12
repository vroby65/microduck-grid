# Microduck — Into the Grid · Three.js 3D

[Gioca online](https://vroby65.github.io/microduck-grid/) (edizione inglese) · [Branch in inglese](https://github.com/vroby65/microduck-grid/tree/main)

Apri **index.html** con un doppio clic in Chrome, Edge, Firefox o Safari. Il file contiene Three.js r187 e tutto il gioco: **non servono server, installazioni o Internet**. Puoi copiarlo da solo su un altro computer. Il browser deve supportare WebGL 2 e avere l'accelerazione grafica attiva.

Questa edizione usa una vera scena tridimensionale: geometrie, telecamera prospettica, modello CAD ufficiale di Microduck di Pollen Robotics con 15 articolazioni, ombre, illuminazione, materiali metallici e bloom. Puoi ruotare intorno a Microduck e avvicinare la visuale. La precedente versione 2D è conservata in `archivio-2d`.

Recupera gli **8 cristalli ciano** e attraversa il **portale arancio** prima del lockdown, entro **120 secondi**. Hai **3 scudi**. I droni magenta inseguono il robot quando si avvicina. Puoi saltare le barriere o aggirarle; lo scatto disattiva temporaneamente i droni che tocchi.

Ci sono quattro arene diverse. Man mano che avanzi, il tempo diminuisce e i droni diventano più veloci. Superata la quarta arena, riparti dalla prima a un livello di difficoltà più alto. Se perdi, riprovi lo stesso livello.

- **WASD / frecce**: muovi Microduck rispetto alla telecamera.
- **Trascina sulla scena con il mouse o il dito**: ruota la telecamera, anche nella schermata iniziale.
- **Rotella**: avvicina o allontana la telecamera.
- **C / pulsante ◉**: alterna visuale ravvicinata e panoramica.
- **Spazio**: salta. Puoi anche salire sopra le barriere.
- **Shift**: scatto nella direzione di movimento; ricarica in 2,2 secondi.
- **P / Esc**: pausa o ripresa. Cambiando finestra, il gioco va in pausa.
- **Invio**: inizia o riprova.
- **♪**: effetti sonori.
- **⛶**: schermo intero.

Su touch compaiono i pulsanti direzionali, Salto e Scatto. La minimappa mostra la posizione del robot, i cristalli, i droni e il portale. Il record viene salvato nel browser quando la memorizzazione locale è disponibile.

La musica parte all’avvio della partita. Usa **♪** per spegnere musica ed effetti. La musica si ferma in pausa, ma prosegue senza interruzioni tra i livelli superati. Il loop di sottofondo è [Penguin Planet (Authentic Edit)](MUSIC-LICENSE.md) di Void Main, pubblicato con licenza Green OpenMusic v1.1.

## Sorgenti e compilazione facoltativa

Per giocare basta `index.html`. Per modificare il gioco, i sorgenti sono in `src/game.js` e `src/template.html`. Con Node.js installato:

```sh
npm install
npm run build
```

La compilazione incorpora Three.js e il gioco in un unico HTML, senza import di moduli da file locali o CDN a runtime. Le licenze del motore sono incluse nel file HTML e in `THREE-LICENSE.txt`.

Il modello proviene da [pollen-robotics/microduck_rl](https://github.com/pollen-robotics/microduck_rl) ed è una conversione delle mesh ufficiali. Provenienza, modifiche e licenze sono in **MODEL-SOURCE.md** e **MODEL-LICENSE.md**.
