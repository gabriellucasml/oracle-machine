import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function masterKey(): Buffer {
  const fromEnv = process.env.SETTINGS_SECRET?.trim();
  if (fromEnv) {
    if (!/^[0-9a-fA-F]{64}$/.test(fromEnv)) {
      throw new Error("SETTINGS_SECRET must be 64 hex characters.");
    }
    return Buffer.from(fromEnv, "hex");
  }
  const file = process.env.ORACLE_DATA
    ? path.join(process.env.ORACLE_DATA, "master.key")
    : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../data/master.key");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, randomBytes(32).toString("hex") + "\n", { mode: 0o600, flag: "wx" });
  }
  const hex = fs.readFileSync(file, "utf8").trim();
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) throw new Error("master.key is not 64 hex characters.");
  return Buffer.from(hex, "hex");
}

export function seal(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", masterKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("hex")}:${tag.toString("hex")}:${ciphertext.toString("hex")}`;
}

export function openSeal(sealed: string): string {
  const parts = sealed.split(":");
  if (parts.length !== 5 || parts[0] !== "enc" || parts[1] !== "v1") {
    throw new Error("The saved secret is not in a known form.");
  }
  const decipher = createDecipheriv("aes-256-gcm", masterKey(), Buffer.from(parts[2]!, "hex"));
  decipher.setAuthTag(Buffer.from(parts[3]!, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(parts[4]!, "hex")), decipher.final()]).toString("utf8");
}
