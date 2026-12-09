# CLI de video por código, sin Lovable

Feature branch: `feat/cli-video-sin-lovable` · Entrega en work-unit commits · No se hace push.

## Specs

- **S1** — El sistema debe poder crear videos **por código**, con el mismo criterio que la carpeta de
  referencia. Pedido textual: «lo que quiero es poder crear los videos de esa manera». Se excluye
  imagen o video generado por IA: la ilustración es SVG/React determinista.
- **S2** — El flujo de la referencia se reproduce en este orden, sin saltos: guion → voz → tiempos por
  palabra → escenas en código → revisión por stills → render. La voz y los subtítulos salen del audio
  real, no de estimaciones.
- **S3** — La IA se resuelve con la API ya configurada en el entorno. Pedido textual: «quiero que se
  realize desde gentle shell con la api que tengamos configurado». Orden de resolución:
  variable de entorno explícita → `~/.local/share/opencode/auth.json` (`opencode-go`, `orcarouter`).
  Ninguna llamada puede pasar por un gateway de Lovable.
- **S4** — Se desliga todo lo que dependa de Lovable. Pedido textual: «deslinda del proyecto todo lo
  que tenga que ver con lovable»: paquetes `@lovable.dev/*`, gateway `ai.gateway.lovable.dev`,
  `LOVABLE_API_KEY`, `LOVABLE_DB_MIGRATION_URL`, telemetría y menciones en documentación.
- **S5** — Uso personal sin autenticación. Respuesta textual: «Sin login (uso personal)».
- **S6** — Orden de entrega. Respuesta textual: «CLI primero, después el editor».
- **S7** — El video final es 1080×1920 (9:16) a 30 fps, con audio de voz, subtítulos quemados y SFX
  sintetizados; la duración la determina el audio.
- **S8** — El pack `explainer` reproduce el diseño de `work/reference-videos/menu4d.mp4`. Pedido textual:
  «quiero el diseño como el del video menu 4d».
- **S9** — Nada interrumpe el flujo narrativo con placas de capítulo. Pedido textual: «lo que no me gusta
  del diseño es la intgerrupcion que segun va mostrando lo de los capitulos eso eliminalo interrumpe con
  el flñujo». Se eliminan las tarjetas de capítulo.
- **S10** — Los personajes y las escenas se crean según el guion; no se admiten figuras genéricas.
  Pedido textual: «las siluetas negras se ven muy genericas se deben de ir creando los personajes y las
  escenas adecuadas al guion».
- **S11** — Todo el material tiene enfoque bíblico y transmite armonía y esperanza; ningún elemento ajeno
  al guion. Pedido textual: «todo es con un enfoque biblico debe trasnmitir armonia esperanza nose por que
  salia una cancha de futbol en el video».
- **S12** — Cada video lleva una pista musical propia, celestial y nostálgica con esperanza, y esa misma
  pista acompaña a los videos. Pedido textual: «me gustaria que en el siguiente video me generes una pista
  entre algo celestial para que pueda acompañar al video y esta sea la pista que acompañe a los videos
  debe ser entre nostalgica pero con algo de esperanza y celestial».
- **S13** — El foco es contenido bíblico y el guion lo aporta el usuario; el video se genera a partir de ese
  guion. Pedido textual: «ahorita nos vamos a centrar en contenido biblico para este tipo donde les pasare
  el guion y en base a eso se genere el video». Deja en pausa el pack `explainer` (T20-T22), no lo cancela.
- **S14** — La pista tiene timbre de piano y notas cortas, no acordes sostenidos. Pedido textual: «no me
  gusta la pista tiene notas muy largas quiero algo mas como entre pianos». Reemplaza el carácter de S12
  sin cambiar su intención: sigue siendo celestial, nostálgica y con esperanza.
- **S15** — Los subtítulos van al centro del cuadro, un poco por debajo del centro. Pedido textual: «y
  los subtitulos deben ir al centro un poquito mas pordebajo del centro». La compuerta de revisión tiene
  que mover su banda de subtítulos junto con ellos, o deja de detectar colisiones en la zona nueva.

## Tasks

