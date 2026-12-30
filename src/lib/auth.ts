import crypto from "node:crypto";

export const SESSION_COOKIE_NAME = "cw_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 hours

function getSecret(): string {
  return process.env.SESSION_SECRET?.trim() || "cloudwise-abes-session-signing-key-2026";
}

function getExpectedUsername(): string {
  return process.env.DEMO_USERNAME?.trim() || "vadanta";
}

function getExpectedPassword(): string {
  return process.env.DEMO_PASSWORD?.trim() || "ved@123";
}

function sha256(input: string): Buffer {
  return crypto.createHash("sha256").update(input, "utf8").digest();
}

export function verifyCredentials(username: string, password: string): boolean {
  const userOk = crypto.timingSafeEqual(
    sha256(username.trim()),
    sha256(getExpectedUsername())
  );
  const passOk = crypto.timingSafeEqual(
    sha256(password),
    sha256(getExpectedPassword())
  );
  return userOk && passOk;
}

export function createSessionToken(username: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = `${username}.${exp}`;
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [username, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!username || !Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return null;
  }
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(`${username}.${expStr}`)
    .digest("hex");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return username;
}
