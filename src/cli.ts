#!/usr/bin/env node
import { translate } from './index.js';

const HELP = `translate: traduz texto pelo Google Translate

Uso:
  translate <idioma-destino> <texto...> [opções]

Opções:
  --from <idioma>     Código do idioma de origem (padrão: detecção automática)
  --json              Imprime a resposta JSON completa
  -h, --help          Mostra esta mensagem de ajuda

Exemplos:
  translate pt "Hello world"
  translate en "Bom dia" --from pt
  translate ja "Good morning" --json
`;

function fail(message: string): never {
  console.error(`Erro: ${message}\nUse "translate --help" para ver as opções.`);
  process.exit(1);
}

async function main(): Promise<void> {
  const [, , ...argv] = process.argv;

  if (argv.length === 0 || argv[0] === '-h' || argv[0] === '--help') {
    process.stdout.write(HELP);
    process.exit(argv.length === 0 ? 1 : 0);
  }

  const [target, ...rest] = argv;
  let source: string | undefined;
  let json = false;
  const textParts: string[] = [];

  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i] === '--from') {
      source = rest[++i];
      if (!source) fail('--from precisa de um idioma.');
    } else if (rest[i] === '--json') json = true;
    else if (rest[i].startsWith('--')) fail(`opção desconhecida: ${rest[i]}`);
    else textParts.push(rest[i]);
  }

  const result = await translate({ text: textParts.join(' '), target, source });

  if (json) {
    console.log(JSON.stringify(result, null, 2));
    if (result.error) process.exitCode = 1;
    return;
  }

  if (result.error) {
    console.error(`Erro: ${result.error_msg}`);
    process.exitCode = 1;
    return;
  }

  console.log(result.translated);
  console.error(`(idioma de origem detectado: ${result.detected})`);
}

main();
