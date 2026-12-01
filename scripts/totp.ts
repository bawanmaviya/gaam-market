import { createHmac, randomBytes } from "node:crypto";
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const newSecret = () =>
  Array.from(randomBytes(32), (v) => alphabet[v & 31]).join("");
export function totp(secret: string, step = Math.floor(Date.now() / 30000)) {
  const bits = Array.from(secret, (c) =>
    alphabet.indexOf(c).toString(2).padStart(5, "0"),
  ).join("");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const clock = Buffer.alloc(8);
  clock.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", key).update(clock).digest();
  return ((digest.readUInt32BE(digest[19] & 15) & 0x7fffffff) % 1000000)
    .toString()
    .padStart(6, "0");
}
