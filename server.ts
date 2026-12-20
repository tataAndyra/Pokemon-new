import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'node:fs';
import path from 'path';
import { WebSocketServer } from 'ws';
import { PvpServerEngine } from './server/pvpEngine.ts';
import { RealtimeHub } from './server/realtimeHub.ts';
import { createFirebaseIdTokenVerifier } from './server/firebaseAuth.ts';
import { isSupportedChatLanguage, translateChatBatch } from './server/chatTranslator.ts';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

function resolveFirebaseProjectId(): string {
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    const cfg = JSON.parse(raw) as { projectId?: string };
    return (cfg.projectId || process.env.FIREBASE_PROJECT_ID || '').trim();
  } catch {
    return (process.env.FIREBASE_PROJECT_ID || '').trim();
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  const projectId = resolveFirebaseProjectId();
  if (!projectId) {
    console.warn('[pvp] FIREBASE_PROJECT_ID ausente — WebSocket de PvP rodando SEM autenticação (apenas dev).');
  }
  const pvpEngine = new PvpServerEngine({
    authVerifier: projectId ? createFirebaseIdTokenVerifier(projectId) : undefined,
    persistLadderPath: path.resolve(process.cwd(), 'server', 'ladder.json'),
  });
  // Presença do mapa + chat global: memória do processo, SEM cota do Firestore.
  const realtimeHub = new RealtimeHub({
    authVerifier: projectId ? createFirebaseIdTokenVerifier(projectId) : undefined,
  });
  realtimeHub.startPeriodicSnapshots();
  const translateRateBuckets = new Map<string, { count: number; resetAt: number }>();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/pvp/ladder', (_req, res) => {
    res.json({ ladder: pvpEngine.getPublicLadder() });
  });

  app.post('/api/translate', async (req, res) => {
    const clientIp = String(req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const now = Date.now();
    if (translateRateBuckets.size > 1000) {
      for (const [k, v] of translateRateBuckets.entries()) {
        if (v.resetAt <= now) translateRateBuckets.delete(k);
      }
    }
    const bucket = translateRateBuckets.get(clientIp);
    if (!bucket || bucket.resetAt <= now) {
      translateRateBuckets.set(clientIp, { count: 1, resetAt: now + 60_000 });
    } else if (bucket.count >= 45) {
      res.status(429).json({ error: 'Limite de traduções por minuto atingido. Aguarde alguns segundos.' });
      return;
    } else {
      bucket.count += 1;
    }

    const body = req.body as { texts?: unknown; targetLang?: unknown } | undefined;
    const targetLang = typeof body?.targetLang === 'string' ? body.targetLang.trim().toLowerCase() : '';
    if (!isSupportedChatLanguage(targetLang)) {
      res.status(400).json({ error: 'Idioma de destino inválido.' });
      return;
    }
    if (!Array.isArray(body?.texts) || body.texts.length === 0 || body.texts.length > 20) {
      res.status(400).json({ error: 'Envie entre 1 e 20 mensagens válidas para traduzir.' });
      return;
    }
    const texts = body.texts.map((item) => (typeof item === 'string' ? item.slice(0, 280) : ''));

    try {
      const items = await translateChatBatch(texts, targetLang);
      res.json({ targetLang, items });
    } catch (err) {
      const status =
        typeof (err as { statusCode?: number; status?: number })?.statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 502;
      const safeStatus = status >= 400 && status < 600 ? status : 502;
      const rawMsg = err instanceof Error ? err.message : '';
      const userMsg =
        safeStatus === 503
          ? 'Serviço de tradução temporariamente indisponível.'
          : safeStatus === 429
          ? 'Cota temporária de tradução atingida. Exibindo mensagens originais.'
          : rawMsg.includes('API_KEY') || safeStatus === 403
          ? 'Não foi possível validar a tradução no servidor. Exibindo mensagens originais.'
          : 'Erro temporário ao traduzir mensagens.';
      res.status(safeStatus).json({ error: userMsg });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // Um ÚNICO handler de upgrade, roteando por path. Dois WebSocketServer com
  // `server` + `path` disputam o MESMO evento 'upgrade' e o `ws` chama
  // abortHandshake(400) em toda requisição que não case com o SEU path —
  // destruindo o socket do outro endpoint antes de ele responder. Por isso
  // /ws/realtime falhava o handshake (chat e presença mortos no cliente)
  // enquanto /ws/pvp funcionava.
  const wss = new WebSocketServer({ noServer: true });
  const realtimeWss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const pathname = (req.url || '').split('?')[0];
    if (pathname === '/ws/pvp') {
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
    } else if (pathname === '/ws/realtime') {
      realtimeWss.handleUpgrade(req, socket, head, (ws) => realtimeWss.emit('connection', ws, req));
    } else {
      // Sem listener de 'upgrade' o Node destruiria o socket; aqui é explícito.
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    const clientId = pvpEngine.registerConnection(ws);

    ws.on('message', (data) => {
      pvpEngine.handleMessage(clientId, data.toString());
    });

    ws.on('close', () => {
      pvpEngine.handleDisconnect(clientId);
    });

    ws.on('error', () => {
      pvpEngine.handleDisconnect(clientId);
    });
  });

  // Endpoint de presença/chat do mundo (separado do PvP de propósito).
  realtimeWss.on('connection', (ws) => {
    const clientId = realtimeHub.registerConnection(ws);

    ws.on('message', (data) => {
      realtimeHub.handleMessage(clientId, data.toString());
    });

    ws.on('close', () => {
      realtimeHub.handleDisconnect(clientId);
    });

    ws.on('error', () => {
      realtimeHub.handleDisconnect(clientId);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
