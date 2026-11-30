import {
  createHash,
  timingSafeEqual,
  randomBytes
} from "node:crypto";

const tokens = new Map();
const attempts = new Map();

const digest = value =>
  createHash("sha256").update(value).digest();

const lifetime = 60 * 60 * 1000;

export function researcherLogin(req, res) {
  res.set("Cache-Control", "no-store");

  const secret = process.env.RESEARCHER_PASSWORD;

  if (!secret || secret.length < 16) {
    return res.status(503).json({
      error: "Researcher access is not configured."
    });
  }

  const now = Date.now();

  for (const [key, entry] of attempts) {
    if (entry.until <= now) attempts.delete(key);
  }

  for (const [key, expiry] of tokens) {
    if (expiry <= now) tokens.delete(key);
  }

  const key = req.ip;

  const entry = attempts.get(key) || {
    count: 0,
    until: now + 600000
  };

  if (entry.count >= 5) {
    return res.status(429).json({
      error: "Too many attempts. Try again in 10 minutes."
    });
  }

  const password = req.body?.password;

  if (
    typeof password !== "string" ||
    !timingSafeEqual(digest(password), digest(secret))
  ) {
    entry.count++;
    attempts.set(key, entry);

    return res.status(401).json({
      error: "Incorrect password."
    });
  }

  attempts.delete(key);

  const token = randomBytes(32).toString("hex");

  tokens.set(token, now + lifetime);

  res.json({ token });
}

export function requireResearcher(req, res, next) {
  res.set("Cache-Control", "no-store");

  const token = req
    .get("Authorization")
    ?.match(/^Bearer (\S+)$/)?.[1];

  if (!token || (tokens.get(token) || 0) <= Date.now()) {
    tokens.delete(token);

    return res.status(401).json({
      error: "Please sign in again."
    });
  }

  req.researcherToken = token;

  next();
}

export function researcherLogout(req, res) {
  tokens.delete(req.researcherToken);

  res.sendStatus(204);
}