| ID  | Tarea                                                                        | Specs      | Ruta   | Commit |
| --- | ---------------------------------------------------------------------------- | ---------- | ------ | ------ |
| T1  | Kit visual determinista portado desde la plantilla de referencia             | S1, S2     | inline | 4e5440a      |
| T2  | Resolución de proveedor/credenciales del entorno + cliente OpenAI-compatible | S3         | inline | 4e5440a      |
| T3  | Guion con IA y validación de esquema                                         | S3, S7     | inline | 4e5440a      |
| T4  | Voz con ElevenLabs y tiempos por palabra desde la alineación                 | S2, S7     | inline | 4e5440a      |
| T5  | Composición Remotion que renderiza el plan de escenas + subtítulos           | S1, S2, S7 | inline | 4e5440a      |
| T6  | Revisión por stills y hoja de contacto                                       | S2         | inline | 4e5440a      |
| T7  | Render MP4 con audio y SFX                                                   | S2, S7     | inline | 4e5440a      |
| T8  | CLI que orquesta el flujo completo y documentación de uso                    | S2, S6     | inline | 4e5440a      |
| T9  | Retiro de Lovable: IA, build, telemetría y docs                              | S3, S4     | inline | 5c8bf99      |
| T10 | Retiro de Lovable: autenticación y rutas protegidas sin login                | S4, S5     | inline | fase 2      |
| T11 | Ampliar el contrato del plan: personajes, decorados y tarjetas de capítulo    | S1, S2     | inline | 612b949 |
| T12* | Packs de estilo (`packs.mjs`) y pack 2D `cartoon`                          | S1, S2     | inline | 999252f |
| T14 | Compuerta de revisión antes de gastar CPU en el render (`check`)              | S2         | inline | a928b81 |
| T15 | Pack `explainer` con el diseño de `menu4d` (UI oscura)                            | S1, S2, S8  | inline | 5e8d760 |
| T20 | Contenido real dentro de los mockups, no barras de relleno                        | S8, S10     | inline | c4c7439      |
| T21 | Sujeto con significado según el guion (hoy es una esfera genérica)                | S8, S10     | inline | 095904c      |
| T22 | El texto del plan no puede pisar los mockups                                      | S8          | inline | f8289ce      |
| T23 | Pista celestial propia, por defecto en los videos bíblicos                        | S12         | inline | 40bbb55 |
| T24 | Aceptar un guion provisto por el usuario en vez de inventarlo                     | S13         | inline | 27613f4 |
| T25 | Pista con timbre de piano y notas cortas                                          | S14         | inline | 2732bf0 |
| T26 | Subtítulos al centro, un poco debajo del centro, con la banda de la compuerta      | S15         | inline | 75d8a47 |
| T27 | El título de apertura no se recorta con el zoom de cámara                          | S1, S2      | inline | 3a5833e      |
| T17 | Quitar las tarjetas de capítulo: nada interrumpe el flujo                         | S9          | inline | ea35732 |
| T18 | Personajes y escenas propios del guion, sin siluetas genéricas                    | S1, S10     | inline | 2a5d588      |
| T19 | Tema bíblico: armonía y esperanza, sin elementos ajenos al guion                   | S2, S11     | inline | caf9467 |
| T16 | `plan` se niega a reutilizar un plan de otro audio                            | S2, S7     | inline | 0998447 |

\* El número de T12 no quedó registrado en este documento cuando se hizo el trabajo; se asigna el
primero libre. T13 tampoco tiene registro, así que la numeración continúa desde T14.

## Log

- **L1** (pedido original) — «estabamos trabajando con el desarrollo de un programa para edicion y
  creacion de videos con codigo utilizando hyperframes y te di una url clonando un proyecto»
- **L2** (pedido original) — «'/home/go-developer/Vídeos/religion-20261204T211758Z-1-001/religion' te
  habia pasado esta carpeta en la cual observarias como estan creando videos con claude code y es lo
  que quiero implementar en el sistema poder crear videos deslinda del proyecto todo lo que tenga que
  ver con lovable lo que quiero es poder crear los videos de esa manera»
- **L3** (decisiones) — Forma: «CLI primero, después el editor». IA: «quiero que se realize desde
  gentle shell con la api que tengamos configurado». Auth: «Sin login (uso personal)».
- **L4** (evidencia del entorno) — `ffmpeg`/`ffprobe` presentes; no hay whisper.cpp, así que los
  tiempos por palabra salen de la alineación por carácter de ElevenLabs (`with-timestamps`), que ya
  usa `src/lib/voice.functions.ts`. Proveedores en `auth.json`: `opencode-go`, `orcarouter`.
- **L5** (evidencia de la referencia) — `SKILL.md` §5 fija el orden de trabajo y `plantilla/src/`
  contiene el kit (`silueta.tsx` para cielos y personajes, `religion.tsx`, `kit.tsx`, `captions.tsx`)
  más SFX ya sintetizados en `plantilla/public/sfx/`.
- **L6** (defecto encontrado al verificar) — `docker build -f render-worker/Dockerfile` falla en
  `RUN npx remotion browser ensure`: el paquete `remotion` no expone binario, el CLI vive en
  `@remotion/cli`. Railway habría fallado igual. Se agrega `@remotion/cli@4.0.534` a
  `render-worker/package.json`.
- **L7** (bloqueo) — `ELEVENLABS_API_KEY` no está exportada en el entorno y no se lee el `.env` sin
  autorización explícita, así que el paso `voice` queda pendiente de esa credencial.

## Progress

