# PokeEevee — Pokémon Zenith Chronicles

RPG fan-game multiplayer (Gen 1–7, Kanto até Alola) com mapas 2D exploráveis, ginásios, Mega Evoluções, Z-Moves, PvP em tempo real, presença de jogadores no mapa e chat global sem custo de cota do Firestore.

## Arquitetura Online (custo zero)

- **Presença no mapa e chat global**: servidor WebSocket próprio (`/ws/realtime`) em memória — **não consome cota do Firestore** e interpola o movimento de outros jogadores direto no canvas sem re-renderizar a interface inteira.
- **PvP em tempo real**: servidor WebSocket autoritativo (`/ws/pvp`) com filas, salas privadas, torneios e IA.
- **Saves, mercado e trocas**: Firebase Auth + Firestore com regras em [firestore.rules](firestore.rules).

## Rodar localmente

```bash
npm install
npm run dev
```

O servidor sobe em `http://localhost:3000` (frontend Vite + `/ws/realtime` + `/ws/pvp`).

## Comandos úteis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Sobe frontend + servidor WebSocket em modo dev |
| `npm run build` | Gera build otimizado em `dist/` com code-splitting |
| `npm run start` | Sobe o servidor de produção (`server.ts`) |
| `npm run lint` | Typecheck TypeScript (`tsc --noEmit`) |
| `npm run lint:rules` | Valida `firestore.rules` com ESLint |
| `npm test` | Roda todas as suítes de teste (PvP, realtime, auth, dados, skills, tradução) |

## Electron (Windows) e Capacitor (Android)

Como os builds empacotados carregam os arquivos localmente, defina `VITE_BACKEND_URL` com a URL do seu servidor online antes de gerar o build para que presença em tempo real, chat e PvP conectem:

```bash
VITE_BACKEND_URL="https://seu-servidor.onrender.com" npm run build
```

Consulte `.env.example` para todas as variáveis.
> Lembrete: após alterar `firestore.rules`, publique as regras no Firebase Console ou com `firebase deploy --only firestore:rules`.
