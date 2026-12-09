# Video por código

Creación de reels verticales 1080×1920 enteramente en código: la ilustración es SVG/React, los
tiempos salen del audio real y el render lo hace Remotion. No hay imagen ni video generado por IA.

Flujo: **guion → voz → tiempos por palabra → plan de escenas → stills → MP4**.

El guion puede ser tuyo: con `--from-file` el CLI importa tu texto y **no lo reescribe** (no lo pasa
por la IA, no lo resume ni lo parafrasea). La voz, los tiempos y las escenas salen de ese texto tal
cual, y esa es hoy la vía normal para el contenido bíblico. Sin `--from-file` el guion se genera a
partir de `--topic`, como siempre.

## Requisitos

- `node` ≥ 18 y dependencias instaladas (`npm install`).
- `ffmpeg` en el `PATH` (hoja de contacto de los stills).
- Una API de IA ya configurada: el CLI usa la misma que el entorno de Gentle Shell/OpenCode
  (`~/.local/share/opencode/auth.json`) y por defecto toma `opencode-go`.
- `ELEVENLABS_API_KEY` exportada o en el `.env` del proyecto, para generar la voz. La clave necesita
  el permiso `text_to_speech`, y las voces de librería (como la de la referencia) requieren plan pago:
  por eso el valor por defecto es una voz premade.

Variables opcionales:

| Variable            | Efecto                                                           |
| ------------------- | ---------------------------------------------------------------- |
| `VIDEO_PROVIDER`    | `opencode-go` (por defecto) u `orcarouter`.                      |
| `VIDEO_API_KEY`     | Fuerza la credencial, en lugar de `auth.json`.                   |
| `VIDEO_BASE_URL`    | Cambia el endpoint OpenAI-compatible.                            |
| `VIDEO_MODEL`       | Cambia el modelo (obligatorio con `orcarouter`).                 |
| `VIDEO_VOICE_ID`    | Voz de ElevenLabs (por defecto la del estilo de referencia).     |
| `VIDEO_TTS_MODEL`   | `eleven_v3` (por defecto) con respaldo `eleven_multilingual_v2`. |
| `VIDEO_CONCURRENCY` | Concurrencia del render (4 por defecto).                         |

## Uso

```bash
# flujo completo con un guion propio (el texto manda: no se reescribe)
node video/cli.mjs run --from-file guiones/salmo-23.txt [--slug salmo-23]

# solo importar el guion a video/out/<slug>/script.txt, sin llamar a la IA
node video/cli.mjs script --from-file guiones/salmo-23.txt [--slug salmo-23]

# flujo completo inventando el guion desde un tema
node video/cli.mjs run --topic "Jonás y los tres días dentro del pez"

# paso por paso, para corregir sin rehacer todo
node video/cli.mjs script --topic "..." [--hints "datos verificados"]
node video/cli.mjs voice  --slug jonas-y-los-tres-dias-dentro-del-pez
node video/cli.mjs plan   --slug jonas-y-los-tres-dias-dentro-del-pez [--force]
node video/cli.mjs stills --slug jonas-y-los-tres-dias-dentro-del-pez [--times 1,3,6]
node video/cli.mjs check  --slug jonas-y-los-tres-dias-dentro-del-pez
node video/cli.mjs render --slug jonas-y-los-tres-dias-dentro-del-pez
node video/cli.mjs music
```

### Un guion propio

`--from-file` copia tu texto a `video/out/<slug>/script.txt` y sigue el flujo normal: la voz lo lee
completo y las escenas se planean sobre él. La IA solo elige piezas visuales para el plan; el guion no
vuelve a pasar por el modelo.

- **Slug**: con `--slug` manda esa carpeta; sin `--slug` sale del nombre del archivo, sin extensión y
  slugificado (`Jonás y el pez.txt` → `jonas-y-el-pez`). Un archivo con `--slug` explícito no crea la
  carpeta derivada. El slug se normaliza igual en los dos casos, así que nunca puede apuntar fuera de
  `video/out/`.
- **Qué se toca del texto**: solo el espaciado. Se quita el BOM, CRLF/CR pasan a LF, se recortan los
  espacios al final de cada línea, tres o más saltos se colapsan a una línea en blanco y se recorta el
  inicio y el final. Ni una palabra se agrega, se quita ni se cambia; el `script.txt` termina con un
  único salto de línea, igual que el guion generado.
- **Qué se rechaza**: un archivo vacío o solo con espacios, y uno con menos de **25 palabras**. Son
  ~10 s de voz a 150 palabras por minuto: por debajo de eso no hay audio que partir en escenas y la
  compuerta de revisión solo puede fallar. El guion de referencia tenía 171 palabras. El mensaje dice
  cuántas palabras tiene el archivo y cuál es el mínimo.
- **Nada a medias**: la validación corre antes de escribir, así que un archivo rechazado no deja un
  `script.txt` parcial ni pisa el de una corrida anterior.

Tests del import: `cd video && node --test lib/script-import.test.mjs`.

`check` es la compuerta de revisión: corre reglas deterministas sobre el plan y los stills y corta el
render si algo está mal. `render` la ejecuta solo, salvo que pases `--force`.