| Task | Estado    | Evidencia                                                                                                                                                                 |
| ---- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1   | hecho     | kit copiado a `video/styles/religion/` (kit, silueta, religion, captions) + `Full.example.tsx` como patrón; 22 SFX en `public/sfx/`                                       |
| T2   | hecho     | `video/lib/env.mjs` resuelve `opencode-go` desde `auth.json`; verificado: `deepseek-v4.1-flash`                                                                           |
| T3   | hecho     | guion real de 171 palabras generado con la API configurada (`video/out/jonas-y-los-tres-dias-dentro-del-pez/script.txt`)                                                  |
| T4   | hecho     | voz real de 76.0 s con 171 palabras y alineación por carácter; la voz de librería de la referencia exige plan pago (402), así que el valor por defecto pasó a una premade |
| T5   | hecho     | `video/plan.ts`, `video/PlanVideo.tsx`, `video/Root.tsx`; still verificado: nombre en serif dorado, píldora de cita y subtítulo con caja azul sobre cielo de tormenta     |
| T6   | hecho     | `renderStills` + hoja de contacto con `ffmpeg tile` en `video/out/<slug>/sheet.jpg`                                                                                       |
| T7   | hecho     | MP4 verificado: `ffprobe` → `h264 1080x1920 30/1 3.000s` + `aac` (prueba de humo en `video/smoke-render.mjs`)                                                             |
| T8   | hecho     | `video/cli.mjs` con `run`/`script`/`voice`/`plan`/`stills`/`render` + `video/README.md`; guion real de 171 palabras generado con la API del entorno                       |
| T9   | hecho     | IA, telemetría y build fuera de Lovable; `npm install` completa, `npm run build` OK, `npm test` 11/11                                                                     |
| T10  | pendiente | auth de Lovable intacta: requiere decidir la identidad del usuario único (ver L9)                                                                                         |

### Cortes de entrega

- `8e1689d`: corrección del worker de render (defecto de despliegue verificado con Docker).
- `4e5440a`: CLI + kit + composición + documentación.
- `98b78f7`, `5c8bf99`, `ac8f3ce`, `d2a8c27`: correcciones de la revisión visual (huecos, cámara,
  subtítulos), retiro de Lovable en IA/telemetría/build y cierre de T9.
- `612b949`, `290b99e`, `a928b81`, `999252f`: contrato ampliado (T11), orden acordado, compuerta de
  revisión (T14) y packs de estilo con el pack 2D `cartoon` (T12\*).
- `dfa46f6`: guard del plan contra audio regenerado (T16) y reconciliación de este documento.

La rama suma **~7.280 líneas nuevas en `video/` sobre 11 commits** (7.915 en total contando `src/`,
`public/`, `render-worker/` y documentación), muy por encima de las 400 por corte. El corte por líneas
no es la unidad de revisión acá: `video/styles/` (6 archivos) es una **portación** de la plantilla de
referencia, no código nuevo. El código original de la rama es `PlanVideo.tsx`, `plan.ts`, `packs.mjs`,
`cli.mjs` y los módulos de `video/lib/`. Del lado de la app el balance es negativo: `src/` queda en
−37 neto porque se retiró Lovable, y `public/` solo agrega los 22 SFX del kit.

- **L8** (video entregado) — `video/out/jonas-y-los-tres-dias-dentro-del-pez/video.mp4`: 75.968 s,
  1080×1920, 30 fps, h264 + aac estéreo, 16.2 MB. Los 12 stills regenerados son byte-idénticos a los
  que produjeron ese MP4, así que el código versionado reproduce el entregable.
- **L9** (decisión pendiente para T10) — quitar el login deja abierto qué identidad usan las filas y
  las políticas RLS de Supabase: un usuario fijo local, o acceso con service role desde el servidor.
  Es una decisión de seguridad, no de estilo; no se toma por el agente.
- **L10** (defectos encontrados por la revisión visual) — huecos entre escenas (frames negros),
  cámara normalizada interpretada como píxeles (contenido encogido) y colisión de subtítulo con
  título. Los tres se corrigieron en `fix(video)`.
- **L11** (análisis de referencias, video 1 «Cómo hacer Shorts Animados virales») — Claude Code produce
  videos 2D y 3D completamente animados sin otras herramientas de IA. El flujo es una **skill** (zip con
  instrucciones, programas, duración y estilo de voz) más un prompt; la **API key de ElevenLabs** se pega
  en el agente para que genere las voces. Regla explícita: **una conversación por estilo**, porque mezclar
  estilos degrada el resultado. Y advertencia central: la creatividad y la estrategia son humanas, el
  agente no las reemplaza. Se puede pedir «recreá este estilo con mi personaje» a partir de un enlace.
  También menciona preguntas de perfil antes de entregar: ¿está bien editado?, ¿centrado?, ¿subtítulos?
- **L12** (video 2 «Cómo usar Gentle Shell y gastar menos tokens») — tutorial con **persona real en
  cámara** más gráficos animados hechos en código: placas de título, tipografía cinética, recuadros de
  llamada, anillos de progreso, fragmentos de terminal y tarjetas de promo. Es el estilo «crudo editado
  con código».
- **L13** (video 3 «Probé Gentle Shell en Windows») — explicativo **completamente animado**: personaje
  anfitrión estilo anime a un costado, láminas y capturas de pantalla compuestas, y tarjetas de capítulo
  («Capítulo 01», «La instalación»). Es el estilo «explicativo animado».
- **L14** (diagnóstico del entregable anterior) — el video de Jonás usaba un único personaje fijo porque
  el contrato del plan exponía un solo tipo de figura y ningún decorado, aunque el kit trae más de 30
  piezas. Se amplió el contrato en T11.
- **L15** (video entregado v2) — `video/out/jonas-y-los-tres-dias-dentro-del-pez/video.mp4`: 75.968 s,
  1080×1920, 30 fps, 14.3 MB, con 7 tipos de personaje, 10 decorados y 3 tarjetas de capítulo.
