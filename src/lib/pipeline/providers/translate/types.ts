export interface TranslateProvider {
  translate(text: string, opts: {
    sourceLanguage: string;
    targetLanguage: string;
    apiKey: string;
  }): Promise<string>;
}
