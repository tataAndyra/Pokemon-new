export type BuiltInChatLang = 'pt' | 'en' | 'es' | 'fr' | 'de' | 'ja' | 'ko' | 'zh';

export interface LocalTranslationResult {
  original: string;
  translated: string;
  detectedLang: string;
  sameLanguage: boolean;
}

type CoreLang = 'pt' | 'en' | 'es' | 'fr' | 'de';
type LexEntry = {
  pt: string;
  en: string;
  es: string;
  fr: string;
  de: string;
  ja?: string;
  ko?: string;
  zh?: string;
};

const SUPPORTED_LANGS = new Set<string>(['pt', 'en', 'es', 'fr', 'de', 'ja', 'ko', 'zh']);

export function isSupportedBuiltInLang(lang: string): lang is BuiltInChatLang {
  return SUPPORTED_LANGS.has(lang);
}

const TRIVIAL_TOKENS = new Set([
  'gg', 'wp', 'ggwp', 'gl', 'hf', 'glhf', 'ok', 'okay', 'kk', 'kkk', 'kkkk',
  'lol', 'lmao', 'ty', 'thx', 'brb', 'afk', 'ez', 'op', 'rip', 'ff',
  'xp', 'exp', 'pvp', 'pve', 'ou', 'uu', 'ru', 'nu', 'lc', 'iv', 'ev', 'hp',
  'rs', 'rsrs', 'haha', 'hahaha', 'hehe', 'omg', 'wtf', 'wow', 'nice',
]);

export function isTrivialBuiltInText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length <= 1) return true;
  if (TRIVIAL_TOKENS.has(trimmed.toLowerCase())) return true;
  if (!/\p{L}/u.test(trimmed)) return true;
  if (/^https?:\/\/\S+$/i.test(trimmed)) return true;
  return false;
}

