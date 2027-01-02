import {
  createHash,
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
  createCipheriv,
  createDecipheriv,
} from 'node:crypto';
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 32, options, (err, key) => (err ? reject(err) : resolve(key))),
  );
export const token = () => randomBytes(32).toString('base64url');
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const csrf = (value: string) =>
  createHmac('sha256', value).update('clearcampus-csrf-v1').digest('base64url');
export const equal = (a: string, b: string) => {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
export async function passwordHash(password: string) {
  if (password.length < 12 || Buffer.byteLength(password) > 1024)
    throw new Error('Invalid password length');
  const salt = randomBytes(16);
  return 'scrypt-v1$' + salt.toString('hex') + '$' + (await derive(password, salt)).toString('hex');
}
export async function passwordMatches(password: string, encoded: string) {
  const [v, salt, expected] = encoded.split('$');
  if (
    v !== 'scrypt-v1' ||
    !salt ||
    !expected ||
    !/^[a-f0-9]{32}$/.test(salt) ||
    !/^[a-f0-9]{64}$/.test(expected) ||
    Buffer.byteLength(password) > 1024
  )
    return false;
  return equal((await derive(password, Buffer.from(salt, 'hex'))).toString('hex'), expected);
}
export const dummyHash = 'scrypt-v1$00000000000000000000000000000000$' + '0'.repeat(64);
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32(bytes: Buffer) {
  let bits = 0,
    value = 0,
    result = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      result += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits) result += alphabet[(value << (5 - bits)) & 31];
  return result;
}
export function totp(secret: Buffer, step: number) {
  const b = Buffer.alloc(8);
  b.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', secret).update(b).digest();
  const offset = h[h.length - 1]! & 15;
  return ((h.readUInt32BE(offset) & 0x7fffffff) % 1000000).toString().padStart(6, '0');
}
export function matchingStep(secret: Buffer, code: string, now = Date.now()) {
  const step = Math.floor(now / 30000);
  for (const candidate of [step - 1, step, step + 1])
    if (equal(totp(secret, candidate), code)) return candidate;
  return null;
}
export function seal(secret: Buffer, key: Buffer) {
  return encrypt(secret, key, randomBytes(12));
}
function encrypt(secret: Buffer, key: Buffer, iv: Buffer) {
  const c = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([c.update(secret), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ciphertext]).toString('base64url');
}
export function unseal(encoded: string, key: Buffer) {
  const b = Buffer.from(encoded, 'base64url');
  const c = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12));
  c.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([c.update(b.subarray(28)), c.final()]);
}
