/**
 * Compuerta de revisión antes de gastar CPU en el render.
 *
 * Revisa el plan con reglas deterministas y los stills con ffmpeg. Devuelve una lista de
 * problemas; los de nivel "error" cortan la entrega, los de nivel "warn" solo avisan.
 *
 * Es la parte automática de las preguntas de perfil de la referencia: ¿está centrado?,
 * ¿se ve algo?, ¿los subtítulos pisan algo?
 */
import { execFileSync } from "node:child_process";
import { CAPTION_BAND } from "./caption-layout.mjs";

/**
 * Banda que ocupan los subtítulos quemados. Sale del módulo compartido con el renderer: la
 * geometría del texto y la regla que lo protege no se pueden escribir por separado (S15).
 */
export { CAPTION_BAND };
/** Margen mínimo al borde del cuadro. */
const SAFE_EDGE = 20;
/** Ancho nativo aproximado de cada personaje, para calcular si se sale del cuadro. */
const FIGURE_HALF_WIDTH = { elder: 150, jesus: 120 };
const DEFAULT_HALF_WIDTH = 110;

const problem = (level, code, message, extra = {}) => ({ level, code, message, ...extra });

/** Ancho medio de una figura, escalado. */
function halfWidth(figure) {
  const base = FIGURE_HALF_WIDTH[figure.kind ?? "elder"] ?? DEFAULT_HALF_WIDTH;
  return base * (figure.scale ?? 1);
}

/**
 * Revisa el plan completo.
 * @param {import("./plan").Plan} plan
 * @returns {{level: "error" | "warn", code: string, message: string, scene?: number}[]}
 */
export function checkPlan(plan) {
  const out = [];
  if (!plan || !Array.isArray(plan.scenes) || plan.scenes.length === 0) {
    return [problem("error", "no-scenes", "El plan no tiene escenas.")];
  }

  plan.scenes.forEach((scene, i) => {
    const figures = scene.figures ?? [];
    const sets = scene.sets ?? [];
    const items = scene.items ?? [];
    if (figures.length === 0 && sets.length === 0 && items.length === 0) {
      out.push(
        problem(
          "error",
          "empty-scene",
          `Escena ${i}: no dibuja nada (sin figura, decorado ni elementos).`,
          { scene: i },
        ),
      );
    }

    for (const item of items) {
      if (item.y === undefined) continue;
      if (item.y >= CAPTION_BAND.top && item.y <= CAPTION_BAND.bottom) {
        out.push(
          problem(
            "error",
            "caption-collision",
            `Escena ${i}: "${item.t}" en y=${item.y} cae dentro de la banda de subtítulos.`,
            { scene: i },
          ),
        );
      }
    }

    for (const figure of figures) {
      const half = halfWidth(figure);
      const x = figure.x ?? 430;
      if (x - half < SAFE_EDGE || x + half > 1080 - SAFE_EDGE) {
        out.push(
          problem(
            "error",
            "figure-bounds",
            `Escena ${i}: la figura en x=${x} con escala ${figure.scale ?? 1} se sale del cuadro.`,
            { scene: i },
          ),
        );
      }
    }

    for (let a = 0; a < figures.length; a++) {
      for (let b = a + 1; b < figures.length; b++) {
        const dx = Math.abs((figures[a].x ?? 430) - (figures[b].x ?? 430));
        const dy = Math.abs((figures[a].y ?? 1440) - (figures[b].y ?? 1440));
        if (dx < 40 && dy < 40) {
          out.push(
            problem(
              "warn",
              "figures-overlap",
              `Escena ${i}: dos figuras casi en la misma posición.`,
              { scene: i },
            ),
          );
        }
      }
    }
  });

  for (let i = 0; i < plan.scenes.length - 1; i++) {
    const gap = plan.scenes[i + 1].from - plan.scenes[i].to;
    if (gap > 0.01) {
      out.push(
        problem(
          "error",
          "timeline-gap",
          `Hueco de ${gap.toFixed(2)}s entre la escena ${i} y la ${i + 1}: ahí no se dibuja nada.`,
          { scene: i },
        ),
      );
    }
  }

  const last = plan.scenes[plan.scenes.length - 1].to;
  if (last < plan.duration - 0.3) {
    out.push(
      problem(
        "error",
        "timeline-end",
        `Las escenas terminan en ${last.toFixed(1)}s y el audio dura ${plan.duration.toFixed(1)}s.`,
      ),
    );
  }

  const lastCaption = plan.captions?.length
    ? plan.captions[plan.captions.length - 1].endMs / 1000
    : 0;
  if (Math.abs(lastCaption - plan.duration) > 0.5) {
    out.push(
      problem(
        "error",
        "duration-mismatch",
        `La duración del plan (${plan.duration.toFixed(1)}s) no coincide con el último subtítulo (${lastCaption.toFixed(1)}s).`,
      ),
    );
  }

  return out;
}

/** Luminancia media de una imagen, vía ffmpeg. */
function meanLuma(file) {
  const out = execFileSync(
    "ffmpeg",
    ["-v", "info", "-i", file, "-vf", "signalstats,metadata=print:file=-", "-f", "null", "-"],
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  const m = out.match(/lavfi\.signalstats\.YAVG=([\d.]+)/);
  return m ? Number(m[1]) : null;
}

/**
 * Revisa fotogramas ya renderizados: un frame casi negro significa que en ese punto no se
 * dibujó nada.
 * @param {string[]} files
 * @param {{minLuma?: number}} [options]
 */
export function checkStills(files, { minLuma = 14 } = {}) {
  const out = [];
  for (const file of files) {
    let luma = null;
    try {
      luma = meanLuma(file);
    } catch {
      out.push(problem("warn", "still-unreadable", `No se pudo leer ${file}.`));
      continue;
    }
    if (luma !== null && luma < minLuma) {
      out.push(
        problem("error", "black-frame", `Fotograma casi negro (luma ${luma.toFixed(1)}): ${file}.`),
      );
    }
  }
  return out;
}

/** Resume los problemas en una línea por hallazgo. */
export function formatProblems(problems) {
  if (!problems.length) return "Compuerta: sin problemas.";
  return problems.map((p) => `[${p.level}] ${p.code}: ${p.message}`).join("\n");
}
