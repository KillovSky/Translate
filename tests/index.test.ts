import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { translate, MAX_TEXT_LENGTH } from '../dist/index.js';

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

// Devolve o próprio texto sem os espaços das pontas, como o serviço faz.
function mockFetch(status = 200): string[] {
  const chunks: string[] = [];
  globalThis.fetch = (async (url: unknown) => {
    const query = new URL(String(url)).searchParams.get('q') ?? '';
    chunks.push(query);
    return Response.json([[[query.trim(), query]], null, 'pt'], { status });
  }) as typeof fetch;
  return chunks;
}

test('traduz e informa o idioma detectado', async () => {
  mockFetch();
  const result = await translate({ text: 'Bom dia', target: 'en' });
  assert.equal(result.translated, 'Bom dia');
  assert.equal(result.detected, 'pt');
});

test('texto longo mantém os espaços entre os trechos', async () => {
  const chunks = mockFetch();
  const text = 'Uma frase curta.\n\n' + 'Outra frase curta. '.repeat(300).trim();
  const result = await translate({ text, target: 'en' });
  assert.ok(chunks.length > 1);
  assert.equal(result.translated, text);
});

test('texto longo sem espaços termina e não parte caracteres', { timeout: 5000 }, async () => {
  for (const text of ['日'.repeat(5000), 'a' + '😀'.repeat(2000)]) {
    const chunks = mockFetch();
    const result = await translate({ text, target: 'en' });
    assert.equal(result.translated, text);
    assert.ok(chunks.every((chunk) => chunk.length <= 1800 && !/[\ud800-\udbff]$/.test(chunk)));
  }
});

test('entrada inválida não acessa a rede', async () => {
  const chunks = mockFetch();
  for (const options of [{ text: '', target: 'en' }, { text: 'oi', target: '' }, { text: 'a'.repeat(MAX_TEXT_LENGTH + 1), target: 'en' }]) {
    assert.equal((await translate(options)).error, true);
  }
  assert.equal(chunks.length, 0);
});

test('HTTP de falha vira erro', async () => {
  mockFetch(429);
  const result = await translate({ text: 'oi', target: 'en' });
  assert.match(String(result.error_msg), /429/);
  assert.equal(result.translated, '');
});

test('CLI recusa --from sem idioma', () => {
  const run = spawnSync(process.execPath, ['dist/cli.js', 'en', 'oi', '--from']);
  assert.equal(run.status, 1);
  assert.match(String(run.stderr), /--from/);
});
