import assert from 'node:assert/strict';
import {
  CHAT_CHANNELS,
  encodeChannelMessage,
  isTrivialChatText,
  parseChannelMessage,
} from './chatTranslation.ts';
import {
  detectBuiltInLanguage,
  translateBatchWithBuiltInEngine,
  translateWithBuiltInEngine,
} from './localChatTranslator';
import {
  isSupportedChatLanguage,
  shouldSkipTranslation,
} from '../../server/chatTranslator';

// 1. Channel encoding & Firestore 240-char safety check
assert.equal(CHAT_CHANNELS.length, 4);
assert.equal(encodeChannelMessage('global', '  olá   pessoal  '), 'olá pessoal');
assert.equal(encodeChannelMessage('trade', 'Vendo Shiny Garchomp!'), '[#troca] Vendo Shiny Garchomp!');
assert.equal(encodeChannelMessage('help', 'Onde pega Metal Coat?'), '[#ajuda] Onde pega Metal Coat?');
assert.equal(encodeChannelMessage('pvp', 'Alguem OU agora?'), '[#pvp] Alguem OU agora?');
assert.equal(encodeChannelMessage('global', '   '), '');

const longInput = 'a'.repeat(500);
for (const ch of CHAT_CHANNELS) {
  const encoded = encodeChannelMessage(ch.id, longInput);
  assert.ok(encoded.length <= 200, `Expected <= 200 chars for ${ch.id}, got ${encoded.length}`);
}

// 2. Channel parsing
assert.deepEqual(parseChannelMessage('Oi gente'), { channel: 'global', cleanText: 'Oi gente' });
assert.deepEqual(parseChannelMessage('[#troca] Compro Master Ball'), {
  channel: 'trade',
  cleanText: 'Compro Master Ball',
});
assert.deepEqual(parseChannelMessage('[#trade] LF Shiny Eevee'), {
  channel: 'trade',
  cleanText: 'LF Shiny Eevee',
});
assert.deepEqual(parseChannelMessage('[#ajuda] Como evoluir Scyther?'), {
  channel: 'help',
  cleanText: 'Como evoluir Scyther?',
});
assert.deepEqual(parseChannelMessage('[#pvp] Let\'s battle!'), {
  channel: 'pvp',
  cleanText: 'Let\'s battle!',
});

// 3. Trivial token & language checks
assert.equal(isTrivialChatText('gg'), true);
assert.equal(isTrivialChatText('12345'), true);
assert.equal(isTrivialChatText('https://example.com'), true);
assert.equal(isTrivialChatText('Trading shiny Pikachu!'), false);

assert.equal(shouldSkipTranslation('ggwp'), true);
assert.equal(shouldSkipTranslation('pvp'), true);
assert.equal(shouldSkipTranslation('Anyone want to trade?'), false);

assert.equal(isSupportedChatLanguage('pt'), true);
assert.equal(isSupportedChatLanguage('en'), true);
assert.equal(isSupportedChatLanguage('ja'), true);
assert.equal(isSupportedChatLanguage('xx'), false);

// 4. Built-in zero-dependency translator checks
assert.equal(detectBuiltInLanguage('Alguém quer trocar Shiny Garchomp?'), 'pt');
assert.equal(detectBuiltInLanguage('Anyone want to trade Shiny Garchomp?'), 'en');
assert.equal(detectBuiltInLanguage('Hola amigos vamos a luchar'), 'es');
assert.equal(detectBuiltInLanguage('ポケモンセンターはどこですか'), 'ja');

const enToPt = translateWithBuiltInEngine('Anyone want to trade Shiny Garchomp?', 'pt');
assert.equal(enToPt.sameLanguage, false);
assert.ok(enToPt.translated.toLowerCase().includes('alguém quer trocar'), `Got: ${enToPt.translated}`);
assert.ok(enToPt.translated.includes('Shiny Garchomp'), `Preserves Pokemon name: ${enToPt.translated}`);

const ptToEn = translateWithBuiltInEngine('Oi galera, vamos batalhar!', 'en');
assert.equal(ptToEn.sameLanguage, false);
assert.ok(ptToEn.translated.toLowerCase().includes("let's battle"), `Got: ${ptToEn.translated}`);

const ptToEs = translateWithBuiltInEngine('Onde fica o centro pokémon?', 'es');
assert.equal(ptToEs.sameLanguage, false);
assert.ok(ptToEs.translated.toLowerCase().includes('donde esta'), `Got: ${ptToEs.translated}`);

const sameLang = translateWithBuiltInEngine('Bom jogo amigos!', 'pt');
assert.equal(sameLang.sameLanguage, true);
assert.equal(sameLang.translated, 'Bom jogo amigos!');

const batch = translateBatchWithBuiltInEngine(['Good game!', 'Where is Garchomp?'], 'pt');
assert.equal(batch.length, 2);
assert.ok(batch[0].translated.toLowerCase().includes('bom jogo'));
assert.ok(batch[1].translated.toLowerCase().includes('onde fica'));

console.log('chatTranslation.test.ts: all assertions passed');