- **L16** (orden acordado) — «ok trabaja en ese orden»: primero terminar el animado narrativo (pack
  2D cartoon + compuerta de revisión), después el explicativo animado, y al final el de video real
  con persona. La compuerta va primero porque sirve para los tres.
- **L17** (packs de estilo) — `video/packs.mjs` declara cielos, personajes, poses, decorados y topes de
  coordenadas por pack, y el prompt se arma desde ahí: la IA solo puede elegir lo que el pack ofrece.
  Es la traducción de la "skill" de la referencia a este programa. Packs: `religion` y `cartoon`.
- **L18** (defectos que descubrió la revisión visual del pack cartoon) — fondo que no cubría el paneo,
  contador con estilo del otro pack, tarjetas de capítulo por debajo de los subtítulos y un `quote` sin
  `lines` que rompía el render. Los cuatro corregidos; el último además con normalización por tipo y
  tests propios en `video/lib/plan-build.test.mjs`.
- **L19** (estado tras el reinicio del 2026-12-08, reconstruido desde el repositorio) — había dos hilos
  abiertos y ninguno cerrado:
  1. **Referencias nuevas** (13:39–13:49): `work/reference-videos/menu4d.mp4` y
     `work/reference-videos/datoscuriosos.mp4` con sus hojas de contacto en `work/reference-videos/frames/`.
     Es el hilo «explicativo animado» de L16, pero **no quedó ninguna decisión registrada**: no se sabe
     qué estilo se iba a extraer ni si se iba a crear un pack nuevo.
  2. **Short en curso «No tengas miedo por tus hijos»** (14:09–14:10): `video/out/no-tengas-miedo-por-tus-hijos/`
     tiene `script.txt` (6 líneas, cierre en Isaías 49:25), `plan.json` (pack `religion`, 19.614 s)
     y `captions.json` con alineación real. **Falta el audio**: el plan apunta a
     `videos/no-tengas-miedo-por-tus-hijos/voz.mp3` y ese archivo no existe en `public/`, así que no hay
     stills ni MP4, y el paso `voice` no se puede repetir porque `ELEVENLABS_API_KEY` ya no está en el
     entorno (mismo bloqueo que L7).
  Además `work/` quedó sin versionar (2 MP4 de referencia + 6 jpg de hojas de contacto).
- **L20** (reconciliación del 2026-12-08 tras el reinicio) — la tabla de tareas había quedado
  desfasada: los commits `612b949` (contrato ampliado = T11, ver L14), `999252f` (packs de estilo y
  pack `cartoon`) y `a928b81` (compuerta de revisión = T14, ver `290b99e`) ya estaban hechos sin fila
  propia. Se agregaron T11, T12\* y T14 como hechos y T15 como pendiente.
  Análisis de las dos referencias nuevas a partir de sus hojas de contacto (evidencia para T15):
  1. `menu4d.mp4` — explicativo **de producto en UI oscura**: fondo azul con bokeh, mockups de celular
     con interfaz real, etiqueta de sección arriba a la izquierda (`01 ESCANEA`, `02 CARTA`,
     `03 QUÉ PIDO?`), animaciones de UI (contadores, anillos, resaltados naranjas) y subtítulo centrado
     abajo con una **palabra clave resaltada** (naranja sobre blanco). Sin personaje; todo es plano y
     determinista, así que encaja con el kit SVG/React.
  2. `datoscuriosos.mp4` — explicativo **3D low-poly en perspectiva**: escenarios de casa y paneles
     solares, flechas animadas de flujo de energía, rótulos en mayúsculas sobre la escena y píldoras de
     dato (`12p` verde, `26p` rojo) con cámara haciendo zoom y paneo. Es un salto de arquitectura
     respecto del kit actual (necesita escenarios 3D, no SVG plano).
  El hilo 2 (short «No tengas miedo por tus hijos») sigue bloqueado: no hay `ELEVENLABS_API_KEY`
  exportada ni archivo de audio, así que el paso `voice` no se puede repetir.
- **L21** (defecto del flujo detectado al revisar el desbloqueo del short) — `stepVoice` reescribe
  `captions.json` y el audio, pero `stepPlan` sin `--force` **reutiliza el `plan.json` existente**, que
  embebe las captions y los frames del audio anterior. Después de regenerar la voz el plan queda
  desincronizado en silencio: la única red es la regla `duration-mismatch` de `check`, y solo caza
  diferencias de duración, no un corrimiento de palabras. Procedimiento obligatorio tras `voice`:
  `voice` → `plan --force` → `check` → `stills` → `render`.
  Verificado además que `resolveProvider()` sí resuelve (`opencode-go` / `deepseek-v4.1-flash`) y que
  `resolveVoice()` no: el `.env` del proyecto no tiene `ELEVENLABS_API_KEY`.
