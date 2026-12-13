import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, Search, X } from 'lucide-react';
import { sound } from '../utils/audio';
import { useUiLanguage } from '../utils/i18n';

interface GuideSection {
  id: string;
  icon: string;
  title: string;
  titleEn: string;
  points: string[];
}

const SECTIONS: GuideSection[] = [
  {
    id: 'start',
    icon: '🚀',
    title: '1. Começando a aventura',
    titleEn: '1. Starting out',
    points: [
      'Conta: entre com Google ou e-mail/senha pra salvar na nuvem automaticamente; o modo convidado/teste offline não salva na nuvem.',
      'Crie seu treinador na tela inicial (nome e visual ficam iguais nos mapas dos outros jogadores online).',
      'Você nasce em Pallet Town. NÃO entre na grama alta sem Pokémon: vá ao Laboratório do Prof. Carvalho (prédio dourado à direita) e escolha seu inicial de Kanto — Bulbasaur, Charmander, Squirtle ou Pikachu (Nv. 5).',
      'Primeiros passos: pegue as Poké Balls iniciais, explore a Rota 1, chegue a Viridian e siga para Pewter — é lá que fica o 1º ginásio (Brock, Pedra).',
      'Controles PC: WASD/setas andam, Espaço/E interage, Shift corre, B é a bicicleta, F pesca. No celular: joystick/D-pad na tela e botões grandes de toque.',
      'Save: automático na nuvem pra quem logou. Perdeu a conexão? O checkpoint local continua o jogo depois.',
    ],
  },
  {
    id: 'regions',
    icon: '🗺️',
    title: '2. Jornada pelas 7 regiões (walkthrough)',
    titleEn: '2. Journey through all 7 regions',
    points: [
      'Ordem da história: Kanto → Johto → Hoenn → Sinnoh → Unova → Kalos → Alola (+ Ilhas Sevii a partir de Kanto).',
      'Cada portal de região nova pede as insígnias da região anterior: Kanto completa (Terra) abre Johto; Neblina (Johto) abre Hoenn; Chuva (Hoenn) abre Sinnoh; Farol (Sinnoh) abre Unova; Lenda (Unova) abre Kalos; Psíquica (Kalos) abre Alola.',
      'O gate só trava o AVANÇO: depois de liberada, você volta pra região anterior quando quiser (sem soft-lock).',
      'Em cada região há um professor com iniciais pra escolher (1 por região, Nv. 5): Elm (152-154), Birch (252/255/258), Rowan (387/390/393), Juniper (495/498/501), Sycamore (650/653/656) e Kukui (722/725/728).',
      'Viagem rápida: trens (Magnet Train de Saffron, estações de Mauville/Chimney/Snowpoint/Nimbasa), navios (Vermilion, Olivine, Slateport, Castelia) e o teletransporte de evento nos Centros. Fale com o NPC de viagem junto ao prédio certo.',
      'Mapa (Fly): toque no ícone de mapa pra voar para cidades visitadas e ver, separado por método, os Pokémon de grama, surf e pesca de cada área.',
    ],
  },
  {
    id: 'gyms',
    icon: '🏅',
    title: '3. Ginásios, insígnias e a Liga',
    titleEn: '3. Gyms, badges and the League',
    points: [
      'Kanto: Brock (Pewter), Misty (Cerulean), Lt. Surge (Vermilion), Erika (Celadon), Koga (Fuchsia), Sabrina (Saffron), Blaine (Cinnabar), Giovanni (Viridian).',
      'Johto: Falkner (Violet), Bugsy (Azalea), Whitney (Goldenrod), Morty (Ecruteak), Jasmine (Olivine), Chuck (Cianwood), Pryce (Mahogany), Clair (Blackthorn).',
      'Hoenn: Roxanne (Rustboro), Brawly (Dewford), Wattson (Mauville), Flannery (Lavaridge), Norman (Petalburg), Winona (Fortree), Tate & Liza (Mossdeep), Wallace (Sootopolis).',
      'Sinnoh: Roark (Oreburgh), Gardenia (Eterna), Maylene (Veilstone), Crasher Wake (Pastoria), Fantina (Hearthome), Byron (Canalave), Candice (Snowpoint), Volkner (Sunyshore).',
      'Unova: Cilan (Striaton), Lenora (Nacrene), Burgh (Castelia), Elesa (Nimbasa), Clay (Driftveil), Skyla (Mistralton), Brycen (Icirrus), Iris (Opelucid).',
      'Kalos: Viola (Santalune), Grant (Cyllage), Korrina (Shalour — libera Mega Evolução), Ramos (Coumarine), Clemont (Lumiose), Valerie (Laverre), Olympia (Anistar), Wulfric (Snowbelle).',
      'Alola não tem ginásios: são os Trials (Ilima, Lana, Mallow, Kiawe, Sophocles, Acerola, Mina), os Grandes Trials dos Kahunas (Hala, Olivia, Nanu, Hapu) e a Liga no Monte Lanakila contra o Professor Kukui.',
      'Com as 8 insígnias (ou trials completos) de uma região, desafie a Elite Four e o Campeão no prédio da Liga da região. Treinadores de rota (“!”) travam no olhar: passe lateral ou vença pra ganhar EXP e dinheiro.',
    ],
  },
  {
    id: 'hm',
    icon: '🧭',
    title: '4. HMs, bicicleta, surf e mergulho',
    titleEn: '4. HMs, bike, surf and dive',
    points: [
      'Regra canônica: pra usar HM no mapa você precisa do DISCO (hm01-hm08 na mochila) E de um Pokémon vivo da equipe que saiba o golpe.',
      'HM01 Cut libera com 2 insígnias (Corta arbusto); HM05 Flash com 1 (ilumina caverna escura); HM03 Surf com Cascata/2 insígnias; HM02 Fly com 3 (voa pra cidades visitadas); HM04 Strength com 5 (empurra pedras-bloco); HM06 Rock Smash com 6 (quebra pedras frágeis); HM07 Waterfall com 7 (sobe cachoeiras); HM08 Dive com 8 (mergulha nos pontos de água profunda das Rotas 124/125 de Hoenn).',
      'Discos: insígnias/quests liberam a compra/posse do disco — confira a descrição de cada insígnia no menu de medalhas e fale com o NPC da cidade do ginásio.',
      'Bicicleta: item Bicycle (liberada cedo, com a Pedra) — ande bem mais rápido fora de interiores. Prancha de Surf: alternativa legado ao HM03 Surf.',
      'Ensinar golpe de HM: no resumo do Pokémon (Team PC), use a opção de ensinar golpe/move tutor ou suba o golpe pela tela de level-up/move relearner com NPCs específicos nas cidades.',
    ],
  },
  {
    id: 'catch',
    icon: '🎣',
    title: '5. Capturar e caçar (grama, surf e pesca)',
    titleEn: '5. Catching and hunting',
    points: [
      'Cada área tem pools separadas: grama alta (encontros a pé), água (surf) e pesca (mesma pool de água, nível muda com a vara). Veja as 3 listas no Mapa/Fly da zona.',
      'Interiores/cavernas escuras têm encontros de piso (pisar anda, pode vir Pokémon). Repel afasta selvagens fracos por passos — compre no Mart.',
      'Bolas certas rendem MUITO: Quick Ball (1º turno), Dusk Ball (noite), Dive Ball (água), Net Ball (Água/Inseto), Timer Ball (cresce por turno), Repeat Ball (espécie já registrada), Nest Ball (nível baixo), Ultra Ball (padrão forte). Premier Ball: compre 10, ganhe 1.',
      'Varas: Old Rod (inicial) → Good Rod → Super Rod → Supreme Rod, melhores craftando a anterior + materiais. Nível de Pesca maior = peixes mais raros/altos.',
      'Hordas e outbreaks (grama escura) têm taxa maior e pools próprias — vale pra completar a dex e IVs.',
      'Shinies aparecem raros em qualquer método. Habilidade e item do selvagem NÃO são mostrados de cara: revelam ao ativar em batalha — capture antes/depois conforme a estratégia.',
      'Stock antes de caçar lendário: 20+ Ultra Balls, Full Restore/Max Revive, um Pokémon com False Swipe/Thunder Wave pra deixar o alvo com 1 de HP e paralisado.',
    ],
  },
  {
    id: 'strong',
    icon: '⚔️',
    title: '6. Evoluir e deixar o time forte',
    titleEn: '6. Evolving and powering up',
    points: [
      'EXP vem de batalhas: treine nas rotas no nível da próxima cidade (curva do jogo acompanha os líderes).',
      'EVs: +10 por vitamina no Mart (Protein/Calcium/etc., até 100 por atributo) ou lutando contra espécies específicas; IVs 31 = perfeito (pais no Daycare passam IVs).',
      'Naturezas mudam ±10% de um atributo: veja no resumo e ajuste com Mint (Natureza) se o jogo oferecer no tutor da cidade.',
      'Evoluções: nível, pedra (Fire/Water/Thunder/Leaf/Moon/Sun/Shiny Stone no Mart/lojas), troca (com jogador no mesmo PokéCenter ou NPC), amizade (ande/bata e omelete de felicidade) e por item segurado.',
      'Daycare/ovos: deixe o casal (ou um Ditto) no Daycare e ande pra chocar — filhotes herdam golpes dos pais e podem nascer com IVs bons. Ovos chocam por passos dados andando.',
      'Habilidade: cápsula troca slot 1 ↔ HA; patch força a HA. Habilidades canônicas por espécie (slot1 + HA) valem no save todo — habilidade ilegal gravada antiga é corrigida automaticamente ao carregar.',
      'Held items e berries são ligados no PvE: Leftovers, Choice/LO/Life Orb no Mart; berries de cura/status colhidas nas rotas (plantações) ajudam muito em lendário e Liga.',
    ],
  },
  {
    id: 'mega-z',
    icon: '✨',
    title: '7. Mega Evolução e Z-Moves',
    titleEn: '7. Mega Evolution and Z-Moves',
    points: [
      'Mega: precisa da Pulseira/Mega Bracelet (item-chave) + a pedra da espécie dele (ex.: Charizardita X/Y). Um Mega por batalha, como no Gen 7 — sem Dynamax/Gigantamax (não existe aqui).',
      'A Mega Evolução de Kalos libera com a insígnia Rumble (Korrina, Shalour). Pedras de Mega aparecem em lojas/eventos e no mart conforme a progressão.',
      'Z-Moves de tipo: cristais ganhos nos Trials e Grandes Trials de Alola (Normal, Água, Planta, Fogo, Elétrico, Fantasma, Fada, Lutador, Pedra, Sombrio, Terrestre...). Um uso por batalha.',
      'Z exclusivos de espécie (ex.: Pikachu, Eevee, Mewtwo, Necrozma...) exigem o cristal certo E o golpe-base na moveset. Protect bloqueia Z-Move no canônico.',
      'Formas de Alola (Raichu, Ninetales, Marowak, etc.) são espécies próprias na dex (IDs 10091+) com tipos próprios — capture/evolua pelo método da forma.',
    ],
  },
  {
    id: 'craft',
    icon: '💎',
    title: '8. Mineração, pesca, crafting e cassino',
    titleEn: '8. Mining, fishing, crafting and casino',
    points: [
      'Habilidades de campo: Pesca, Mineração e Caça sobem de nível com o uso (e o nível de Treinador geral sobe junto) — quanto maior, melhores recompensas.',
      'Picaretas em tiers: Crystal → Steel → Platinum → Master, craftadas na bancada com materiais dos nós de cristal (aperte minerar nos nós nas rotas/cavernas). Tier maior = minérios e gemas melhores.',
      'Varas em tiers: Old → Good → Super → Supreme, craftando a anterior + materiais. Águas profundas/pesca em surf rendem espécies diferentes.',
      'Gold Rush: a cada 12 horas um bônus aparece pra resgatar (Poké Dollars/itens) — confira a notificação/modal de recompensa.',
      'Cassino (Game Corner de Celadon): troque dinheiro por coins, jogue e compre itens/premios raros com coins.',
      'Fósseis e relíquias: reviva fósseis com o cientista (Daycare/Fossil modal nas cidades certas) e venda relíquias ao comprador de relíquias por bom dinheiro.',
    ],
  },
  {
    id: 'economy',
    icon: '🛒',
    title: '9. Economia, mercado e troca entre jogadores',
    titleEn: '9. Economy, market and trading',
    points: [
      'Moedas: Poké Dollars (batalhas/quests/vendas), Gems (recompensas/loja) e Pontos PvP (ranked). O Mart libera itens melhores conforme suas insígnias (Ultra Ball com 3, Full Restore com 4...).',
      'Mercado de jogadores: liste Pokémon/itens, receba em Poké Dollars ou Gems. Confira IVs, habilidade (HA marcada) e shiny antes de comprar.',
      'Troca direta: os dois jogadores precisam estar DENTRO do mesmo interior de PokéCenter. Veja quem está na zona nos chips no topo da tela ou no painel Social (🌐), clique e envie o convite.',
      'Chat global e presença no mapa são do servidor próprio do jogo (tempo real): outros treinadores aparecem andando no mapa com o visual deles.',
    ],
  },
  {
    id: 'pvp',
    icon: '🏆',
    title: '10. PvP estilo Showdown (Gen 7 SM)',
    titleEn: '10. Showdown-style PvP',
    points: [
      'Monte seu time no Editor: espécie, habilidade legal, 4 golpes do learnset canônico, natureza, IVs/EVs (teto 510), item da whitelist e felicidade (Return/Frustration). Cole paste em formato Showdown/Pokepaste — Happiness: é lido.',
      'Formatos: OU, UU, RU, NU, Ubers, LC (Nv. 5), Random (times aleatórios) e Doubles 2v2 estilo VGC. Ranked OU/UU/Ubers/Random tem ELO separado por formato.',
      'Cláusulas canônicas: Species, Sleep, Evasion, Swagger, Baton Pass BANIDO no OU, Shadow Tag, Moody e travas de tier (Ubers só no formato Ubers; Megas OU banidas só com a pedra certa da espécie).',
      'O oponente NÃO vê seu item, habilidade não revelada, Choice lock nem velocidade exata — informação só aparece ao ser revelada em campo.',
      'Dobles 2v2: spread atinge parceiro também (exceto Wide Guard/Telepathy), alvos por slot, e KO duplo desempata por HP restante. Rematch e espectar partidas do lobby estão no PvP.',
      'Queda não é derrota: reconexão com graça de 90s em batalha humana — volte rápido e continue de onde parou.',
      'Sprites oficiais dos jogos com fallback automático. Bônus de estreia: Greninja pode virar Ash-Greninja com Battle Bond no PvP.',
    ],
  },
  {
    id: 'events',
    icon: '🎃',
    title: '11. Eventos sazonais automáticos',
    titleEn: '11. Automatic seasonal events',
    points: [
      'Os eventos ligam sozinhos por data. Em qualquer PokéCenter há o Anunciante do Evento (próximo à porta): fale com ele pra pegar o PRESENTE ÚNICO (1 por ano) e viajar pro mapa de caça.',
      '🎄 Natal (1–26 dez): Vila Nevada → Floresta Natalina, 5 espécies despertam Regice (Nv. 70). Depois: 8 espécies do Bosque + Regice → Xerneas (Nv. 75); 8 da Aurora + Xerneas → Articuno (Nv. 75).',
      '🎃 Halloween (20–31 out): Clareira Sombria, 5 espécies → Darkrai (Nv. 70). Presente: Dusk Balls + Rare Candy.',
      '🐰 Páscoa (Sex. Santa–Seg. de Páscoa): Ilha dos Ovos, 5 espécies → Shaymin (Nv. 65).',
      '💝 Namorados (10–14 fev): Jardim dos Corações, 5 espécies → Cresselia (Nv. 65).',
      '☀️ Verão (21 jun–15 jul): Praia de Verão, 5 espécies → Kyogre (Nv. 70).',
      'Cada mapa de evento tem pool própria (grama/surf/pesca separadas no mapa) e o lendário é capturável num altar após a quest de dex do mapa. A página inicial muda com o evento ativo (partículas e selo).',
    ],
  },
  {
    id: 'legendaries',
    icon: '🌌',
    title: '12. Lendários fixos e Pokédex 100%',
    titleEn: '12. Fixed legendaries and 100% dex',
    points: [
      'Altares de boss (NPCs de altar) espalhados pelo mundo: aves, feras, Regis, trio dos lagos, trio da criação, clima (Kyogre/Groudon/Rayquaza), dragões de Unova, Tapus, Necrozma e mais — batalha Nv. 65–75, capturável com balls.',
      'Prepare-se nos altares: equipe 10+ níveis acima, revives, status (Paralyze/Thunder Wave) e 20+ Ultra Balls trocadas por situacionais. Falhou? O altar costuma permitir tentar de novo depois.',
      'Dex total: 830 espécies (1–809 + formas de Alola + fusões de Necrozma 10155–10157). Meltan/Melmetal vêm da Mystery Box.',
      'Dens lendários e guias locais nas cidades apontam caçadas especiais da zona — fale com os guias (role guide) pra dicas de pool.',
      'Formas cosméticas (Vivillon, Furfrou, Rotom, Castform por clima, Darmanitan Zen, Wishiwashi Schooling...) contam como forma da mesma espécie na dex.',
    ],
  },
  {
    id: 'tips',
    icon: '❓',
    title: '13. Dicas rápidas e perguntas frequentes',
    titleEn: '13. Quick tips and FAQ',
    points: [
      'Sem Pokémon ou equipe fraca? Cure em qualquer Centro (pad de cura na entrada) — cura é grátis e vira checkpoint de retorno.',
      'Perdido? Mapa/Fly mostra portais e pools; Escape Rope sai de caverna/rota longa. Repel economiza passos em travessia.',
      'Interface em inglês: Opções → Idioma UI (PT/EN). Modo de sprite 2D/3D e som também ficam nas Opções.',
      'PvP não mexe no seu save de campanha: times do editor são cópias legalizadas pro formato (nível ajustado no servidor).',
      'Errou a habilidade/item do time PvP? O selo de legalidade no editor aponta o problema por slot.',
      'Progresso travou num ginásio? Confira tipo×tipo no resumo do líder (ícone do ginásio) e leve 2 coberturas — líder não é só do tipo dele.',
    ],
  },
];

