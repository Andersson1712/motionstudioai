/**
 * Packs de estilo: el equivalente a la "skill" de la referencia.
 *
 * Cada pack define su paleta conceptual, sus cielos, sus personajes y sus decorados, y el prompt
 * se genera a partir de esto. La IA solo puede elegir lo que el pack declara, así no inventa
 * piezas que no existen.
 *
 * Cada pack declara también su lecho musical: el bíblico usa la pista propia del proyecto
 * (`public/music/celestial.wav`, sintetizada por `lib/music.mjs`), y los otros dos conservan la que
 * ya tenían. El volumen es siempre bajo, porque el pedal es la voz.
 */
import { DEFAULT_MUSIC } from "./lib/music.mjs";

/** Lecho que ya usaban los packs no bíblicos: no se toca para no cambiar su audio. */
const LEGACY_MUSIC = { src: "m_night", vol: 0.06 };

export const PACKS = {
  religion: {
    name: "religion",
    label: "Bíblico narrativo (atardecer, siluetas con borde dorado)",
    style: `Estilo visual: reel vertical 9:16 de ilustración vectorial plana animada por código.
Atardecer morado-naranja, siluetas casi negras con borde de luz dorado, cielo con sol grande pálido.`,
    skies: ["sunset", "storm", "night", "divine"],
    skiesHint: `"storm" para tensión o amenaza, "night" para comparaciones o misterio, "sunset" para lo narrativo, "divine" para el cierre`,
    figures: ["elder", "jesus", "noah", "man", "david", "pedro"],
    figuresHint: `elder (anciano encapuchado con bastón), jesus, noah, man, david, pedro`,
    themeHint: `Tema bíblico que transmita armonía y esperanza. Cada escena muestra lo que la narración dice en ese
  momento, y no aparece ningún elemento ajeno a la narración.`,
    poses: ["idle", "raise", "point", "cross", "pray", "chest", "cup", "plant"],
    sets: [
      "ark",
      "arkFrame",
      "arkTop",
      "ship",
      "animal",
      "building",
      "waves",
      "mountain",
      "rainbow",
      "vine",
      "tent",
      "scroll",
      "book",
      "quill",
      "tomb",
      "tower",
      "temple",
      "brick",
      "curtain",
      "tally",
      "question",
    ],
    setsHint: `ark (arca terminada), arkFrame (en construcción), ship (barca), animal (kind: big, small, giraffe),
building (ciudad), waves (mar), mountain, rainbow, vine, tent, scroll, book, quill,
tomb (tumba), tower, temple, brick (pared de ladrillo), curtain, tally (marcas), question`,
    setDefaults: {
      animal: { x: 800, y: 1430 },
      building: { x: 820, y: 1430 },
      waves: { y: 1450, h: 470 },
      mountain: { x: 780, y: 1430 },
      rainbow: { x: 540, y: 1300 },
      vine: { x: 540, y: 1440 },
      tent: { x: 820, y: 1440 },
      scroll: { x: 540, y: 1000 },
      book: { x: 540, y: 1000 },
      quill: { x: 600, y: 900 },
      tomb: { x: 820, y: 1440 },
      tower: { x: 820, y: 1440 },
      tally: { x: 540, y: 900 },
      question: { x: 700, y: 930 },
    },
    figureBox: { x: [220, 860], y: [1300, 1520] },
    music: DEFAULT_MUSIC,
  },
  cartoon: {
    name: "cartoon",
    label: "2D cartoon (colores claros, cabeza grande, contorno grueso)",
    style: `Estilo visual: reel vertical 9:16 de dibujo 2D plano con contornos gruesos y colores claros.
Personajes de cabeza grande sobre un fondo simple de cielo, pasto o interior. Tono cercano, conversacional.`,
    skies: ["day", "dusk", "night", "room"],
    skiesHint: `"day" para lo cotidiano, "dusk" para el cierre o la nostalgia, "night" para el misterio, "room" para interiores`,
    figures: ["hero", "sidekick", "kid", "adult", "cat"],
    figuresHint: `hero (protagonista), sidekick (acompañante), kid (chico), adult (adulto), cat (gato)`,
    poses: ["idle", "wave", "point", "think", "surprise", "walk"],
    sets: ["house", "tree", "bench", "lamp", "box", "grass", "rainbow"],
    setsHint: `house (casa), tree (árbol), bench (banco), lamp (farol), box (caja), grass (pasto), rainbow`,
    setDefaults: {
      house: { x: 800, y: 1430 },
      tree: { x: 240, y: 1440 },
      bench: { x: 760, y: 1450 },
      lamp: { x: 880, y: 1450 },
      box: { x: 820, y: 1450 },
      grass: { x: 300, y: 1450 },
      sun: { x: 800, y: 380 },
      rainbow: { x: 540, y: 1200 },
    },
    figureBox: { x: [240, 840], y: [1250, 1500] },
    music: LEGACY_MUSIC,
  },
  /**
   * Explicativo de producto: no hay personas dibujadas. El sujeto es la interfaz (el celular con
   * la app abierta, una tarjeta, una píldora de estado, un anillo de progreso) y los decorados son
   * props de UI. El look es de la referencia "menú 4D": azul noche con bokeh, naranja de acento.
   */
  explainer: {
    name: "explainer",
    label: "Explicativo de producto (UI oscura, bokeh azul noche, acento naranja)",
    style: `Estilo visual: reel vertical 9:16 explicativo de producto, con acabado de aplicación real.
Fondo azul noche casi negro con bokeh suave y una grilla de puntos tenue; el protagonista es la
interfaz: pantallas oscuras de esquinas redondeadas, listas, tarjetas, botones y píldoras.
Naranja como único acento, texto blanco. Nada de ilustraciones dibujadas ni personas.`,
    skies: ["night", "ink", "amber", "ice", "violet"],
    skiesHint: `"night" para el desarrollo, "ink" cuando el foco es la pantalla, "amber" para lo cálido o el
  cierre, "ice" para datos y comparaciones, "violet" para el gancho`,
    figures: ["phone", "card", "pill", "ring"],
    figuresHint: `phone (celular con la app abierta), card (tarjeta de producto o de pedido), pill (píldora de
  estado), ring (anillo de progreso o de tiempo)`,
    // T20: el sujeto de interfaz lleva palabras reales del guion en vez de barras de relleno.
    mockupWords: true,
    figuresLabel: `SUJETOS ("figure")`,
    figureRule: `este pack no tiene personas, el sujeto es la interfaz: varía entre phone, card, pill y ring según lo que se
  cuenta, no repitas el mismo en todas las escenas`,
    poses: ["idle", "enter", "tilt", "focus", "pulse", "scan", "confirm"],
    posesHint: `idle (quieto), enter (entra deslizando), tilt (se inclina), focus (una fila o tarjeta se resalta),
  pulse (late), scan (barrido de escaneo), confirm (tilde verde)`,
    scaleRange: [0.85, 1.15],
    sets: [
      "rows",
      "dashboard",
      "tiles",
      "ticket",
      "stars",
      "toast",
      "badge",
      "cue",
      "qr",
      "bar",
    ],
    setsHint: `rows (lista de platos), dashboard (panel de pedidos en cocina), tiles (grilla de productos),
ticket (ticket con el total), stars (estrellas de reseña), toast (aviso con tilde),
badge (etiqueta corta), cue (flecha que señala), qr (código con esquinas), bar (barra de progreso)`,
    setsLabel: `PROPS DE UI ("sets")`,
    setsRule: `son props de interfaz: acompañan al sujeto para que cada escena tenga un contexto distinto`,
    setDefaults: {
      rows: { x: 540, y: 1080 },
      dashboard: { x: 540, y: 1010 },
      tiles: { x: 540, y: 1050 },
      ticket: { x: 540, y: 1080 },
      stars: { x: 540, y: 1120 },
      toast: { x: 540, y: 900 },
      badge: { x: 540, y: 860 },
      cue: { x: 780, y: 1130 },
      qr: { x: 540, y: 1000 },
      bar: { x: 540, y: 1240 },
    },
    figureBox: { x: [200, 880], y: [1250, 1500] },
    music: LEGACY_MUSIC,
    themeHint: `Tema de producto o servicio contado a través de la interfaz: cada escena muestra en pantalla lo que
  la narración dice en ese momento. Sin personas dibujadas, sin paisajes ilustrados y sin nada ajeno al tema.`,
    kickerHint: `"kicker": etiqueta de sección en mayúsculas, de dos o tres palabras y sin numerar (el número lo pone
  el código). Se repite igual en las escenas de la misma sección y cambia entre secciones. Ejemplos: "ESCANEA",
  "CARTA", "QUÉ PIDO", "PEDIDO", "COCINA", "EL PAGO".`,
  },
};

export const PACK_NAMES = Object.keys(PACKS);
export const DEFAULT_PACK = "religion";

export function getPack(name) {
  const pack = PACKS[name ?? DEFAULT_PACK];
  if (!pack) throw new Error(`Pack desconocido "${name}". Usa: ${PACK_NAMES.join(", ")}.`);
  return pack;
}