- **L22** (T16 hecho) — `planIsStale()` en `video/lib/plan-build.mjs` compara las captions que embebe
  el plan contra el `captions.json` actual, y `stepPlan` se niega a reutilizar el plan cuando no
  coinciden, con el mensaje que indica `plan --force`. Documentado en `video/README.md`. Tests: 4 nuevos
  en rojo antes del cambio y 22/22 en verde después (11/11 la suite de la app).
  **Encontró un desync real en el short pendiente**: `plan.json` (14:09) se armó con una alineación de
  19,614 s y el `captions.json` actual describe 31,538 s para las mismas 83 palabras — el mismo guion
  leído a otra velocidad. Renderizar eso daba un video corrido respecto del audio, y la compuerta
  `check` no lo veía porque la duración del plan y la del último subtítulo del propio plan coinciden.
  Estado del short: guion, plan viejo y captions de otro audio; sin audio, sin render. Los stills y la
  hoja de contacto generados a las 16:53 son de ese plan viejo, así que sirven como referencia visual
  pero no como verificación del entregable final.
- **L23** (el desbloqueo de la voz falló, y apareció un problema más grave) — el valor que quedó en
  `voz.txt` es el **ID de la clave**, no la clave: 64 caracteres que empiezan con `47f`. ElevenLabs
  responde `api_key_id_used_as_api_key` ("API keys start with 'sk_'"). El intento no escribió nada:
  `captions.json` y `plan.json` quedaron intactos, así que el siguiente intento sigue protegido por el
  guard de T16.
  Hallazgo de seguridad: **`.env` está versionado** (`git ls-files` lo lista en la raíz). Cargar ahí una
  credencial la commitea. El commit `c3ad947` agrega las reglas de ignore (entorno, extensiones de
  credenciales y `voz.txt`, que quedaba desprotegido en la raíz), pero **agregar la regla no destrackea
  el archivo**: hace falta `git rm --cached`, que cambia la forma del repo para las otras máquinas y
  para la sincronización con Lovable, así que no lo decide el agente. Si ese archivo ya tuvo alguna
  credencial real, esas credenciales hay que rotarlas, no solo sacar el archivo.
- **L24** (short entregado, T15 sigue pendiente) — `video/out/no-tengas-miedo-por-tus-hijos/video.mp4`:
  34,944 s, 1080×1920, 30 fps, h264 + aac, 7,2 MB, con voz real (mean −20,1 dB, max −3,9 dB) y 83
  palabras alineadas. La cadena completa corrió en 3 m 35 s: `voice` (34,9 s) → `plan --force`
  (**10 escenas**, antes 6) → `check` sin problemas → `stills` → `render`.
  El guard de T16 queda validado en el caso real: `plan.duration` 34,923 s y las captions embebidas son
  **idénticas** al `captions.json`, contra el estado anterior de 19,614 s de plan contra 31,538 s de
  captions.
  **Cuidado con la hoja de contacto**: los 4 fallos de red al bajar la tipografía Cinzel ocurrieron solo
  en la fase `stills`; el `render` no tuvo ninguno. La hoja de ese run no sirve como prueba tipográfica y
  hay que verificar extrayendo frames del MP4. La revisión del MP4 se hizo así, con `ffmpeg` + `tile`.
  **Caveat visual abierto**: las figuras encapuchadas oscuras salen casi sin rasgos (silueta negra con una
  ranura de ojo) y leen como placeholders en las escenas de multitud. El resto del estilo se sostiene.
- **L25** (cambio de requisito, verbatim) — «ok quiero el diseño como el del video menu 4d ahora lo que no
  me gusta del diseño es la intgerrupcion que segun va mostrando lo de los capitulos eso eliminalo
  interrumpe con el flñujo al igual que las siluetas negras se ven muy genericas se deben de ir creando
  los personajes y las escenas adecuadas al guion todo es con un enfoque biblico debe trasnmitir armonia
  esperanza nose por que salia una cancha de futbol en el video».
  Decisión tomada: el estilo de T15 es `menu4d`, y se abre T17 (sin tarjetas de capítulo), T18 (personajes
  propios del guion) y T19 (tema bíblico, sin elementos ajenos). Afecta a S2, S8, S9, S10 y S11; reabre
  T15 y obliga a revisar el pack `religion` que produjo el short ya entregado.
- **L26** (T17 y T19 hechos) — `ea35732` quita las tarjetas de capítulo de punta a punta; en
  `PlanVideo` se renderizaban **después** de `Captions`, y por eso tapaban los subtítulos.
  `caf9467` saca el relleno del pack. Diagnóstico de la cancha: no la inventó el modelo, la ofrecía el
  pack — un decorado llamado `field`, presentado en el prompt solo como «field (campo)», cuyo dibujo es
  una cancha con línea media y círculo central. El modelo la eligió para «Dios puede cuidarlos
  dondequiera que estén». Las siluetas negras eran el mismo caso: `shadow` y `crowd` como personajes y el
  decorado `shadows`, que plantaba cuatro figuras oscuras en los bordes del cuadro. Los dos salieron del
  pack, del tipo `SetPiece`, del despacho de `PlanVideo` y del kit.
  El tema ahora es un campo del pack (`themeHint`) que el prompt inyecta como primera regla. Solo lo
  define `religion`, así que el prompt de `cartoon` queda idéntico: verificado con una comparación
  diferencial contra la base, no por inspección. Tests: 4 nuevos, 3 en rojo antes del cambio, 28/28 verde.
  Queda pendiente de T18 el código muerto de `shadow` en `religion.tsx` (`Kind`, `LOOK` y tres ramas):
  hoy es inalcanzable, pero es la misma estética que el pedido rechaza.