function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export const GameGuideModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const uiLang = useUiLanguage();
  const [query, setQuery] = useState('');
  const [openSection, setOpenSection] = useState<string | null>('start');

  const filtered = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return SECTIONS;
    return SECTIONS.filter((s) =>
      normalizeText(`${s.title} ${s.titleEn} ${s.points.join(' ')}`).includes(q),
    );
  }, [query]);

  if (!open) return null;

  const searching = query.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 bg-slate-950/85 backdrop-blur-sm"
      onClick={() => {
        sound.playClick();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={uiLang === 'en' ? 'Game Guide' : 'Guia de Jogo'}
    >
      <div
        className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl bg-slate-900 border border-amber-500/45 shadow-2xl text-slate-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3.5 py-3 border-b border-slate-700 bg-slate-950/70 shrink-0">
          <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
          <h2 className="font-display font-bold text-sm sm:text-base flex-1 min-w-0 truncate">
            {uiLang === 'en' ? '📖 Game Guide' : '📖 Guia de Jogo'}
          </h2>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            aria-label={uiLang === 'en' ? 'Close guide' : 'Fechar guia'}
            className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">{uiLang === 'en' ? 'Close' : 'Fechar'}</span>
          </button>
        </div>

        <div className="px-3.5 pt-3 shrink-0">
          <label className="flex items-center gap-2 rounded-xl bg-slate-950 border border-slate-700 px-3 py-1 focus-within:border-amber-400">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={uiLang === 'en' ? 'Search the guide (e.g. fishing, badge, legendary)...' : 'Buscar no guia (ex.: pesca, insígnia, lendário)...'}
              className="w-full min-h-[40px] bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </label>
        </div>

        <div className="overflow-y-auto px-3.5 py-3 min-h-0 flex-1 space-y-2">
          {filtered.length === 0 && (
            <p className="text-sm text-slate-400 py-6 text-center">
              {uiLang === 'en' ? 'Nothing found for this search.' : 'Nada encontrado para essa busca.'}
            </p>
          )}
          {filtered.map((section) => {
            const isOpen = searching || openSection === section.id;
            return (
              <section
                key={section.id}
                className="rounded-xl bg-slate-950/75 border border-slate-700/80 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setOpenSection((cur) => (cur === section.id ? null : section.id));
                  }}
                  className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center gap-2 text-left cursor-pointer hover:bg-slate-800/70 transition"
                  aria-expanded={isOpen}
                >
                  <span className="text-base shrink-0" aria-hidden="true">
                    {section.icon}
                  </span>
                  <span className="font-display font-bold text-[13px] sm:text-sm flex-1 min-w-0">
                    {uiLang === 'en' ? section.titleEn : section.title}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-amber-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <ul className="px-4 pb-3.5 pt-1 flex flex-col gap-1.5 list-none">
                    {section.points.map((point, idx) => (
                      <li key={idx} className="text-[13px] leading-relaxed text-slate-200 flex gap-2">
                        <span className="text-amber-400 shrink-0" aria-hidden="true">
                          •
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
          <p className="text-[11px] text-slate-500 leading-relaxed pt-1 pb-2">
            {uiLang === 'en'
              ? 'PokeEevee — Gen 7 (Sun/Moon) fan game. Progress saves automatically to your cloud account. Good hunt, Trainer!'
              : 'PokeEevee — fan game Gen 7 (Sun/Moon). O progresso salva automaticamente na sua conta em nuvem. Boa caça, Treinador!'}
          </p>
        </div>
      </div>
    </div>
  );
};