function stripDiacritics(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function normalizeLookup(input: string): string {
  return stripDiacritics(input.toLowerCase()).replace(/\s+/g, ' ').trim();
}

/**
 * Multi-language phrase bank (longest match wins).
 * Covers greetings, social chat, trading, hunting/fishing/mining help, and PvP!
 */
const PHRASES: LexEntry[] = [
  // Greetings & Everyday Social
  { pt: 'tudo bem?', en: 'how are you?', es: 'como estas?', fr: 'ca va?', de: 'wie geht es dir?', ja: '元気ですか？', ko: '잘 지내요?', zh: '你好吗？' },
  { pt: 'tudo bem', en: "i'm good", es: 'todo bien', fr: 'tout va bien', de: 'alles gut', ja: '元気です', ko: '괜찮아요', zh: '都很好' },
  { pt: 'como você está', en: 'how are you', es: 'como estas', fr: 'comment vas-tu', de: 'wie geht es dir', ja: 'お元気ですか', ko: '어떻게 지내요', zh: '你怎么样' },
  { pt: 'bom dia', en: 'good morning', es: 'buenos dias', fr: 'bonjour', de: 'guten morgen', ja: 'おはようございます', ko: '좋은 아침', zh: '早上好' },
  { pt: 'boa tarde', en: 'good afternoon', es: 'buenas tardes', fr: 'bon apres-midi', de: 'guten tag', ja: 'こんにちは', ko: '좋은 오후', zh: '下午好' },
  { pt: 'boa noite', en: 'good evening', es: 'buenas noches', fr: 'bonsoir', de: 'gute nacht', ja: 'こんばんは', ko: '좋은 밤', zh: '晚上好' },
  { pt: 'muito obrigado', en: 'thank you very much', es: 'muchas gracias', fr: 'merci beaucoup', de: 'vielen dank', ja: 'ありがとうございます', ko: '정말 감사합니다', zh: '非常感谢' },
  { pt: 'obrigado pela ajuda', en: 'thanks for the help', es: 'gracias por la ayuda', fr: "merci pour l'aide", de: 'danke fur die hilfe', ja: '助けてくれてありがとう', ko: '도와줘서 고마워', zh: '谢谢你的帮助' },
  { pt: 'de nada', en: "you're welcome", es: 'de nada', fr: 'de rien', de: 'gern geschehen', ja: 'どういたしまして', ko: '천만에요', zh: '不客气' },
  { pt: 'por favor', en: 'please', es: 'por favor', fr: "s'il vous plait", de: 'bitte', ja: 'お願いします', ko: '부탁해요', zh: '请' },
  { pt: 'com certeza', en: 'for sure', es: 'por supuesto', fr: 'bien sur', de: 'auf jeden fall', ja: 'もちろん', ko: '물론이죠', zh: '当然' },
  { pt: 'não sei', en: "i don't know", es: 'no se', fr: 'je ne sais pas', de: 'ich weiss nicht', ja: 'わかりません', ko: '모르겠어요', zh: '我不知道' },
  { pt: 'não entendi', en: "i didn't understand", es: 'no entendi', fr: "je n'ai pas compris", de: 'ich habe nicht verstanden', ja: '理解できませんでした', ko: '이해하지 못했어요', zh: '我没听懂' },
  { pt: 'eu entendi', en: 'i understand', es: 'entiendo', fr: 'je comprends', de: 'ich verstehe', ja: 'わかりました', ko: '이해했어요', zh: '我明白了' },
  { pt: 'já volto', en: 'be right back', es: 'ya vuelvo', fr: 'je reviens', de: 'bin gleich zuruck', ja: 'すぐ戻ります', ko: '금방 올게요', zh: '马上回来' },
  { pt: 'espera um pouco', en: 'wait a bit', es: 'espera un poco', fr: 'attends un peu', de: 'warte kurz', ja: 'ちょっと待って', ko: '잠깐만 기다려요', zh: '等一下' },
  { pt: 'estou chegando', en: 'on my way', es: 'ya voy', fr: "j'arrive", de: 'bin unterwegs', ja: '向かっています', ko: '가고 있어요', zh: '我在路上了' },
  { pt: 'boa sorte', en: 'good luck', es: 'buena suerte', fr: 'bonne chance', de: 'viel gluck', ja: '頑張って', ko: '행운을 빌어요', zh: '祝你好运' },
  { pt: 'tamo junto', en: 'we got this', es: 'estamos juntos', fr: 'on est ensemble', de: 'wir halten zusammen', ja: '一緒に行こう', ko: '같이 가자', zh: '我们一起加油' },
  { pt: 'até logo', en: 'see you later', es: 'hasta luego', fr: 'a bientot', de: 'bis spater', ja: 'またね', ko: '나중에 봐요', zh: '回头见' },
  { pt: 'pode me ajudar', en: 'can you help me', es: 'puedes ayudarme', fr: "peux-tu m'aider", de: 'kannst du mir helfen', ja: '手伝ってもらえますか', ko: '도와줄 수 있나요', zh: '你能帮我吗' },
  { pt: 'alguém aí', en: 'anyone here', es: 'alguien ahi', fr: "quelqu'un ici", de: 'jemand da', ja: '誰かいますか', ko: '누구 있어요', zh: '有人在吗' },
  { pt: 'sem problema', en: 'no problem', es: 'sin problema', fr: 'pas de probleme', de: 'kein problem', ja: '問題ないです', ko: '문제없어요', zh: '没问题' },
  { pt: 'meu deus', en: 'oh my god', es: 'dios mio', fr: 'mon dieu', de: 'mein gott', ja: 'なんてこった', ko: '세상에', zh: '我的天啊' },
  { pt: 'que legal', en: 'how cool', es: 'que genial', fr: 'trop cool', de: 'wie cool', ja: 'すごいですね', ko: '정말 멋지다', zh: '太酷了' },

  // Trading & Market
  { pt: 'alguém quer trocar', en: 'anyone want to trade', es: 'alguien quiere intercambiar', fr: "quelqu'un veut echanger", de: 'will jemand tauschen', ja: '誰か交換しませんか', ko: '교환하실 분 있나요', zh: '有人想交换吗' },
  { pt: 'quero trocar', en: 'i want to trade', es: 'quiero intercambiar', fr: 'je veux echanger', de: 'ich mochte tauschen', ja: '交換したいです', ko: '교환하고 싶어요', zh: '我想交换' },
  { pt: 'estou procurando', en: 'looking for', es: 'estoy buscando', fr: 'je cherche', de: 'ich suche', ja: '探しています', ko: '찾고 있어요', zh: '我在找' },
  { pt: 'quanto custa', en: 'how much is it', es: 'cuanto cuesta', fr: 'combien ca coute', de: 'wie viel kostet es', ja: 'いくらですか', ko: '얼마예요', zh: '多少钱' },
  { pt: 'qual o preço', en: "what's the price", es: 'cual es el precio', fr: 'quel est le prix', de: 'was ist der preis', ja: '価格はいくらですか', ko: '가격이 얼마인가요', zh: '价格是多少' },
  { pt: 'está no mercado', en: 'it is in the market', es: 'esta en el mercado', fr: 'c est au marche', de: 'es ist auf dem markt', ja: 'マーケットにあります', ko: '마켓에 있어요', zh: '在市场里' },
  { pt: 'faça uma oferta', en: 'make an offer', es: 'haz una oferta', fr: 'fais une offre', de: 'mach ein angebot', ja: 'オファーを出して', ko: '제안해 주세요', zh: '请出个价' },
  { pt: 'compro shiny', en: 'buying shiny', es: 'compro shiny', fr: "j'achete shiny", de: 'kaufe shiny', ja: '色違い買います', ko: '이로치 삽니다', zh: '收购闪光宝可梦' },
  { pt: 'vendo shiny', en: 'selling shiny', es: 'vendo shiny', fr: 'je vends shiny', de: 'verkaufe shiny', ja: '色違い売ります', ko: '이로치 팝니다', zh: '出售闪光宝可梦' },
  { pt: 'muito caro', en: 'too expensive', es: 'muy caro', fr: 'trop cher', de: 'zu teuer', ja: '高すぎます', ko: '너무 비싸요', zh: '太贵了' },
  { pt: 'muito barato', en: 'very cheap', es: 'muy barato', fr: 'tres pas cher', de: 'sehr billig', ja: 'とても安い', ko: '아주 싸요', zh: '很便宜' },

  // Help, Map & Gameplay
  { pt: 'onde fica', en: 'where is', es: 'donde esta', fr: 'ou est', de: 'wo ist', ja: 'どこですか', ko: '어디에 있어요', zh: '在哪里' },
  { pt: 'onde eu acho', en: 'where do i find', es: 'donde encuentro', fr: 'ou je trouve', de: 'wo finde ich', ja: 'どこで見つけられますか', ko: '어디서 찾나요', zh: '我在哪里可以找到' },
  { pt: 'onde captura', en: 'where to catch', es: 'donde se atrapa', fr: 'ou attraper', de: 'wo fangt man', ja: 'どこで捕まえますか', ko: '어디서 잡나요', zh: '在哪里捕捉' },
  { pt: 'como evolui', en: 'how does it evolve', es: 'como evoluciona', fr: 'comment evolue-t-il', de: 'wie entwickelt es sich', ja: 'どうやって進化しますか', ko: '어떻게 진화하나요', zh: '怎么进化' },
  { pt: 'como pega', en: 'how to get', es: 'como se consigue', fr: 'comment obtenir', de: 'wie bekommt man', ja: 'どうやって手に入れますか', ko: '어떻게 얻나요', zh: '怎么获得' },
  { pt: 'como funciona', en: 'how does it work', es: 'como funciona', fr: 'comment ca marche', de: 'wie funktioniert es', ja: 'どうやって動きますか', ko: '어떻게 작동하나요', zh: '这是怎么运作的' },
  { pt: 'onde upar', en: 'where to level up', es: 'donde subir de nivel', fr: 'ou monter de niveau', de: 'wo leveln', ja: 'どこでレベル上げしますか', ko: '어디서 레벨업 하나요', zh: '在哪里升级' },
  { pt: 'subir de nível', en: 'level up', es: 'subir de nivel', fr: 'monter de niveau', de: 'leveln', ja: 'レベルアップ', ko: '레벨 업', zh: '升级' },
  { pt: 'centro pokémon', en: 'pokémon center', es: 'centro pokémon', fr: 'centre pokémon', de: 'pokémon-center', ja: 'ポケモンセンター', ko: '포켓몬 센터', zh: '宝可梦中心' },
  { pt: 'preciso curar', en: 'need to heal', es: 'necesito curar', fr: 'besoin de soigner', de: 'muss heilen', ja: '回復が必要です', ko: '치료가 필요해요', zh: '需要治疗' },
  { pt: 'vara de pesca', en: 'fishing rod', es: 'cana de pescar', fr: 'canne a peche', de: 'angelrute', ja: 'つりざお', ko: '낚싯대', zh: '钓竿' },
  { pt: 'líder de ginásio', en: 'gym leader', es: 'lider de gimnasio', fr: "champion d'arene", de: 'arenaleiter', ja: 'ジムリーダー', ko: '체육관 관장', zh: '道馆馆主' },
  { pt: 'minério de ouro', en: 'gold ore', es: 'mineral de oro', fr: "minerai d'or", de: 'golíderz', ja: '金鉱石', ko: '금광석', zh: '金矿石' },
  { pt: 'diamante puro', en: 'pure diamond', es: 'diamante puro', fr: 'diamant pur', de: 'reiner diamant', ja: '純粋なダイヤ', ko: '순수 다이아몬드', zh: '纯钻石' },
  { pt: 'falta pouco', en: 'almost there', es: 'falta poco', fr: 'presque fini', de: 'fast geschafft', ja: 'もう少し', ko: '거의 다 왔어요', zh: '快好了' },

  // PvP & Battle
  { pt: 'alguém pvp', en: 'anyone for pvp', es: 'alguien para pvp', fr: "quelqu'un pour pvp", de: 'jemand fur pvp', ja: '誰かPvPしませんか', ko: 'PvP 하실 분', zh: '有人打PvP吗' },
  { pt: 'vamos batalhar', en: "let's battle", es: 'vamos a luchar', fr: 'combattons', de: 'lass uns kampfen', ja: 'バトルしよう', ko: '배틀하자', zh: '来对战吧' },
  { pt: 'bora lutar', en: "let's fight", es: 'vamos a pelear', fr: 'allons combattre', de: 'lass kampfen', ja: '戦おう', ko: '싸우자', zh: '来战斗吧' },
  { pt: 'bom jogo', en: 'good game', es: 'buen juego', fr: 'bon jeu', de: 'gutes spiel', ja: 'いい試合でした', ko: '좋은 게임이었어요', zh: '打得不错' },
  { pt: 'bela partida', en: 'nice match', es: 'buena partida', fr: 'beau match', de: 'schones spiel', ja: '素晴らしい試合', ko: '멋진 경기', zh: '精彩的比赛' },
  { pt: 'foi quase', en: 'that was close', es: 'estuvo cerca', fr: "c'etait juste", de: 'das war knapp', ja: '惜しかった', ko: '아슬아슬했어요', zh: '差一点' },
  { pt: 'quer revanche', en: 'want a rematch', es: 'quieres revancha', fr: 'tu veux une revanche', de: 'willst du eine revanche', ja: '再戦しますか', ko: '재대결 할래요', zh: '想再来一局吗' },
  { pt: 'entra na sala', en: 'join the room', es: 'entra en la sala', fr: 'rejoins la salle', de: 'komm in den raum', ja: 'ルームに入って', ko: '방에 들어오세요', zh: '加入房间' },
  { pt: 'código da sala', en: 'room code', es: 'codigo de la sala', fr: 'code de la salle', de: 'raumcode', ja: 'ルームコード', ko: '방 코드', zh: '房间代码' },
  { pt: 'time forte', en: 'strong team', es: 'equipo fuerte', fr: 'equipe forte', de: 'starkes team', ja: '強いチーム', ko: '강한 팀', zh: '强力队伍' },
  { pt: 'muita sorte', en: 'so lucky', es: 'mucha suerte', fr: 'tellement de chance', de: 'so viel gluck', ja: '超ラッキー', ko: '운이 좋네요', zh: '运气真好' },
  { pt: 'eu ganhei', en: 'i won', es: 'gane', fr: "j'ai gagne", de: 'ich habe gewonnen', ja: '勝ちました', ko: '이겼어요', zh: '我赢了' },
  { pt: 'eu perdi', en: 'i lost', es: 'perdi', fr: "j'ai perdu", de: 'ich habe verloren', ja: '負けました', ko: '졌어요', zh: '我输了' },
  { pt: 'golpe crítico', en: 'critical hit', es: 'golpe critico', fr: 'coup critique', de: 'volltreffer', ja: '急所に当たった', ko: '급소에 맞았다', zh: '击中要害' },
];

/**
 * Core token-level multilingual vocabulary + common inflections.
 */
const WORD_LEXICON: LexEntry[] = [
  // Pronouns & Subjects
  { pt: 'eu', en: 'i', es: 'yo', fr: 'je', de: 'ich' },
  { pt: 'você', en: 'you', es: 'tu', fr: 'tu', de: 'du' },
  { pt: 'vcs', en: 'you all', es: 'ustedes', fr: 'vous', de: 'ihr' },
  { pt: 'ele', en: 'he', es: 'el', fr: 'il', de: 'er' },
  { pt: 'ela', en: 'she', es: 'ella', fr: 'elle', de: 'sie' },
  { pt: 'nós', en: 'we', es: 'nosotros', fr: 'nous', de: 'wir' },
  { pt: 'eles', en: 'they', es: 'ellos', fr: 'ils', de: 'sie' },
  { pt: 'meu', en: 'my', es: 'mi', fr: 'mon', de: 'mein' },
  { pt: 'minha', en: 'my', es: 'mi', fr: 'ma', de: 'meine' },
  { pt: 'seu', en: 'your', es: 'tu', fr: 'ton', de: 'dein' },
  { pt: 'sua', en: 'your', es: 'tu', fr: 'ta', de: 'deine' },
  { pt: 'nosso', en: 'our', es: 'nuestro', fr: 'notre', de: 'unser' },
  { pt: 'isso', en: 'this', es: 'esto', fr: 'ca', de: 'das' },
  { pt: 'aquilo', en: 'that', es: 'eso', fr: 'cela', de: 'jenes' },
  { pt: 'alguém', en: 'someone', es: 'alguien', fr: "quelqu'un", de: 'jemand' },
  { pt: 'ninguém', en: 'nobody', es: 'nadie', fr: 'personne', de: 'niemand' },
  { pt: 'todo mundo', en: 'everyone', es: 'todos', fr: 'tout le monde', de: 'alle' },
  { pt: 'galera', en: 'guys', es: 'chicos', fr: 'les gars', de: 'leute' },
  { pt: 'pessoal', en: 'everyone', es: 'gente', fr: 'tout le monde', de: 'leute' },
  { pt: 'amigo', en: 'friend', es: 'amigo', fr: 'ami', de: 'freund' },
  { pt: 'amigos', en: 'friends', es: 'amigos', fr: 'amis', de: 'freunde' },

  // Question Words & Connectors
  { pt: 'oi', en: 'hi', es: 'hola', fr: 'salut', de: 'hallo', ja: 'やあ', ko: '안녕', zh: '嗨' },
  { pt: 'olá', en: 'hello', es: 'hola', fr: 'bonjour', de: 'hallo', ja: 'こんにちは', ko: '안녕하세요', zh: '你好' },
  { pt: 'eae', en: 'hey', es: 'hey', fr: 'salut', de: 'hey' },
  { pt: 'sim', en: 'yes', es: 'si', fr: 'oui', de: 'ja', ja: 'はい', ko: '네', zh: '是的' },
  { pt: 'não', en: 'no', es: 'no', fr: 'non', de: 'nein', ja: 'いいえ', ko: '아니요', zh: '不' },
  { pt: 'talvez', en: 'maybe', es: 'quizas', fr: 'peut-etre', de: 'vielleicht' },
  { pt: 'obrigado', en: 'thanks', es: 'gracias', fr: 'merci', de: 'danke', ja: 'ありがとう', ko: '고마워요', zh: '谢谢' },
  { pt: 'valeu', en: 'thanks', es: 'gracias', fr: 'merci', de: 'danke' },
  { pt: 'desculpa', en: 'sorry', es: 'lo siento', fr: 'desole', de: 'entschuldigung' },
  { pt: 'parabéns', en: 'congrats', es: 'felicidades', fr: 'felicitations', de: 'gluckwunsch' },
  { pt: 'onde', en: 'where', es: 'donde', fr: 'ou', de: 'wo' },
  { pt: 'quando', en: 'when', es: 'cuando', fr: 'quand', de: 'wann' },
  { pt: 'como', en: 'how', es: 'como', fr: 'comment', de: 'wie' },
  { pt: 'porque', en: 'because', es: 'porque', fr: 'parce que', de: 'weil' },
  { pt: 'quem', en: 'who', es: 'quien', fr: 'qui', de: 'wer' },
  { pt: 'qual', en: 'which', es: 'cual', fr: 'quel', de: 'welcher' },
  { pt: 'oque', en: 'what', es: 'que', fr: 'quoi', de: 'was' },
  { pt: 'que', en: 'that', es: 'que', fr: 'que', de: 'dass' },
  { pt: 'e', en: 'and', es: 'y', fr: 'et', de: 'und' },
  { pt: 'ou', en: 'or', es: 'o', fr: 'ou', de: 'oder' },
  { pt: 'mas', en: 'but', es: 'pero', fr: 'mais', de: 'aber' },
  { pt: 'com', en: 'with', es: 'con', fr: 'avec', de: 'mit' },
  { pt: 'sem', en: 'without', es: 'sin', fr: 'sans', de: 'ohne' },
  { pt: 'para', en: 'for', es: 'para', fr: 'pour', de: 'fur' },
  { pt: 'de', en: 'of', es: 'de', fr: 'de', de: 'von' },
  { pt: 'em', en: 'in', es: 'en', fr: 'dans', de: 'in' },
  { pt: 'ao', en: 'to', es: 'al', fr: 'au', de: 'zum' },
  { pt: 'por', en: 'by', es: 'por', fr: 'par', de: 'durch' },
  { pt: 'no', en: 'in the', es: 'en el', fr: 'dans le', de: 'im' },
  { pt: 'na', en: 'in the', es: 'en la', fr: 'dans la', de: 'in der' },
  { pt: 'aqui', en: 'here', es: 'aqui', fr: 'ici', de: 'hier' },
  { pt: 'lá', en: 'there', es: 'alla', fr: 'la-bas', de: 'dort' },
  { pt: 'agora', en: 'now', es: 'ahora', fr: 'maintenant', de: 'jetzt' },
  { pt: 'hoje', en: 'today', es: 'hoy', fr: "aujourd'hui", de: 'heute' },
  { pt: 'amanhã', en: 'tomorrow', es: 'manana', fr: 'demain', de: 'morgen' },
  { pt: 'logo', en: 'soon', es: 'pronto', fr: 'bientot', de: 'bald' },
  { pt: 'depois', en: 'later', es: 'despues', fr: 'apres', de: 'spater' },
  { pt: 'sempre', en: 'always', es: 'siempre', fr: 'toujours', de: 'immer' },
  { pt: 'nunca', en: 'never', es: 'nunca', fr: 'jamais', de: 'nie' },
  { pt: 'muito', en: 'very', es: 'muy', fr: 'tres', de: 'sehr' },
  { pt: 'pouco', en: 'little', es: 'poco', fr: 'peu', de: 'wenig' },
  { pt: 'mais', en: 'more', es: 'mas', fr: 'plus', de: 'mehr' },
  { pt: 'menos', en: 'less', es: 'menos', fr: 'moins', de: 'weniger' },
  { pt: 'só', en: 'only', es: 'solo', fr: 'seulement', de: 'nur' },
  { pt: 'também', en: 'also', es: 'tambien', fr: 'aussi', de: 'auch' },
  { pt: 'já', en: 'already', es: 'ya', fr: 'deja', de: 'schon' },
  { pt: 'ainda', en: 'still', es: 'todavia', fr: 'encore', de: 'noch' },
  { pt: 'tudo', en: 'everything', es: 'todo', fr: 'tout', de: 'alles' },
  { pt: 'nada', en: 'nothing', es: 'nada', fr: 'rien', de: 'nichts' },

  // Common Verbs
  { pt: 'sou', en: 'am', es: 'soy', fr: 'suis', de: 'bin' },
  { pt: 'estou', en: 'am', es: 'estoy', fr: 'suis', de: 'bin' },
  { pt: 'é', en: 'is', es: 'es', fr: 'est', de: 'ist' },
  { pt: 'está', en: 'is', es: 'esta', fr: 'est', de: 'ist' },
  { pt: 'são', en: 'are', es: 'son', fr: 'sont', de: 'sind' },
  { pt: 'estão', en: 'are', es: 'estan', fr: 'sont', de: 'sind' },
  { pt: 'tenho', en: 'have', es: 'tengo', fr: 'ai', de: 'habe' },
  { pt: 'tem', en: 'has', es: 'tiene', fr: 'a', de: 'hat' },
  { pt: 'quero', en: 'want', es: 'quiero', fr: 'veux', de: 'will' },
  { pt: 'quer', en: 'wants', es: 'quiere', fr: 'veut', de: 'will' },
  { pt: 'preciso', en: 'need', es: 'necesito', fr: 'ai besoin', de: 'brauche' },
  { pt: 'precisa', en: 'needs', es: 'necesita', fr: 'a besoin', de: 'braucht' },
  { pt: 'posso', en: 'can', es: 'puedo', fr: 'peux', de: 'kann' },
  { pt: 'pode', en: 'can', es: 'puede', fr: 'peut', de: 'kann' },
  { pt: 'vou', en: 'going', es: 'voy', fr: 'vais', de: 'gehe' },
  { pt: 'vamos', en: "let's", es: 'vamos', fr: 'allons', de: 'lass uns' },
  { pt: 'bora', en: "let's", es: 'vamos', fr: 'allons-y', de: "auf geht's" },
  { pt: 'vem', en: 'come', es: 'ven', fr: 'viens', de: 'komm' },
  { pt: 'ir', en: 'go', es: 'ir', fr: 'aller', de: 'gehen' },
  { pt: 'ver', en: 'see', es: 'ver', fr: 'voir', de: 'sehen' },
  { pt: 'olha', en: 'look', es: 'mira', fr: 'regarde', de: 'schau' },
  { pt: 'achar', en: 'find', es: 'encontrar', fr: 'trouver', de: 'finden' },
  { pt: 'achei', en: 'found', es: 'encontre', fr: "j'ai trouve", de: 'gefunden' },
  { pt: 'pegar', en: 'get', es: 'conseguir', fr: 'obtenir', de: 'bekommen' },
  { pt: 'peguei', en: 'got', es: 'consegui', fr: "j'ai eu", de: 'bekommen' },
  { pt: 'dar', en: 'give', es: 'dar', fr: 'donner', de: 'geben' },
  { pt: 'mandar', en: 'send', es: 'enviar', fr: 'envoyer', de: 'senden' },
  { pt: 'convidar', en: 'invite', es: 'invitar', fr: 'inviter', de: 'einladen' },
  { pt: 'ajudar', en: 'help', es: 'ayudar', fr: 'aider', de: 'helfen' },
  { pt: 'ajuda', en: 'help', es: 'ayuda', fr: 'aide', de: 'hilfe' },
  { pt: 'espera', en: 'wait', es: 'espera', fr: 'attends', de: 'warte' },
  { pt: 'esperar', en: 'wait', es: 'esperar', fr: 'attendre', de: 'warten' },
  { pt: 'entrar', en: 'join', es: 'entrar', fr: 'rejoindre', de: 'beitreten' },
  { pt: 'sair', en: 'leave', es: 'salir', fr: 'partir', de: 'verlassen' },
  { pt: 'jogar', en: 'play', es: 'jugar', fr: 'jouer', de: 'spielen' },
  { pt: 'testar', en: 'test', es: 'probar', fr: 'tester', de: 'testen' },
  { pt: 'compro', en: 'buy', es: 'compro', fr: 'achete', de: 'kaufe' },
  { pt: 'comprar', en: 'buy', es: 'comprar', fr: 'acheter', de: 'kaufen' },
  { pt: 'vendo', en: 'sell', es: 'vendo', fr: 'vends', de: 'verkaufe' },
  { pt: 'vender', en: 'sell', es: 'vender', fr: 'vendre', de: 'verkaufen' },
  { pt: 'troco', en: 'trade', es: 'intercambio', fr: 'echange', de: 'tausche' },
  { pt: 'trocar', en: 'trade', es: 'intercambiar', fr: 'echanger', de: 'tauschen' },
  { pt: 'aceito', en: 'accept', es: 'acepto', fr: 'accepte', de: 'akzeptiere' },
  { pt: 'aceita', en: 'accept', es: 'acepta', fr: 'accepte', de: 'akzeptiert' },
  { pt: 'batalhar', en: 'battle', es: 'luchar', fr: 'combattre', de: 'kampfen' },
  { pt: 'lutar', en: 'fight', es: 'pelear', fr: 'combattre', de: 'kampfen' },
  { pt: 'ganhei', en: 'won', es: 'gane', fr: 'gagne', de: 'gewonnen' },
  { pt: 'ganhar', en: 'win', es: 'ganar', fr: 'gagner', de: 'gewinnen' },
  { pt: 'perdi', en: 'lost', es: 'perdi', fr: 'perdu', de: 'verloren' },
  { pt: 'perder', en: 'lose', es: 'perder', fr: 'perdre', de: 'verlieren' },
  { pt: 'capturar', en: 'catch', es: 'atrapar', fr: 'attraper', de: 'fangen' },
  { pt: 'capturei', en: 'caught', es: 'atrape', fr: 'attrape', de: 'gefangen' },
  { pt: 'evoluir', en: 'evolve', es: 'evolucionar', fr: 'evoluer', de: 'entwickeln' },
  { pt: 'curar', en: 'heal', es: 'curar', fr: 'soigner', de: 'heilen' },
  { pt: 'minerar', en: 'mine', es: 'minar', fr: 'miner', de: 'abbauen' },
  { pt: 'pescar', en: 'fish', es: 'pescar', fr: 'pecher', de: 'angeln' },
  { pt: 'treinar', en: 'train', es: 'entrenar', fr: 'entrainer', de: 'trainieren' },
  { pt: 'gosto', en: 'like', es: 'gusta', fr: 'aime', de: 'mag' },
  { pt: 'amo', en: 'love', es: 'amo', fr: 'adore', de: 'liebe' },
  { pt: 'sei', en: 'know', es: 'se', fr: 'sais', de: 'weiss' },
  { pt: 'acho', en: 'think', es: 'creo', fr: 'pense', de: 'denke' },
  { pt: 'pronto', en: 'ready', es: 'listo', fr: 'pret', de: 'bereit' },
  { pt: 'fechado', en: 'deal', es: 'trato hecho', fr: 'marche conclu', de: 'abgemacht' },

  // Adjectives & Nouns
  { pt: 'bom', en: 'good', es: 'bueno', fr: 'bon', de: 'gut' },
  { pt: 'boa', en: 'good', es: 'buena', fr: 'bonne', de: 'gut' },
  { pt: 'ótimo', en: 'great', es: 'genial', fr: 'super', de: 'super' },
  { pt: 'ruim', en: 'bad', es: 'malo', fr: 'mauvais', de: 'schlecht' },
  { pt: 'forte', en: 'strong', es: 'fuerte', fr: 'fort', de: 'stark' },
  { pt: 'fraco', en: 'weak', es: 'debil', fr: 'faible', de: 'schwach' },
  { pt: 'rápido', en: 'fast', es: 'rapido', fr: 'rapide', de: 'schnell' },
  { pt: 'lento', en: 'slow', es: 'lento', fr: 'lent', de: 'langsam' },
  { pt: 'novo', en: 'new', es: 'nuevo', fr: 'nouveau', de: 'neu' },
  { pt: 'velho', en: 'old', es: 'viejo', fr: 'vieux', de: 'alt' },
  { pt: 'grande', en: 'big', es: 'grande', fr: 'grand', de: 'gross' },
  { pt: 'pequeno', en: 'small', es: 'pequeno', fr: 'petit', de: 'klein' },
  { pt: 'melhor', en: 'best', es: 'mejor', fr: 'meilleur', de: 'beste' },
  { pt: 'pior', en: 'worst', es: 'peor', fr: 'pire', de: 'schlechteste' },
  { pt: 'fácil', en: 'easy', es: 'facil', fr: 'facile', de: 'einfach' },
  { pt: 'difícil', en: 'hard', es: 'dificil', fr: 'difficile', de: 'schwer' },
  { pt: 'raro', en: 'rare', es: 'raro', fr: 'rare', de: 'selten' },
  { pt: 'lendário', en: 'legendary', es: 'legendario', fr: 'legendaire', de: 'legendar' },
  { pt: 'perfeito', en: 'perfect', es: 'perfecto', fr: 'parfait', de: 'perfekt' },
  { pt: 'incrível', en: 'amazing', es: 'increible', fr: 'incroyable', de: 'unglaublich' },
  { pt: 'divertido', en: 'fun', es: 'divertido', fr: 'amusant', de: 'lustig' },
  { pt: 'sorte', en: 'luck', es: 'suerte', fr: 'chance', de: 'gluck' },
  { pt: 'caro', en: 'expensive', es: 'caro', fr: 'cher', de: 'teuer' },
  { pt: 'barato', en: 'cheap', es: 'barato', fr: 'pas cher', de: 'billig' },

  // Game Nouns
  { pt: 'jogo', en: 'game', es: 'juego', fr: 'jeu', de: 'spiel' },
  { pt: 'servidor', en: 'server', es: 'servidor', fr: 'serveur', de: 'server' },
  { pt: 'conta', en: 'account', es: 'cuenta', fr: 'compte', de: 'konto' },
  { pt: 'canal', en: 'channel', es: 'canal', fr: 'canal', de: 'kanal' },
  { pt: 'time', en: 'team', es: 'equipo', fr: 'equipe', de: 'team' },
  { pt: 'equipe', en: 'party', es: 'equipo', fr: 'equipe', de: 'team' },
  { pt: 'nível', en: 'level', es: 'nivel', fr: 'niveau', de: 'level' },
  { pt: 'dinheiro', en: 'money', es: 'dinero', fr: 'argent', de: 'geld' },
  { pt: 'moedas', en: 'coins', es: 'monedas', fr: 'pieces', de: 'munzen' },
  { pt: 'gemas', en: 'gems', es: 'gemas', fr: 'gemmes', de: 'edelsteine' },
  { pt: 'pedra', en: 'stone', es: 'piedra', fr: 'pierre', de: 'stein' },
  { pt: 'ouro', en: 'gold', es: 'oro', fr: 'or', de: 'gold' },
  { pt: 'diamante', en: 'diamond', es: 'diamante', fr: 'diamant', de: 'diamant' },
  { pt: 'ferro', en: 'iron', es: 'hierro', fr: 'fer', de: 'eisen' },
  { pt: 'água', en: 'water', es: 'agua', fr: 'eau', de: 'wasser' },
  { pt: 'fogo', en: 'fire', es: 'fuego', fr: 'feu', de: 'feuer' },
  { pt: 'grama', en: 'grass', es: 'planta', fr: 'plante', de: 'pflanze' },
  { pt: 'elétrico', en: 'electric', es: 'electrico', fr: 'electrique', de: 'elektro' },
  { pt: 'dragão', en: 'dragon', es: 'dragon', fr: 'dragon', de: 'drache' },
  { pt: 'gelo', en: 'ice', es: 'hielo', fr: 'glace', de: 'eis' },
  { pt: 'fantasma', en: 'ghost', es: 'fantasma', fr: 'spectre', de: 'geist' },
  { pt: 'fada', en: 'fairy', es: 'hada', fr: 'fee', de: 'fee' },
  { pt: 'mercado', en: 'market', es: 'mercado', fr: 'marche', de: 'markt' },
  { pt: 'loja', en: 'shop', es: 'tienda', fr: 'boutique', de: 'laden' },
  { pt: 'mochila', en: 'bag', es: 'mochila', fr: 'sac', de: 'tasche' },
  { pt: 'mapa', en: 'map', es: 'mapa', fr: 'carte', de: 'karte' },
  { pt: 'rota', en: 'route', es: 'ruta', fr: 'route', de: 'route' },
  { pt: 'cidade', en: 'city', es: 'ciudad', fr: 'ville', de: 'stadt' },
  { pt: 'ginásio', en: 'gym', es: 'gimnasio', fr: 'arene', de: 'arena' },
  { pt: 'insígnia', en: 'badge', es: 'medalla', fr: 'badge', de: 'orden' },
  { pt: 'insígnias', en: 'badges', es: 'medallas', fr: 'badges', de: 'orden' },
  { pt: 'golpe', en: 'move', es: 'movimiento', fr: 'attaque', de: 'attacke' },
  { pt: 'golpes', en: 'moves', es: 'movimientos', fr: 'attaques', de: 'attacken' },
  { pt: 'habilidade', en: 'ability', es: 'habilidad', fr: 'talent', de: 'fahigkeit' },
  { pt: 'natureza', en: 'nature', es: 'naturaleza', fr: 'nature', de: 'wesen' },
  { pt: 'batalha', en: 'battle', es: 'batalla', fr: 'combat', de: 'kampf' },
  { pt: 'partida', en: 'match', es: 'partida', fr: 'match', de: 'spiel' },
  { pt: 'sala', en: 'room', es: 'sala', fr: 'salle', de: 'raum' },
  { pt: 'código', en: 'code', es: 'codigo', fr: 'code', de: 'code' },
  { pt: 'torneio', en: 'tournament', es: 'torneo', fr: 'tournoi', de: 'turnier' },
  { pt: 'horda', en: 'horde', es: 'horda', fr: 'horde', de: 'horde' },
  { pt: 'evento', en: 'event', es: 'evento', fr: 'evenement', de: 'event' },
  { pt: 'missão', en: 'quest', es: 'mision', fr: 'quete', de: 'quest' },
  { pt: 'treinador', en: 'trainer', es: 'entrenador', fr: 'dresseur', de: 'trainer' },
  { pt: 'jogador', en: 'player', es: 'jugador', fr: 'joueur', de: 'spieler' },
  { pt: 'oponente', en: 'opponent', es: 'oponente', fr: 'adversaire', de: 'gegner' },
  { pt: 'preço', en: 'price', es: 'precio', fr: 'prix', de: 'preis' },
  { pt: 'oferta', en: 'offer', es: 'oferta', fr: 'offre', de: 'angebot' },
  { pt: 'item', en: 'item', es: 'objeto', fr: 'objet', de: 'item' },
  { pt: 'itens', en: 'items', es: 'objetos', fr: 'objets', de: 'items' },
  { pt: 'dica', en: 'tip', es: 'consejo', fr: 'astuce', de: 'tipp' },
  { pt: 'dúvida', en: 'question', es: 'duda', fr: 'question', de: 'frage' },
  { pt: 'erro', en: 'error', es: 'error', fr: 'erreur', de: 'fehler' },
  { pt: 'revanche', en: 'rematch', es: 'revancha', fr: 'revanche', de: 'revanche' },
  { pt: 'troca', en: 'trade', es: 'intercambio', fr: 'echange', de: 'tausch' },
];

// Additional English/Spanish/French/German common inflections mapped to a canonical lexicon form
const ALIAS_NORMALIZATIONS: Record<string, Record<string, string>> = {
  en: {
    "i'm": 'i am',
    "don't": 'do not',
    "can't": 'can not',
    "won't": 'will not',
    "let's": "let's",
    "what's": 'what is',
    "where's": 'where is',
    thanks: 'thanks',
    thank: 'thanks',
    thx: 'thanks',
    pls: 'please',
    plz: 'please',
    u: 'you',
    ur: 'your',
    r: 'are',
    buying: 'buy',
    selling: 'sell',
    trading: 'trade',
    looking: 'looking',
    battling: 'battle',
    fighting: 'fight',
    helping: 'help',
    catching: 'catch',
    evolving: 'evolve',
    wanting: 'want',
    needing: 'need',
    getting: 'get',
    finding: 'find',
    mining: 'mine',
    fishing: 'fish',
    playing: 'play',
    testing: 'test',
    joining: 'join',
    waiting: 'wait',
    hi: 'hi',
    hey: 'hey',
    hello: 'hello',
    bro: 'friend',
    dude: 'friend',
    mates: 'friends',
  },
  pt: {
    vc: 'você',
    voce: 'você',
    tb: 'também',
    tbm: 'também',
    pq: 'porque',
    pfv: 'por favor',
    obg: 'obrigado',
    vlw: 'valeu',
    blz: 'beleza',
    flw: 'falou',
    tmj: 'tamo junto',
    q: 'que',
    eh: 'é',
    ta: 'está',
    to: 'estou',
    tô: 'estou',
    tá: 'está',
    nao: 'não',
    vo: 'vou',
    querendo: 'quero',
    comprando: 'compro',
    vendendo: 'vendo',
    trocando: 'troco',
    batalhando: 'batalhar',
    lutando: 'lutar',
    ajudando: 'ajudar',
    pegando: 'pegar',
    evoluindo: 'evoluir',
    minerando: 'minerar',
    pescando: 'pescar',
    jogando: 'jogar',
    testando: 'testar',
    mano: 'amigo',
    cara: 'amigo',
  },
  es: {
    hola: 'hola',
    gracias: 'gracias',
    necesito: 'necesito',
    buscando: 'estoy buscando',
    comprando: 'compro',
    vendiendo: 'vendo',
    intercambiando: 'intercambio',
    donde: 'donde',
    quien: 'quien',
    tengo: 'tengo',
    quiero: 'quiero',
  },
  fr: {
    salut: 'salut',
    bonjour: 'bonjour',
    merci: 'merci',
    besoin: 'ai besoin',
    achete: 'achete',
    vends: 'vends',
    echange: 'echange',
  },
  de: {
    hallo: 'hallo',
    danke: 'danke',
    bitte: 'bitte',
    suche: 'ich suche',
    kaufe: 'kaufe',
    verkaufe: 'verkaufe',
    tausche: 'tausche',
  },
};

const CORE_LANGS: CoreLang[] = ['pt', 'en', 'es', 'fr', 'de'];

const STOPWORDS: Record<CoreLang, Set<string>> = {
  pt: new Set(['oi', 'ola', 'voce', 'vc', 'voces', 'vcs', 'nao', 'sim', 'eu', 'meu', 'minha', 'seu', 'sua', 'alguem', 'onde', 'como', 'quero', 'tenho', 'preciso', 'compro', 'vendo', 'troco', 'para', 'com', 'isso', 'aqui', 'agora', 'muito', 'obrigado', 'valeu', 'bora', 'vamos', 'tamo', 'galera', 'pessoal', 'esta', 'estou', 'fica', 'evolui', 'pega']),
  en: new Set(['hi', 'hello', 'hey', 'you', 'your', 'the', 'is', 'are', 'am', 'i', 'we', 'they', 'this', 'that', 'anyone', 'where', 'how', 'want', 'need', 'have', 'buy', 'buying', 'sell', 'selling', 'trade', 'trading', 'for', 'with', 'here', 'now', 'very', 'thanks', 'thank', 'please', 'lets', "let's", 'battle', 'good', 'game', 'looking']),
  es: new Set(['hola', 'yo', 'tu', 'ustedes', 'no', 'si', 'mi', 'alguien', 'donde', 'como', 'quiero', 'tengo', 'necesito', 'compro', 'vendo', 'intercambio', 'para', 'con', 'esto', 'aqui', 'ahora', 'muy', 'gracias', 'vamos', 'buen', 'juego', 'puedes', 'esta', 'estoy']),
  fr: new Set(['salut', 'bonjour', 'je', 'tu', 'vous', 'non', 'oui', 'mon', 'ma', 'quelquun', "quelqu'un", 'ou', 'comment', 'veux', 'ai', 'besoin', 'achete', 'vends', 'echange', 'pour', 'avec', 'ici', 'maintenant', 'tres', 'merci', 'allons', 'bon', 'jeu']),
  de: new Set(['hallo', 'ich', 'du', 'ihr', 'nein', 'ja', 'mein', 'meine', 'jemand', 'wo', 'wie', 'will', 'habe', 'brauche', 'kaufe', 'verkaufe', 'tausche', 'fur', 'mit', 'hier', 'jetzt', 'sehr', 'danke', 'bitte', 'gutes', 'spiel']),
};

// Build lookup maps per source language
const phraseByLang = new Map<BuiltInChatLang, Array<{ key: string; entry: LexEntry }>>();
const wordByLang = new Map<BuiltInChatLang, Map<string, LexEntry>>();

for (const lang of ['pt', 'en', 'es', 'fr', 'de', 'ja', 'ko', 'zh'] as BuiltInChatLang[]) {
  const plist: Array<{ key: string; entry: LexEntry }> = [];
  for (const entry of PHRASES) {
    const val = entry[lang];
    if (!val) continue;
    plist.push({ key: normalizeLookup(val), entry });
  }
  plist.sort((a, b) => b.key.length - a.key.length);
  phraseByLang.set(lang, plist);

  const wmap = new Map<string, LexEntry>();
  for (const entry of WORD_LEXICON) {
    const val = entry[lang];
    if (!val) continue;
    const norm = normalizeLookup(val);
    if (!wmap.has(norm)) {
      wmap.set(norm, entry);
    }
  }
  wordByLang.set(lang, wmap);
}

export function detectBuiltInLanguage(text: string): BuiltInChatLang {
  const trimmed = text.trim();
  if (!trimmed) return 'pt';

  // Script detection first
  if (/[\u3040-\u30ff]/.test(trimmed)) return 'ja';
  if (/[\uac00-\ud7af\u1100-\u11ff]/.test(trimmed)) return 'ko';
  if (/[\u4e00-\u9fff]/.test(trimmed)) return 'zh';

  // Diacritics hints
  if (/[ãõçê]/i.test(trimmed)) return 'pt';
  if (/[ñ¿¡]/i.test(trimmed)) return 'es';
  if (/[ßäöü]/i.test(trimmed)) return 'de';
  if (/[àèùœ]/i.test(trimmed)) return 'fr';

  const words = normalizeLookup(trimmed)
    .split(/[^a-z0-9']+/)
    .filter(Boolean);

  const scores: Record<CoreLang, number> = { pt: 0, en: 0, es: 0, fr: 0, de: 0 };
  for (const w of words) {
    for (const lang of CORE_LANGS) {
      if (STOPWORDS[lang].has(w)) scores[lang] += 2;
      if (wordByLang.get(lang)?.has(w)) scores[lang] += 1;
    }
  }

  let bestLang: CoreLang = 'en';
  let bestScore = -1;
  for (const lang of CORE_LANGS) {
    if (scores[lang] > bestScore) {
      bestScore = scores[lang];
      bestLang = lang;
    }
  }

  // If no strong vocabulary hit at all, default gracefully to English if ASCII, otherwise Portuguese
  if (bestScore <= 0) {
    return /[áéíóúâ]/i.test(trimmed) ? 'pt' : 'en';
  }
  return bestLang;
}

function getEntryValue(entry: LexEntry, targetLang: BuiltInChatLang): string {
  return (entry[targetLang] || entry.en || entry.pt).trim();
}

function preserveCase(sourceSample: string, translated: string): string {
  if (!sourceSample || !translated) return translated;
  if (sourceSample[0] === sourceSample[0].toUpperCase() && sourceSample[0] !== sourceSample[0].toLowerCase()) {
    return translated[0].toUpperCase() + translated.slice(1);
  }
  return translated;
}

export function translateWithBuiltInEngine(
  rawText: string,
  targetLang: BuiltInChatLang
): LocalTranslationResult {
  const clean = rawText.trim().slice(0, 280);
  if (!clean || isTrivialBuiltInText(clean)) {
    return {
      original: rawText,
      translated: rawText,
      detectedLang: targetLang.toUpperCase(),
      sameLanguage: true,
    };
  }

  const detected = detectBuiltInLanguage(clean);
  if (detected === targetLang) {
    return {
      original: clean,
      translated: clean,
      detectedLang: detected.toUpperCase(),
      sameLanguage: true,
    };
  }

  // 1. Protect URLs, @mentions, numbers/stats (e.g. 6IV, Nv.100, 1/100)
  const placeholíders: string[] = [];
  const protect = (val: string) => {
    const token = `__TOK${placeholíders.length}__`;
    placeholíders.push(val);
    return token;
  };

  let working = clean.replace(/https?:\/\/\S+|@[a-zA-Z0-9_.-]+/g, protect);

  // 2. For CJK source phrases, apply direct substring replacements first
  if (detected === 'ja' || detected === 'ko' || detected === 'zh') {
    const cjkPhrases = phraseByLang.get(detected) || [];
    for (const { key, entry } of cjkPhrases) {
      if (working.includes(key)) {
        working = working.split(key).join(` ${getEntryValue(entry, targetLang)} `);
      }
    }
    const cjkWords = wordByLang.get(detected);
    if (cjkWords) {
      for (const [k, entry] of cjkWords.entries()) {
        if (working.includes(k)) {
          working = working.split(k).join(` ${getEntryValue(entry, targetLang)} `);
        }
      }
    }
    working = working.replace(/__TOK(\d+)__/g, (_, i) => placeholíders[Number(i)] || '').replace(/\s+/g, ' ').trim();
    const changed = normalizeLookup(working) !== normalizeLookup(clean);
    return {
      original: clean,
      translated: changed ? preserveCase(clean, working) : clean,
      detectedLang: detected.toUpperCase(),
      sameLanguage: !changed,
    };
  }

  // 3. Apply source slang/contraction normalization before phrase matching
  const aliases = ALIAS_NORMALIZATIONS[detected] || {};
  const tokensRaw = working.split(/(\s+)/);
  working = tokensRaw
    .map((part) => {
      if (/^\s+$/.test(part)) return part;
      const m = part.match(/^([^a-zA-Z0-9À-ÿ']*)([a-zA-Z0-9À-ÿ']+)([^a-zA-Z0-9À-ÿ']*)$/);
      if (!m) return part;
      const [, pre, core, post] = m;
      const norm = normalizeLookup(core);
      const repl = aliases[norm];
      return repl ? `${pre}${repl}${post}` : part;
    })
    .join('');

  // 4. Phrase-level matching (longest-first, accent-insensitive)
  const srcPhrases = phraseByLang.get(detected) || [];
  const normWorking = normalizeLookup(working);
  let resultText = working;

  for (const { key, entry } of srcPhrases) {
    if (!normWorking.includes(key)) continue;
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const flexPattern = escaped
      .replace(/a/g, '[aáàâãä]')
      .replace(/e/g, '[eéèêë]')
      .replace(/i/g, '[iíìîï]')
      .replace(/o/g, '[oóòôõö]')
      .replace(/u/g, '[uúùûü]')
      .replace(/c/g, '[cç]')
      .replace(/n/g, '[nñ]')
      .replace(/\s+/g, '\\s+');
    const regex = new RegExp(`(^|[^a-zA-ZÀ-ÿ0-9_])${flexPattern}(?=[^a-zA-ZÀ-ÿ0-9_]|$)`, 'gi');
    const targetPhrase = getEntryValue(entry, targetLang);
    const phrIdx = placeholíders.length;
    let matchedAny = false;
    resultText = resultText.replace(regex, (_full, pre) => {
      matchedAny = true;
      return `${pre}__PHR${phrIdx}__`;
    });
    if (matchedAny) {
      placeholíders.push(targetPhrase);
    }
  }

  // 5. Word-by-word lookup for remaining untranslated words
  const srcWords = wordByLang.get(detected);
  if (srcWords) {
    const parts = resultText.split(/(\s+)/);
    resultText = parts
      .map((part) => {
        if (/^\s+$/.test(part) || /__(?:TOK|PHR)\d+__/.test(part)) return part;
        const m = part.match(/^([^a-zA-Z0-9À-ÿ']*)([a-zA-Z0-9À-ÿ']+)([^a-zA-Z0-9À-ÿ']*)$/);
        if (!m) return part;
        const [, pre, core, post] = m;
        const norm = normalizeLookup(core);
        const entry = srcWords.get(norm);
        if (!entry) return part;
        const translatedWord = preserveCase(core, getEntryValue(entry, targetLang));
        return `${pre}${translatedWord}${post}`;
      })
      .join('');
  }

  // 6. Restore protected tokens & translated phrases
  resultText = resultText
    .replace(/__(?:TOK|PHR)(\d+)__/g, (_, i) => placeholíders[Number(i)] || '')
    .replace(/\s+([?!.,;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  resultText = preserveCase(clean, resultText);
  const unchanged = normalizeLookup(resultText) === normalizeLookup(clean);

  return {
    original: clean,
    translated: unchanged ? clean : resultText,
    detectedLang: detected.toUpperCase(),
    sameLanguage: unchanged,
  };
}

export function translateBatchWithBuiltInEngine(
  texts: string[],
  targetLang: BuiltInChatLang
): LocalTranslationResult[] {
  return texts.map((text) => translateWithBuiltInEngine(text, targetLang));
}
