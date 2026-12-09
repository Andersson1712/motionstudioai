/**
 * Resolución de proveedor y credenciales de IA.
 * Usa la API ya configurada en el entorno (Gentle Shell / OpenCode), nunca un gateway de Lovable.
 */
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const AUTH_PATH =
  process.env.VIDEO_AUTH_PATH ?? path.join(homedir(), ".local/share/opencode/auth.json");

/** Completa el entorno con el .env del proyecto, sin pisar lo ya exportado. */
function loadDotEnv() {
  const file = path.join(ROOT, ".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    const [, key, raw] = m;
    if (process.env[key]) continue;
    process.env[key] = raw.replace(/^["']|["']$/g, "");
  }
}
loadDotEnv();

/** Proveedores OpenAI-compatibles ya configurados en esta máquina. */
export const PROVIDERS = {
  "opencode-go": {
    baseUrl: "https://opencode.ai/inference/go/openai/v1",
    model: "deepseek-v4.1-flash",
  },
  orcarouter: { baseUrl: "https://api.orcarouter.ai/v1", model: "" },
};

function readAuth() {
  try {
    return JSON.parse(readFileSync(AUTH_PATH, "utf8"));
  } catch {
    return {};
  }
}

/**
 * Orden: VIDEO_PROVIDER explícito → primer proveedor disponible en auth.json.
 * Las credenciales salen de VIDEO_API_KEY o de auth.json del proveedor elegido.
 */
export function resolveProvider() {
  const auth = readAuth();
  const wanted = process.env.VIDEO_PROVIDER?.trim();
  const provider = wanted || Object.keys(PROVIDERS).find((p) => auth[p]?.key) || "";
  if (!provider) {
    throw new Error(
      `No hay proveedor de IA configurado. Define VIDEO_PROVIDER/VIDEO_API_KEY o revisa ${AUTH_PATH}.`,
    );
  }
  const known = PROVIDERS[provider];
  if (!known)
    throw new Error(
      `Proveedor desconocido "${provider}". Usa: ${Object.keys(PROVIDERS).join(", ")}.`,
    );

  const apiKey = process.env.VIDEO_API_KEY?.trim() || auth[provider]?.key || "";
  if (!apiKey) throw new Error(`Falta la credencial de "${provider}" (VIDEO_API_KEY o auth.json).`);

  const baseUrl = (process.env.VIDEO_BASE_URL?.trim() || known.baseUrl).replace(/\/+$/, "");
  const model = process.env.VIDEO_MODEL?.trim() || known.model;
  if (!model)
    throw new Error(`Proveedor "${provider}" requiere VIDEO_MODEL (no tiene modelo por defecto).`);

  return { provider, baseUrl, model, apiKey };
}

/** Credencial opcional de ElevenLabs para la voz. */
export function resolveVoice() {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) throw new Error("Falta ELEVENLABS_API_KEY para generar la voz.");
  // Antoni: voz premade disponible en planes gratuitos. La voz de la referencia
  // (4ClPfGRNxnfy7Zzp4OId, Armando) es de librería y exige plan pago por API.
  const voiceId = process.env.VIDEO_VOICE_ID?.trim() || "ErXwobaYiN019PkySvjV";
  const modelId = process.env.VIDEO_TTS_MODEL?.trim() || "eleven_multilingual_v2";
  return { apiKey, voiceId, modelId };
}
