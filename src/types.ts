export interface TranslateOptions {
  text: string;
  /** Código do idioma, como `"en"`, `"pt"` ou `"ja"`. */
  target: string;
  /** Padrão: `"auto"`, que detecta o idioma. */
  source?: string;
  /** Por requisição, em milissegundos. Padrão: 15000. */
  timeout?: number;
}

export interface TranslateResponse {
  date: string;
  error: boolean;
  error_msg: string | false;
  /** Vazio em caso de erro. */
  translated: string;
  /** Idioma de origem detectado ou informado. */
  detected: string;
  target: string;
  original: string;
}
