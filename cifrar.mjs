// node cifrar.mjs datos.json "<clave>"  →  datos.enc.json (AES-GCM, clave derivada con PBKDF2-SHA256)
import fs from "node:fs"; import { webcrypto as c } from "node:crypto";
const [, , entrada, clave] = process.argv;
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey("raw", new TextEncoder().encode(clave), "PBKDF2", false, ["deriveKey"]);
const key = await c.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = new Uint8Array(await c.subtle.encrypt({ name: "AES-GCM", iv }, key, fs.readFileSync(entrada)));
const b64 = (u) => Buffer.from(u).toString("base64");
fs.writeFileSync("datos.enc.json", JSON.stringify({ v: 1, it: 250000, salt: b64(salt), iv: b64(iv), ct: b64(ct) }));
console.log("cifrado", ct.length, "bytes");
