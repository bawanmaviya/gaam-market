import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}
export async function passwordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + "." + (await derive(password, salt)).toString("hex");
}
export async function matches(password: string, hash?: string) {
  const [salt, key] = (
    hash ?? "00000000000000000000000000000000." + "00".repeat(64)
  ).split(".");
  return (
    timingSafeEqual(await derive(password, salt), Buffer.from(key, "hex")) &&
    Boolean(hash)
  );
}
