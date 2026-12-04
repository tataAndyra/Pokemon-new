import {
  isSupportedBuiltInLang,
  isTrivialBuiltInText,
  translateBatchWithBuiltInEngine,
  type BuiltInChatLang,
  type LocalTranslationResult,
} from '../src/utils/localChatTranslator.ts';

export type ChatLanguageCode = BuiltInChatLang;
export type TranslationItemResult = LocalTranslationResult;

export function shouldSkipTranslation(text: string): boolean {
  return isTrivialBuiltInText(text);
}

export function isSupportedChatLanguage(lang: string): lang is ChatLanguageCode {
  return isSupportedBuiltInLang(lang);
}

export async function translateChatBatch(
  rawTexts: string[],
  targetLang: ChatLanguageCode
): Promise<TranslationItemResult[]> {
  if (!Array.isArray(rawTexts) || rawTexts.length === 0) {
    return [];
  }
  const sanitized = rawTexts
    .slice(0, 20)
    .map((t) => (typeof t === 'string' ? t.trim().slice(0, 280) : ''));

  return translateBatchWithBuiltInEngine(sanitized, targetLang);
}