Si regenerás la voz, **el plan viejo queda invalidado**: embebe las captions del audio anterior y de
ellas salen los frames de cada escena. `plan` lo detecta y se niega a reutilizarlo, así que después de
`voice` hay que correr `plan --force` antes de `stills` o `render`.

| Regla                           | Qué detecta                                       |
| ------------------------------- | ------------------------------------------------- |
| `empty-scene`                   | escena que no dibuja nada                         |
| `caption-collision`             | elemento dentro de la banda de subtítulos         |
| `figure-bounds`                 | figura que se sale del cuadro                     |
| `figures-overlap`               | dos figuras casi encimadas (aviso)                |
| `timeline-gap` / `timeline-end` | huecos o escenas que no llegan al final del audio |
| `duration-mismatch`             | duración del plan distinta del último subtítulo   |
| `black-frame`                   | still casi negro                                  |

Tests de la compuerta: `cd video && npm test`.

Cada paso lee lo que dejó el anterior, así que se puede repetir solo el que falló.

## La pista musical

Todos los videos llevan la misma pista propia, `public/music/celestial.wav`, sintetizada por
`video/lib/music.mjs` (sin servicios de audio, sin claves, sin descargas). `node video/cli.mjs music`
la regenera; es determinista, así que dos corridas dan los mismos bytes. Si falta, `plan` la genera
sola, y el pack bíblico la elige por defecto: los videos nuevos ya la traen sin pasar ninguna bandera.

Qué es, en términos musicales:

- **63 BPM, 4/4, 8 compases**, 30,48 s exactos (1.344.000 muestras a 44,1 kHz: el pulso son 42.000
  muestras justas, así que el loop cierra sin quedar a mitad de muestra).
- **Re mayor, vi–IV–I–V(sus4) | vi–IV–I–I**: Bm(add9) → G(add9) → D(add9) → Asus4 → Bm(add9) →
  G(add9) → D(add9) → D(add9). El relativo menor abre con nostalgia, el IV sube, el I es casa y el V
  queda suspendido (sin la tercera que pediría resolver), así que la vuelta al vi suena abierta y no
  triste.
- **Instrumentación**: pad cálido de senos con octava y quinta armónica (nada por debajo de G2 =
  98 Hz, para no ensuciar la voz), dos campanas suaves por compás fuera del pulso, octava alta con
  trémolo lento como brillo, aire filtrado y una reverb larga; sin batería.
- **Mezcla**: se normaliza a -3 dBFS de pico y se suma con `music: { src: "music/celestial", vol:
  0.06 }`, o sea -27 dBFS de pico y ~-40 dBFS de RMS bajo la narración. Sin agudos ásperos: lo que
  queda arriba de 4 kHz está 26 dB abajo del resto y el centroide espectral ronda los 300 Hz.
- **Loop sin clic**: las capas continuas son periódicas y tanto la cola de las notas como la de la
  reverb se envuelven al inicio (`foldTail`), así que la última muestra continúa en la primera y el
  video puede durar lo que sea.

Los packs `cartoon` y `explainer` conservan su lecho anterior (`m_night`, en `public/sfx/`).
`PlanVideo` resuelve un `src` con carpeta como `public/<src>.wav` y uno sin carpeta como
`public/sfx/<src>.wav`, así que los planes viejos siguen renderizando igual.

Test de la pista: `cd video && node --test lib/music.test.mjs`.

## Qué deja en disco

```text
video/out/<slug>/
  script.txt      guion hablado (generado por IA o importado con --from-file, tal cual)
  captions.json   palabras con tiempos exactos (alineación de ElevenLabs)
  plan.json       escenas validadas que consume la composición
  stills/         fotogramas de control + sheet.jpg (hoja de contacto)
  video.mp4       render final
public/videos/<slug>/voz.mp3
```

`video/out/` y `public/videos/` no se versionan: son artefactos por video.

## Cómo está armado

- `video/styles/religion/` — kit visual portado de la referencia: cielos (`Sky`), siluetas
  (`Elder`, `ArkSide`, `Animal`), elementos gráficos (`NameTitle`, `CountPill`, `Cite`, `BigNum`,
  `GoldQuote`), cámara (`Cam`), grano y viñeta, y subtítulos karaoke con palabras clave en caja azul.
- `video/plan.ts` — contrato del plan. La IA **nunca escribe JSX**: elige piezas y tiempos, y
  `video/lib/plan-build.mjs` lo valida (escenas dentro del audio, tipos conocidos, SFX existentes).
- `video/PlanVideo.tsx` — intérprete del plan; compone escenas, audio, SFX y subtítulos.
- `video/lib/render.mjs` — `@remotion/bundler` + `@remotion/renderer`, la misma ruta de código que
  usa el worker de Railway, para que stills, MP4 y editor coincidan.

Los SFX son archivos ya sintetizados en `public/sfx/`; nunca se descargan. La pista de fondo, en
`public/music/`, también se sintetiza en el repo (`video/lib/music.mjs`), no se descarga y no depende
de ninguna API.
