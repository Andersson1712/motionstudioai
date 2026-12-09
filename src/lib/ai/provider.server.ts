/**
 * Proveedor de IA del servidor.
 *
 * Usa una API OpenAI-compatible configurada por variables de entorno, la misma que el CLI de
 * video. No hay gateway intermediario: la credencial es del dueño del despliegue.
 */
import { createOpenAI } from "@ai-sdk/openai";

/** Proveedores OpenAI-compatibles que ya usa el proyecto. */
export const PROVIDERS = {
  "opencode-go": {
    baseUrl: "https://opencode.ai/inference/go/openai/v1",
    model: "deepseek-v4.1-flash",
  },
  orcarouter: { baseUrl: "https://api.orcarouter.ai/v1", model: "" },
} as const;

type ProviderId = keyof typeof PROVIDERS;

export type ResolvedAi = {
  provider: ReturnType<typeof createOpenAI>;
  model: string;
  providerId: ProviderId;
};

/** Sesión estable por proceso: OpenCode Go la exige para rutear la solicitud. */
const SESSION = `motionstudio-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`;

export function resolveAi(): ResolvedAi {
  const providerId = (process.env["AI_PROVIDER"]?.trim() || "opencode-go") as ProviderId;
  const known = PROVIDERS[providerId];
  if (!known) {
    throw new Error(
      `AI_PROVIDER desconocido: "${providerId}". Usa ${Object.keys(PROVIDERS).join(" o ")}.`,
    );
  }

  const apiKey =
    process.env["AI_API_KEY"]?.trim() || process.env["OPENCODE_GO_API_KEY"]?.trim() || "";
  if (!apiKey) throw new Error("AI no configurada: define AI_API_KEY.");

  const baseURL = (process.env["AI_BASE_URL"]?.trim() || known.baseUrl).replace(/\/+$/, "");
  const model = process.env["AI_MODEL"]?.trim() || known.model;
  if (!model) throw new Error(`AI_MODEL es obligatorio con el proveedor "${providerId}".`);

  const headers: Record<string, string> = {};
  if (providerId === "opencode-go") {
    headers["x-opencode-session"] = SESSION;
    headers["user-agent"] = "motionstudio/1.0";
  }

  return {
    provider: createOpenAI({ baseURL, apiKey, headers }),
    model,
    providerId,
  };
}

/** Ajustes comunes: razonamiento bajo, sin estado en el proveedor. */
export function aiOptions(providerId: ProviderId) {
  return providerId === "opencode-go"
    ? { openai: { reasoningEffort: "low" as const, store: false } }
    : { openai: { store: false } };
}
