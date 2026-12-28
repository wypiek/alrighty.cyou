import { createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const token = () => randomBytes(24).toString("base64url");
export const shortId = (n = 8) => {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: n }, () => abc[randomInt(abc.length)]).join("");
};
/** Something a person can write down: four groups of four. */
export const phrase = () => shortId(16).replace(/(.{4})(?=.)/g, "$1-");

const kdf = (secret: string, salt: Buffer) =>
  new Promise<Buffer>((ok, bad) =>
    scrypt(secret.normalize("NFKC"), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 << 20 }, (e, k) => (e ? bad(e) : ok(k))),
  );
export async function hashSecret(secret: string) {
  const salt = randomBytes(16);
  return salt.toString("base64") + ":" + (await kdf(secret, salt)).toString("base64");
}
export async function checkSecret(secret: string, stored: string) {
  const [salt, key] = stored.split(":").map((s) => Buffer.from(s, "base64"));
  return timingSafeEqual(await kdf(secret, salt), key);
}

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const totpSecret = () => Array.from(randomBytes(32), (b) => B32[b & 31]).join("");
export function totpAt(secret: string, step: number) {
  let bits = 0, acc = 0;
  const key: number[] = [];
  for (const c of secret) {
    acc = (acc << 5) | B32.indexOf(c);
    bits += 5;
    if (bits >= 8) key.push((acc >> (bits -= 8)) & 255);
    acc &= 0xfff;
  }
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", Buffer.from(key)).update(msg).digest();
  return String((mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1e6).padStart(6, "0");
}
/** Accepts the current code and its neighbours, for clocks that drift. */
export function totpOk(secret: string, code: string, now = Date.now()) {
  const step = Math.floor(now / 30000);
  const given = Buffer.from(code.replace(/\D/g, "").padStart(6, "0").slice(0, 6));
  return [-1, 0, 1].some((d) => timingSafeEqual(Buffer.from(totpAt(secret, step + d)), given));
}
