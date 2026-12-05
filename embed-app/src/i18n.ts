/**
 * i18n mínimo do app (sem vue-i18n): mesmo comportamento usado nos componentes copiados do
 * estúdio — t() com interpolação {param} e fallback para inglês, te() no idioma atual.
 */
import { computed, reactive } from 'vue';
import type { ToolLocale } from '@imprimeai/tool-protocol';
import en from '../locales/en.json';
import es from '../locales/es.json';
import pt from '../locales/pt.json';

type Dict = { [key: string]: string | Dict };
const DICTS: Record<ToolLocale, Dict> = { pt, en, es };
const state = reactive({ locale: 'pt' as ToolLocale });

function lookup(dict: Dict, key: string): string | undefined {
  let node: string | Dict | undefined = dict;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

export function setLocale(locale: ToolLocale): void {
  state.locale = DICTS[locale] ? locale : 'pt';
  document.documentElement.lang = state.locale;
}

export function te(key: string): boolean {
  return lookup(DICTS[state.locale], key) !== undefined;
}

export function t(key: string, params: Record<string, string | number> = {}): string {
  const raw = lookup(DICTS[state.locale], key) ?? lookup(DICTS.en, key) ?? key;
  return raw.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

export function useI18n() {
  return { t, te, locale: computed(() => state.locale) };
}
