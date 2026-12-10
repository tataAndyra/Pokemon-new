import assert from 'node:assert/strict';
import test from 'node:test';
import { RealtimeHub } from './realtimeHub.ts';
import type { RealtimeServerMessage } from '../src/types/realtime.ts';

/**
 * Testes do hub de presença/chat (sem cota: tudo em memória no servidor).
 * `now` é injetado e `timers: false` mantém tudo síncrono/determinístico.
 */

class FakeWs {
  public readyState = 1;
  public sent: string[] = [];
  public closed: { code?: number; reason?: string } | null = null;

  public send(payload: string): void {
    this.sent.push(payload);
  }

  public close(code?: number, reason?: string): void {
    this.closed = { code, reason };
    this.readyState = 3;
  }

  public messages(): RealtimeServerMessage[] {
    return this.sent.map((s) => JSON.parse(s) as RealtimeServerMessage);
  }

  public ofType<T extends RealtimeServerMessage['type']>(
    type: T
  ): Extract<RealtimeServerMessage, { type: T }>[] {
    return this.messages().filter((m): m is Extract<RealtimeServerMessage, { type: T }> => m.type === type);
  }
}

function makeHub(nowRef: { value: number }): RealtimeHub {
  return new RealtimeHub({
    now: () => nowRef.value,
    timers: false,
    // Verificador fake: token "ok-<uid>" -> uid, qualquer outro -> null.
    authVerifier: async (token) => {
      if (!token.startsWith('ok-')) return null;
      return { uid: token.slice(3) };
    },
  });
}

async function authedClient(
  hub: RealtimeHub,
  ws: FakeWs,
  name: string,
  token: string
): Promise<string> {
  const id = hub.registerConnection(ws as never);
  hub.handleMessage(id, JSON.stringify({ type: 'auth:hello', name, idToken: token }));
  await new Promise((r) => setImmediate(r)); // verificação de token é assíncrona
  return id;
}

test('auth aceita token válido, rejeita inválido e devolve histórico + snapshot', async () => {
  const nowRef = { value: 1_000 };
  const hub = makeHub(nowRef);
  try {
    const goodWs = new FakeWs();
    await authedClient(hub, goodWs, 'Ash', 'ok-user1');
    const history = goodWs.ofType('chat:history');
    const snapshot = goodWs.ofType('presence:snapshot');
    assert.equal(history.length, 1);
    assert.deepEqual(history[0].messages, []);
    assert.equal(snapshot.length, 1);
    assert.deepEqual(snapshot[0].presences, []);

    const badWs = new FakeWs();
    const badId = hub.registerConnection(badWs as never);
    hub.handleMessage(badId, JSON.stringify({ type: 'auth:hello', name: 'Hacker', idToken: 'forged' }));
    await new Promise((r) => setImmediate(r));
    assert.equal(badWs.ofType('error')[0]?.code, 'unauthorized');
    assert.equal(hub.authedCount, 1);
  } finally {
    hub.dispose();
  }
});

test('presença de um jogador autenticado chega ao outro e sai ao desconectar', async () => {
  const nowRef = { value: 2_000 };
  const hub = makeHub(nowRef);
  try {
    const wsA = new FakeWs();
    const wsB = new FakeWs();
    const idA = await authedClient(hub, wsA, 'Ash', 'ok-userA');
    await authedClient(hub, wsB, 'Misty', 'ok-userB');

    hub.handleMessage(idA, JSON.stringify({ type: 'presence:update', x: 10, y: 20, zoneId: 'kanto_pallet', region: 'kanto' }));

    const snapshots = wsB.ofType('presence:snapshot');
    const last = snapshots[snapshots.length - 1];
    assert.ok(last);
    const mine = last.presences.find((p) => p.uid === 'userA');
    assert.ok(mine, 'presença de A deve aparecer para B');
    assert.equal(mine.zoneId, 'kanto_pallet');
    assert.equal(mine.username, 'Ash');

    hub.handleDisconnect(idA);
    const after = wsB.ofType('presence:snapshot');
    const lastAfter = after[after.length - 1];
    assert.ok(lastAfter);
    assert.equal(lastAfter.presences.find((p) => p.uid === 'userA'), undefined);
  } finally {
    hub.dispose();
  }
});