- **L27** (defecto que encontró la compuerta: corte a negro entre escenas) — el render del short v2 se
  bloqueó solo con `black-frame: luma 6.2` en el fotograma 480 (16,00 s, justo un borde de escena). El
  fotograma era negro puro salvo el subtítulo: la escena estaba declarada pero no se dibujaba.
  Causa: `Wrap` en `PlanVideo.tsx` aplicaba `fade` como opacidad 0→1 en 8 frames y `zoom` como 0→1 en 5,
  y como las secuencias de escena no se solapan, el primer fotograma de cada transición queda en
  opacidad 0 sobre fondo negro. Es un defecto de todos los videos, no del plan.
  Arreglo: la matemática de transición salió a `video/lib/transition.mjs` (módulo puro, testeable con
  `node:test`) con un piso de opacidad de 0,5 en vez de 0. Se descartó el cross-fade real (extender la
  secuencia saliente) porque Remotion extrapola y la cámara seguiría moviéndose después del final de la
  escena, además de acoplar cada escena a tener una predecesora.
  Verificación: el still del fotograma 480 pasó de YAVG 6,22 a 52,18; la compuerta vuelve a dar «sin
  problemas»; tests de 28 a 36, todos verdes.
  Queda anotado que un plan con una escena de luma propia menor a ~16 seguiría rozando el piso de la
  compuerta a media opacidad: no hay ninguna en este plan y no se tocó la regla.
- **L28** (T15 base hecha, fidelidad pendiente) — `5e8d760` crea el pack `explainer`: cinco cielos,
  `phone/card/pill/ring` como figuras (el estilo no tiene personajes dibujados: el sujeto es interfaz),
  y `rows/dashboard/tiles/ticket/stars/toast/badge/cue/qr/bar` como decorados. Los prompts de `religion`
  y `cartoon` quedan **byte-idénticos**, verificado con comparación diferencial contra la base, y tests
  de 36 a 49 en verde. La compuerta pasa sobre el smoke (`video/out/explainer-smoke/sheet.jpg`).
  Revisión visual honesta del smoke: el **lenguaje** está (fondo oscuro con bokeh, mockup con filas,
  acento naranja, etiqueta de sección, subtítulo con palabra clave), pero **no la fidelidad**. Tres deudas
  concretas, y la primera es la misma patología de la cancha:
  1. Todo el texto de los mockups son **barras grises de relleno**. La referencia muestra contenido real
     («Lo de Moni», «Milanesa napolitana $11.000»); acá hay esqueleto. (T20)
  2. El «producto» es una **esfera naranja** que no significa nada en un video sobre hijos. Es relleno,
     otra vez. (T21)
  3. Los textos del plan pisan los mockups: «CONFIANDO», «DONDEQUIERA», «SUS VIDAS», «CADA ORACIÓN»
     caen encima de las filas. (T22)
  Además el guion bíblico sobre un mockup de producto produce un sinsentido semántico: el pack necesita
  que el sujeto se elija según el tema, no un catálogo fijo.
- **L29** (T23 y T24 hechos: la pista propia y el guion del usuario) — `40bbb55` crea la pista
  celestial: `video/lib/music.mjs`, síntesis aditiva determinista (dos corridas, mismo sha256),
  30,48 s a 44,1 kHz mono, 63 BPM, `Bm(add9) → G(add9) → D(add9) → Asus4` ×2 con la cola de reverb
  envuelta al inicio para que el loop cierre sin escalón. Pico −3,1 dBFS, RMS −15,8 dBFS, energía sobre
  4 kHz a −41,8 dB y bajo 80 Hz a −28,3 dB: vive detrás de la voz. El default pasó de literal en
  `stepPlan` a declaración del pack, así `religion` la usa y `cartoon`/`explainer` conservan `m_night`.
  Nuevo subcomando `music` para regenerarla.
  `27613f4` cierra T24: `script --from-file` y `run --from-file` importan el guion del usuario sin
  reescribirlo (solo espaciado), validan antes de crear nada, y el flujo `--topic` queda igual.
  Verificado: el mínimo de 25 palabras rechaza sin dejar carpeta ni `script.txt` a medias.
  **Límite honesto**: la pista no se puede evaluar por medición. Está verificado el espectro, el
  determinismo, los niveles y que el archivo se resuelve y suena en el mix, pero el carácter estético
  —si suena celestial o no— lo decide el oído del usuario. Es síntesis aditiva: leído de cerca suena a
  pad cálido con campanas sintéticas, no a cuerdas y piano reales.
- **L30** (correcciones del usuario sobre la pista y los subtítulos) — verbatim: «no me gusta la pista
  tiene notas muy largas quiero algo mas como entre pianos y los subtitulos deben ir al centro un poquito
  mas pordebajo del centro». Abre T25 (timbre de piano, notas cortas, conservando la intención de S12) y
  T26 (subtítulos al centro, un poco debajo). T26 arrastra un efecto que no es cosmético: la banda de
  subtítulos de `qc.mjs` hoy es `{ top: 150, bottom: 520 }`, así que si los subtítulos bajan sin mover la
  banda, la compuerta **deja de detectar colisiones** justo en la zona donde ahora viven. También hay que
  revisar los topes de coordenadas de los decorados (`y 850–1500` en el prompt), que quedan encima de la
  banda nueva.
