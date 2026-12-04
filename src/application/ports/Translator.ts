import type { LocaleCode } from '../../domain/settings/LocaleCode.ts';

export type TranslationParams = Readonly<Record<string, string | number>>;

export interface Translator<Key extends string = string> {
  readonly locale: LocaleCode;
  translate(key: Key, params?: TranslationParams): string;
}