test('socket não autenticado não recebe dados dos outros nem publica presença', async () => {
  const nowRef = { value: 3_000 };
  const hub = makeHub(nowRef);
  try {
    const anonWs = new FakeWs();
    const anonId = hub.registerConnection(anonWs as never);
    hub.handleMessage(anonId, JSON.stringify({ type: 'presence:update', x: 1, y: 2, zoneId: 'z', region: 'kanto' }));
    assert.equal(anonWs.ofType('error')[0]?.code, 'unauthorized');

    const authedWs = new FakeWs();
    await authedClient(hub, authedWs, 'Brock', 'ok-userC');
    // Broadcast de snapshot: anônimo não pode ver quem está online.
    const last = authedWs.ofType('presence:snapshot').slice(-1)[0];
    assert.ok(last);
    assert.equal(anonWs.sent.filter((s) => s.includes('presence:snapshot')).length, 0);
  } finally {
    hub.dispose();
  }
});

test('chat: broadcast para autenticados + histórico acumula + rate limit por socket', async () => {
  const nowRef = { value: 10_000 };
  const hub = makeHub(nowRef);
  try {
    const wsA = new FakeWs();
    const wsB = new FakeWs();
    const idA = await authedClient(hub, wsA, 'Ash', 'ok-userA');
    await authedClient(hub, wsB, 'Misty', 'ok-userB');

    hub.handleMessage(idA, JSON.stringify({ type: 'chat:send', text: 'olá!' }));
    const got = wsB.ofType('chat:message');
    assert.equal(got.length, 1);
    assert.equal(got[0].message.text, 'olá!');
    assert.equal(got[0].message.senderName, 'Ash');
    assert.equal(got[0].message.id, 1);

    // Segunda mensagem antes do rate limit é recusada (só avisa o remetente).
    hub.handleMessage(idA, JSON.stringify({ type: 'chat:send', text: 'de novo' }));
    assert.equal(wsA.ofType('error').slice(-1)[0]?.code, 'rate_limited');
    assert.equal(wsB.ofType('chat:message').length, 1);

    // Passou o rate limit: aceita e o histórico do servidor acumula.
    nowRef.value += 1_500;
    hub.handleMessage(idA, JSON.stringify({ type: 'chat:send', text: 'outra' }));
    assert.equal(wsB.ofType('chat:message').length, 2);

    const freshWs = new FakeWs();
    await authedClient(hub, freshWs, 'Novato', 'ok-userD');
    const history = freshWs.ofType('chat:history')[0];
    assert.equal(history.messages.length, 2);
    assert.equal(history.messages[1].text, 'outra');
  } finally {
    hub.dispose();
  }
});

test('sweep fecha sockets silenciosos há mais de 45s', async () => {
  const nowRef = { value: 50_000 };
  const hub = makeHub(nowRef);
  try {
    const wsA = new FakeWs();
    const idA = await authedClient(hub, wsA, 'Ash', 'ok-userA');
    assert.equal(hub.clientCount, 1);

    nowRef.value += 44_000;
    hub.sweepNow();
    assert.equal(hub.clientCount, 1, 'cliente ativo continua conectado');

    nowRef.value += 2_000; // 46s sem nenhuma mensagem
    hub.sweepNow();
    assert.equal(hub.clientCount, 0);
    assert.equal(wsA.closed?.code, 4000);
    // Ping renova a vida do socket.
    const wsB = new FakeWs();
    const idB = await authedClient(hub, wsB, 'Misty', 'ok-userB');
    nowRef.value += 40_000;
    hub.handleMessage(idB, JSON.stringify({ type: 'ping' }));
    nowRef.value += 10_000;
    hub.sweepNow();
    assert.equal(hub.clientCount, 1, 'quem mandou ping não é varrido');
    assert.equal(idA !== idB, true);
  } finally {
    hub.dispose();
  }
});