- **L31** (T25 y T26 hechos, y un defecto que apareció al verificar) — `2732bf0` cambia el carácter de
  la pista: fuera el pad de acordes sostenidos, el material armónico pasa a arpegios y acordes arpeados
  con envolvente de piano (ataque de 8 ms, decaimiento exponencial por frecuencia, parciales inarmónicos)
  y tope de duración por nota, así que ninguna nota se sostiene más de un compás. Cada nota lleva su
  velocidad. Medido sobre el wav versionado: 30,48 s, pico −3,1 dBFS, RMS −19,4 dBFS (baja porque ahora
  hay aire entre notas), sin recorte, sin agudos ásperos; el sha256 del archivo coincide con el del
  generador, así que lo que se escucha es lo que produce el código. `music.test.mjs` de 13 a 18 tests.
  **Límite honesto otra vez**: el timbre se verifica por medición (ataque, decaimiento monótono, tope de
  duración, ningún pad), pero si suena a piano lo decide el oído del usuario.
- **L31.1** (T26) — `75d8a47` mueve los subtítulos al centro: bloque en `y=1040` (el centro es 960),
  tres líneas de 48 px que terminan en 1229. La geometría vive en `video/lib/caption-layout.mjs` y la
  compuerta importa la misma banda desde ahí: era el riesgo anotado en L30 y quedó cerrado en el código,
  no en la cabeza de quien lo escribió. El prompt del plan también lee la banda para no plantar decorados
  encima. Tests: 102 en verde.
- **L31.2** (defecto que encontró la verificación visual del MP4, no los tests) — al centrar los
  subtítulos, los ítems de texto del plan que repiten la narración («Sigue orando», «Manos del Señor»,
  «Salvaré a tus hijos») quedaron apilados debajo del subtítulo y se leían como un subtítulo duplicado.
  Arriba no se notaba: el texto hablado estaba en el borde superior y el ítem en la zona baja, a media
  pantalla. Regla nueva en `video/lib/caption-dedupe.mjs`: un ítem `text` cuyo contenido ya dice el
  subtítulo de su escena no se dibuja; mira 1,2 s hacia atrás porque el bloque de tres palabras sigue en
  pantalla cuando arranca la escena siguiente (en este video «sigue orando» se dice en 8,57-9,63 s y el
  ítem aparece en 10 s). Es de contenido, no de píxeles: un ítem que dice otra cosa se conserva, y el
  pack `explainer` no se toca. En el short quita 3 de 8 ítems y conserva el título, «Dios los cuida»,
  «Él escucha», «Nunca dejes de orar» y la cita. Verificado sobre el MP4 de 10,5 s. 9 tests nuevos.
- **L31.3** (defecto abierto, T27) — la hoja de contacto y el fotograma de 1,2 s muestran el título de
  apertura recortado: se lee «O TENGAS» y la segunda línea no entra. `NameTitle` dibuja una sola línea
  SVG centrada en `x=540`, 88 px con `letterSpacing` 6, y **vive dentro de la transformación de cámara**:
  con zoom 1,05→1,24 los ~970 px del texto pasan a 1018-1203 px sobre un cuadro de 1080. No lo introdujo
  el cambio de subtítulos (`name` no es un ítem `text` y la cámara no se tocó), pero está en el video que
  se entrega. Arreglo pendiente: o el título se calcula contra el ancho disponible con el zoom máximo, o
  se dibuja fuera de la cámara, en espacio de pantalla.
- **L31.4** (entrega) — `video/out/no-tengas-miedo-por-tus-hijos/video.mp4` re-renderizado (34,944 s,
  1080×1920, 30 fps, h264 + aac) con la pista de piano y los subtítulos centrados; compuerta «sin
  problemas» sobre los 12 stills antes del render. La rama va 24 commits y ~12 k líneas sobre
  `origin/main`: la estrategia de entrega (tajadas o PR encadenado) se decide antes de abrir PR, no
  después. No hay push.
- **L32** (T27 hecho, `3a5833e`) — el título de apertura se recortaba porque `NameTitle` vive dentro
  del grupo de `Cam`: con «NO TENGAS MIEDO» a 88 px y zoom 1,06 el ancho real era ~1038 px sobre un
  cuadro de 1080. Nuevo módulo puro `video/lib/title-fit.mjs`: el ancho útil es el del cuadro dividido
  por el zoom máximo de la escena, menos 64 px de aire por lado, y el avance se estima en 0,78 em por
  mayúscula (medido sobre el render de Cinzel; el primer intento con 0,62 no disparaba y el still
  seguía mostrando «O TENGAS»). Cuando el título no entra, tamaño y espaciado se achican por el mismo
  factor y el componente fija `textLength` al ancho útil con `lengthAdjust`, así el resultado no depende
  de la métrica de la fuente. Un título que ya entra no se toca. 8 tests nuevos; verificado sobre el
  still de 2,2 s y sobre el MP4 re-renderizado (34,944 s, compuerta «sin problemas»).
