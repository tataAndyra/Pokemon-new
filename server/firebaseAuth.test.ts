import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { verifySignedIdToken } from './firebaseAuth.ts';

const PROJECT_ID = 'zenith-test-project';
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const PEM = publicKey.export({ type: 'spki', format: 'pem' }).toString();

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function makeJwt(header: object, payload: object, key: crypto.KeyObject = privateKey): string {
  const h = b64url(JSON.stringify(header));
  const p = b64url(JSON.stringify(payload));
  const signer = crypto.createSign('sha256');
  signer.update(`${h}.${p}`);
  return `${h}.${p}.${signer.sign(key).toString('base64url')}`;
}

function basePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    iss: `https://securetoken.google.com/${PROJECT_ID}`,
    aud: PROJECT_ID,
    sub: 'uid-abc-123',
    exp: Math.floor(Date.now() / 1000) + 3600,
    ...overrides,
  };
}

test('token válido devolve o uid do sub', () => {
  const jwt = makeJwt({ alg: 'RS256', kid: 'k1' }, basePayload());
  assert.deepEqual(verifySignedIdToken(jwt, PEM, PROJECT_ID), { uid: 'uid-abc-123' });
});

test('user_id tem precedência sobre sub', () => {
  const jwt = makeJwt({ alg: 'RS256', kid: 'k1' }, basePayload({ user_id: 'uid-real' }));
  assert.deepEqual(verifySignedIdToken(jwt, PEM, PROJECT_ID), { uid: 'uid-real' });
});

test('aud de outro projeto é rejeitado', () => {
  const jwt = makeJwt({ alg: 'RS256', kid: 'k1' }, basePayload({ aud: 'outro-projeto' }));
  assert.equal(verifySignedIdToken(jwt, PEM, PROJECT_ID), null);
});

test('iss forjado é rejeitado', () => {
  const jwt = makeJwt({ alg: 'RS256', kid: 'k1' }, basePayload({ iss: 'https://securetoken.google.com/evil' }));
  assert.equal(verifySignedIdToken(jwt, PEM, PROJECT_ID), null);
});

test('token expirado é rejeitado', () => {
  const jwt = makeJwt({ alg: 'RS256', kid: 'k1' }, basePayload({ exp: Math.floor(Date.now() / 1000) - 10 }));
  assert.equal(verifySignedIdToken(jwt, PEM, PROJECT_ID), null);
});

test('alg none (sem assinatura) é rejeitado', () => {
  const h = b64url(JSON.stringify({ alg: 'none', kid: 'k1' }));
  const p = b64url(JSON.stringify(basePayload()));
  assert.equal(verifySignedIdToken(`${h}.${p}.`, PEM, PROJECT_ID), null);
});

test('payload adulterado após assinar é rejeitado', () => {
  const jwt = makeJwt({ alg: 'RS256', kid: 'k1' }, basePayload());
  const [h, , sig] = jwt.split('.');
  const forged = b64url(JSON.stringify(basePayload({ sub: 'uid-hacker' })));
  assert.equal(verifySignedIdToken(`${h}.${forged}.${sig}`, PEM, PROJECT_ID), null);
});

test('token trocado por outra chave é rejeitado', () => {
  const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwt = makeJwt({ alg: 'RS256', kid: 'k1' }, basePayload(), other.privateKey);
  assert.equal(verifySignedIdToken(jwt, PEM, PROJECT_ID), null);
});

test('lixo malformado não derruba o verificador', () => {
  assert.equal(verifySignedIdToken('nao-e-um-jwt', PEM, PROJECT_ID), null);
  assert.equal(verifySignedIdToken('', PEM, PROJECT_ID), null);
  assert.equal(verifySignedIdToken('a.b.c', PEM, PROJECT_ID), null);
});
