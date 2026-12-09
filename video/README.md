# Video por código

Creación de reels verticales 1080×1920 enteramente en código: la ilustración es SVG/React, los
tiempos salen del audio real y el render lo hace Remotion. No hay imagen ni video generado por IA.

Flujo: **guion → voz → tiempos por palabra → plan de escenas → stills → MP4**.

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
# flujo completo
node video/cli.mjs run --topic "Jonás y los tres días dentro del pez"

# paso por paso, para corregir sin rehacer todo
node video/cli.mjs script --topic "..." [--hints "datos verificados"]
node video/cli.mjs voice  --slug jonas-y-los-tres-dias-dentro-del-pez
node video/cli.mjs plan   --slug jonas-y-los-tres-dias-dentro-del-pez [--force]
node video/cli.mjs stills --slug jonas-y-los-tres-dias-dentro-del-pez [--times 1,3,6]
node video/cli.mjs check  --slug jonas-y-los-tres-dias-dentro-del-pez
node video/cli.mjs render --slug jonas-y-los-tres-dias-dentro-del-pez
```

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

## Qué deja en disco

```text
video/out/<slug>/
  script.txt      guion hablado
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

Los SFX son archivos ya sintetizados en `public/sfx/`; nunca se descargan.
