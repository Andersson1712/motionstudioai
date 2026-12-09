/**
 * Packs de estilo: el equivalente a la "skill" de la referencia.
 *
 * Cada pack define su paleta conceptual, sus cielos, sus personajes y sus decorados, y el prompt
 * se genera a partir de esto. La IA solo puede elegir lo que el pack declara, así no inventa
 * piezas que no existen.
 */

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
  },
};

export const PACK_NAMES = Object.keys(PACKS);
export const DEFAULT_PACK = "religion";

export function getPack(name) {
  const pack = PACKS[name ?? DEFAULT_PACK];
  if (!pack) throw new Error(`Pack desconocido "${name}". Usa: ${PACK_NAMES.join(", ")}.`);
  return pack;
}
