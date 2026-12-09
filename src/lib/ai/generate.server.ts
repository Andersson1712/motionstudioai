/**
 * Generación de texto y de objetos con el proveedor configurado.
 *
 * El objeto se pide como JSON en el texto y se parsea acá: no se asume que el proveedor soporte
 * esquemas estrictos, así funciona igual con cualquier API OpenAI-compatible.
 */
import { generateText as aiGenerateText, type ModelMessage } from "ai";

import { aiOptions, resolveAi } from "./provider.server";

export async function generateText(
  request: Request,
  messages: ModelMessage[],
  instructions?: string,
): Promise<string> {
  const { provider, model, providerId } = resolveAi();
  const result = await aiGenerateText({
    model: provider.chat(model),
    ...(instructions ? { instructions } : {}),
    messages,
    abortSignal: request.signal,
    providerOptions: aiOptions(providerId),
  });
  return result.text;
}

/** Extrae el primer objeto JSON del texto, tolerando vallas de código y prosa alrededor. */
export function parseJsonObject<T>(text: string): T {
  const clean = text
    .replace(/^\s*```(?:json)?/i, "")
    .replace(/```\s*$/, "")
    .trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error(`La IA no devolvió JSON: ${text.slice(0, 200)}`);
  return JSON.parse(clean.slice(start, end + 1)) as T;
}

/** Respuesta estructurada: el esquema va en las instrucciones y se valida al parsear. */
export async function generateObject<T>(
  request: Request,
  messages: ModelMessage[],
  instructions: string,
  schema: Record<string, unknown>,
): Promise<T> {
  const text = await generateText(
    request,
    messages,
    `${instructions}\n\nResponde SOLO con un objeto JSON válido que cumpla este esquema:\n${JSON.stringify(schema)}`,
  );
  return parseJsonObject<T>(text);
}

export type { ModelMessage };
