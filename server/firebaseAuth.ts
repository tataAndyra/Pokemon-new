import crypto from 'node:crypto';
import https from 'node:https';

/**
 * Verifica Firebase ID tokens (RS256) contra os certificados públicos do
 * Google Secure Token Service — sem firebase-admin. Retorna o uid do token.
 */
/**
 * Verifica a assinatura RS256 e os claims de um Firebase ID token contra o
 * certificado público (PEM) do Secure Token Service. Retorna o uid do token.
 */
export function verifySignedIdToken(idToken: string, pemCert: string, projectId: string): { uid: string } | null {
  try {
    const parts = idToken.split('.');
    if (parts.length !== 3) return null;
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as { alg?: string };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      iss?: string;
      aud?: string;
      sub?: string;
      user_id?: string;
      exp?: number;
    };
    if (header.alg !== 'RS256') return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (payload.aud !== projectId) return null;
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) return null;
    const uid = payload.user_id || payload.sub;
    if (!uid || typeof uid !== 'string' || uid.length > 128) return null;

    const verifier = crypto.createVerify('sha256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const signature = Buffer.from(parts[2], 'base64url');
    if (!verifier.verify(pemCert, signature)) return null;
    return { uid };
  } catch {
    return null;
  }
}

export function createFirebaseIdTokenVerifier(projectId: string): (idToken: string) => Promise<{ uid: string } | null> {
  const CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
  let certs: Record<string, string> | null = null;
  let certsFetchedAt = 0;

  async function fetchCerts(): Promise<Record<string, string>> {
    const body = await new Promise<string>((resolve, reject) => {
      const req = https.get(CERTS_URL, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve(data));
        res.on('error', reject);
      });
      req.on('error', reject);
      req.setTimeout(5000, () => req.destroy(new Error('timeout')));
    });
    const parsed = JSON.parse(body) as Record<string, string>;
    certs = parsed;
    certsFetchedAt = Date.now();
    return parsed;
  }

  async function getCert(kid: string): Promise<string | undefined> {
    if (!certs || Date.now() - certsFetchedAt > 3600_000) {
      try {
        await fetchCerts();
      } catch {
        if (!certs) return undefined;
      }
    }
    if (certs && certs[kid]) return certs[kid];
    // Rotação de chaves: o kid pode ser novo; recarrega uma vez.
    try {
      const fresh = await fetchCerts();
      return fresh[kid];
    } catch {
      return undefined;
    }
  }

  return async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string } | null> {
    try {
      const parts = idToken.split('.');
      if (parts.length !== 3) return null;
      const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as { alg?: string; kid?: string };
      if (header.alg !== 'RS256' || !header.kid) return null;

      const pem = await getCert(header.kid);
      if (!pem) return null;
      return verifySignedIdToken(idToken, pem, projectId);
    } catch {
      return null;
    }
  };
}
