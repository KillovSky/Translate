# @killovsky/translate

Traduz textos pelo endpoint público do Google Translate, sem chave de API.

Sem dependências de execução. Requer Node.js 18 ou mais novo.

## Instalação

```bash
npm i @killovsky/translate
npm i -g @killovsky/translate   # CLI
```

## Uso (TypeScript / ESM)

```ts
import { translate } from '@killovsky/translate';

const result = await translate({ text: 'Hello world', target: 'pt' });
console.log(result.translated); // "Olá mundo"
console.log(result.detected);   // "en"
```

Com argumentos posicionais (texto, destino, origem):

```ts
import { translateText } from '@killovsky/translate';
const result = await translateText('Bom dia', 'en', 'pt');
```

## Uso (CommonJS)

```js
const { translate } = require('@killovsky/translate');
translate({ text: 'Hello', target: 'pt' }).then((r) => console.log(r.translated));
```

## CLI

```bash
translate pt "Hello world"
translate en "Bom dia" --from pt
translate ja "Good morning" --json
translate --help
```

## Opções (`TranslateOptions`)

| Campo     | Tipo     | Padrão    | Descrição                                             |
| --------- | -------- | --------- | ---------------------------------------------------------- |
| `text`    | `string` |           | Texto a ser traduzido (obrigatório).                        |
| `target`  | `string` |           | Código do idioma de destino, ex: `"pt"`, `"en"` (obrigatório). |
| `source`  | `string` | `"auto"`  | Código do idioma de origem, ou `"auto"` para detecção automática. |
| `timeout` | `number` | `15000`   | Timeout de cada requisição (por trecho), em ms.             |

## Textos longos

Textos com mais de 1.800 caracteres são divididos em trechos, cortados de preferência no fim de uma frase, e traduzidos com até 8 requisições simultâneas. O limite total é de 100.000 caracteres (`MAX_TEXT_LENGTH`).

## Erros

`translate()` não lança exceção: confira `error` e `error_msg` na resposta.

## Limitações

O endpoint não é oficial nem documentado. O Google pode limitar o volume de requisições ou mudar o formato da resposta.

## Licença

MIT. Veja [LICENSE](./LICENSE).