- **L33** (T18 cerrado, `2a5d588`) — las siluetas de relleno salieron en T19 (`caf9467`) y la validación
  del plan ya rechaza el personaje `shadow`, pero `religion.tsx` seguía dibujándolo: la rama de la
  cabeza, `LOOK.shadow`, el cinturón y la banda condicionados a ese kind. Fuera `Kind: "shadow"`, su
  look, `shadowKind` y las tres ramas. Sin cambio de comportamiento: 110 tests en verde y un still de
  6,5 s confirma que la figura real (jesus, barba, banda, aureola) se dibuja igual.
- **L34** (registro y estrategia de entrega) — se completó la columna de commits que faltaba: T1-T8
  salieron en `4e5440a` (CLI por código con el kit), el desligue de IA de Lovable en `5c8bf99` y el
  cierre de T9 en `ac8f3ce`. **T10 sigue pendiente y no por olvido**: `src/` conserva 25 menciones a
  Lovable, `useAuth`, la ruta `login` y las rutas protegidas, y por S6 el editor va después del CLI.
  Decisión del humano: continuar con el editor después de T20-T22. Entrega acordada: **PR encadenado
  por tramos** (tabla `## Entrega`), porque la rama va 27 commits y ~12,3k líneas sobre `origin/main`.
  Se retoma T20-T22 (reanudados: S13 los había dejado en pausa).
- **L34.1** (alcance de T20-T22, anotado antes de escribir código) — el pack `explainer` dibuja hoy
  barras (`Bar` en `styles/explainer/kit.tsx`) donde debería haber palabras, y el sujeto es una esfera
  genérica. Los tres pedidos comparten una sola causa: el plan no lleva contenido para el mockup. Se
  resuelve en un solo contrato: el plan gana las palabras reales del mockup, `subjects.tsx` las dibuja
  y la compuerta comprueba que el texto del plan no las pise. Sin ese contrato, T20 y T21 se reducen a
  cambiar dibujos a mano por video, que es lo que el feature quiere evitar.



### Tramos del PR encadenado

Decidido en L34: la entrega va en PRs encadenados, cada uno apoyado en el anterior. El tip de cada
tramo es el commit donde se abre su PR; el tramo 4 sigue abierto (T20-T22 y lo de T10 entran ahí o
abren un tramo 5).

| Tramo | Contenido                                                | Specs          | Tip     |
| ----- | -------------------------------------------------------- | -------------- | ------- |
| 1     | Base del CLI: kit, proveedor, guion, voz, stills, render   | S1-S6, S7      | 612b949 |
| 2     | Packs, compuerta, desligue de Lovable, pack explainer      | S4, S8-S11     | 5e8d760 |
| 3     | Narrativa bíblica, pista propia y guion del usuario        | S10-S13        | 1aa0a41 |
| 4     | Pulido de audio y subtítulos, título y código muerto       | S12, S14, S15  | 2a5d588 |
| 4b    | Fidelidad del pack explainer: palabras, sujeto y reparto    | S8, S10        | 095904c |
- **L35** (T20, T21 y T22 hechos) — el pack `explainer` dejó de ser un esqueleto. Los tres pedidos
  tenían la misma causa: el plan no llevaba palabras para el mockup, así que el componente no tenía
  qué dibujar y ponía barras. `Figure` gana `title` y `rows`; el prompt del pack las pide como palabras
  reales del guion y el pack bíblico las descarta (son personas, no pantallas).
  - **T20** (`c4c7439`): el celular dibuja el titular en el encabezado y cada renglón con su palabra.
    El ancho vive en `styles/explainer/layout.mjs` (`ROW`, `cutAtWord`, `fitRow`) y lo usan el plan y el
    dibujo: un `plan.json` editado a mano no pasa por la normalización, así que el renderer recorta otra
    vez. El corte es en el límite de palabra: «Milanesa napolitana» se corta en «Milanesa», no por la
    mitad. Primera verificación fallida: la palabra se metía debajo del chip naranja de la fila, porque
    el renderer confiaba en el plan.
  - **T21** (`095904c`): `subjectInitials()` convierte la «esfera genérica» en las iniciales de la
    palabra que la miniatura etiqueta, salteando partículas («Lo de Moni» → LM). Se calcula sobre el
    texto ya recortado para que inicial y palabra no se contradigan.
  - **T22** (`f8289ce`): `explainerSceneLayout()` decide el reparto vertical: con mockup y texto, el
    mockup baja a 1620 y el texto se queda en la franja 190-430; sin texto queda como estaba.
  - **Defecto que encontró la verificación visual, no los tests**: `safeItemY` devolvía el default sin
    pasarlo por la banda, así que el titular seguía dibujándose en 760 aunque la escena le hubiera dado
    430. Ahora el default también es una posición y se acota.
  - 13 tests nuevos en total (119 en verde). Verificado sobre los stills de 2 s del pack explicativo.
- **L36** (deuda de fidelidad, lo que queda) — el renglón del celular está acotado a 16 caracteres
  porque la zona de texto de la fila mide 188 px entre la miniatura y el chip; «Milanesa napolitana»
  completo no entra y se lee «Milanesa». El prompt pide renglones de 2 a 4 palabras, que sí entran. Si
  se quiere el nombre completo, hay que mover el chip de precio o bajar la fuente: es una decisión de
  diseño, no un bug.

