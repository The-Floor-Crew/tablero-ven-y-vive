// Cifra resultados con la llave pública del tablero. Solo quien entra al tablero puede leerlos.
import { webcrypto as c } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const PUB = process.env.TABLERO_PUB || 'BPRhF/rpUNQXPITBFmRN/LmeeftY9Yh5z6UVEbL/nN3RnBDy9bBJhk4dzxKq0lsY1rFTUq67TP3d3LPtbRfP60s=';
export async function cifra(datos, archivo) {
  const s = c.subtle, b = x => Buffer.from(x).toString('base64'), curva = { name: 'ECDH', namedCurve: 'P-256' };
  const P = await s.importKey('raw', Buffer.from(PUB, 'base64'), curva, false, []), e = await s.generateKey(curva, true, ['deriveBits']);
  const k = await s.importKey('raw', await s.digest('SHA-256', await s.deriveBits({ name: 'ECDH', public: P }, e.privateKey, 256)), 'AES-GCM', false, ['encrypt']);
  const iv = c.getRandomValues(new Uint8Array(12));
  writeFileSync(archivo, JSON.stringify({ e: b(await s.exportKey('raw', e.publicKey)), iv: b(iv), c: b(await s.encrypt({ name: 'AES-GCM', iv }, k, Buffer.from(JSON.stringify(datos)))) }));
}
