import type { TranslateOptions, TranslateResponse } from './types.js';

export type { TranslateOptions, TranslateResponse };

// O endpoint trunca requisições muito longas.
const MAX_CHUNK_LENGTH = 1800;

export const MAX_TEXT_LENGTH = 100000;

// Limita as requisições simultâneas em textos longos.
const CONCURRENCY = 8;

async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < items.length) {
      const current = cursor;
      cursor += 1;
      results[current] = await fn(items[current], current);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

type GoogleTranslatePayload = [Array<[string, string, string?]>, unknown, string];

/** Posição do corte: fim de frase, quebra de linha ou espaço na segunda metade do trecho; sem nenhum, o limite. */
function findCut(text: string): number {
  const head = text.slice(0, MAX_CHUNK_LENGTH);
  for (const separator of ['. ', '。', '\n', ' ']) {
    const index = head.lastIndexOf(separator);
    if (index >= MAX_CHUNK_LENGTH / 2) return index + separator.length;
  }
  // Não separa as duas metades de um par substituto (emoji, ideogramas raros).
  const last = head.charCodeAt(head.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? head.length - 1 : head.length;
}

function splitIntoChunks(text: string): string[] {
  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > MAX_CHUNK_LENGTH) {
    const cut = findCut(remaining);
    chunks.push(remaining.slice(0, cut));
    remaining = remaining.slice(cut);
  }

  chunks.push(remaining);
  return chunks;
}

async function translateChunk(text: string, target: string, source: string, timeout: number): Promise<{ translated: string; detected: string }> {
  const params = new URLSearchParams({ client: 'gtx', sl: source, tl: target, dt: 't', q: text });
  const url = `https://translate.googleapis.com/translate_a/single?${params.toString()}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`O Google Translate respondeu com HTTP ${res.status}`);

    const parsed = (await res.json()) as GoogleTranslatePayload;
    const translated = parsed[0].map((seg) => seg[0]).join('');
    const detected = (parsed[2] as string | undefined) ?? source;

    // O serviço descarta os espaços das pontas; sem repô-los, os trechos se colam.
    const leading = text.match(/^\s*/)?.[0] ?? '';
    const trailing = text.match(/\s*$/)?.[0] ?? '';

    return { translated: leading + translated.trim() + trailing, detected };
  } catch (err) {
    if (controller.signal.aborted) throw new Error(`O Google Translate não respondeu em ${timeout} ms.`);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Traduz um texto pelo endpoint público do Google Translate, sem chave de API.
 * Falhas são informadas em `error` e `error_msg`, sem lançar exceção.
 */
export async function translate(options: TranslateOptions): Promise<TranslateResponse> {
  const timeout = options.timeout ?? 15000;
  const source = options.source ?? 'auto';

  const response: TranslateResponse = {
    date: new Date().toISOString(),
    error: false,
    error_msg: false,
    translated: '',
    detected: source,
    target: options.target,
    original: options.text,
  };

  if (!options.text) {
    response.error = true;
    response.error_msg = 'Você não informou nenhum texto para traduzir.';
    return response;
  }

  if (!options.target) {
    response.error = true;
    response.error_msg = 'Você não informou um idioma de destino.';
    return response;
  }

  if (options.text.length > MAX_TEXT_LENGTH) {
    response.error = true;
    response.error_msg = `O texto tem ${options.text.length} caracteres, mas o limite é ${MAX_TEXT_LENGTH}. Divida o texto em partes menores e traduza cada uma separadamente.`;
    return response;
  }

  try {
    const chunks = splitIntoChunks(options.text);
    const results = await mapWithConcurrency(chunks, CONCURRENCY, (chunk) => translateChunk(chunk, options.target, source, timeout));

    response.translated = results.map((r) => r.translated).join('').trim();
    response.detected = results[0]?.detected ?? source;
  } catch (err) {
    response.error = true;
    response.error_msg = (err as Error).message;
  }

  return response;
}

/** Mesmo que `translate()`, com argumentos posicionais. */
export async function translateText(text: string, target: string, source = 'auto'): Promise<TranslateResponse> {
  return translate({ text, target, source });
}

export default { translate, translateText, MAX_TEXT_LENGTH };
