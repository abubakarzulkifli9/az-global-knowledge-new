const COOKIE = "azgk_session";
const SESSION_DAYS = 7;
const PREMIUM_AREAS = new Set(["academy", "ai-learning", "digital-library", "examination-centre"]);

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
}
function cookieValue(request, name) {
  const raw = request.headers.get("Cookie") || "";
  const part = raw.split(";").map(x => x.trim()).find(x => x.startsWith(name + "="));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : null;
}
function cookie(token, maxAge) {
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
function randomHex(bytes = 32) {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return [...data].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function digest(value) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 310000, hash: "SHA-256" }, key, 256);
  return [...new Uint8Array(bits)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function currentUser(request, env) {
  const token = cookieValue(request, COOKIE);
  if (!token) return null;
  const tokenHash = await digest(token);
  return await env.DB.prepare(`SELECT u.id,u.name,u.email,u.role,
    EXISTS(SELECT 1 FROM subscriptions s WHERE s.user_id=u.id AND s.status='active' AND s.ends_at > datetime('now')) AS premium
    FROM sessions x JOIN users u ON u.id=x.user_id WHERE x.token_hash=? AND x.expires_at > datetime('now')`).bind(tokenHash).first();
}
async function createSession(userId, env) {
  const token = randomHex(32);
  const tokenHash = await digest(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").bind(tokenHash, userId, expires).run();
  return token;
}
async function api(request, env, url) {
  const path = url.pathname;
  if (request.method === "POST" && path === "/api/register") {
    const body = await request.json().catch(() => null);
    if (!body || typeof body.name !== "string" || typeof body.email !== "string" || typeof body.password !== "string") return json({ error: "Enter your name, email and password." }, 400);
    const name = body.name.trim().slice(0, 80), email = body.email.trim().toLowerCase();
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || body.password.length < 10 || body.password.length > 200) return json({ error: "Use a valid email and a password of at least 10 characters." }, 400);
    const exists = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
    if (exists) return json({ error: "An account with this email already exists. Please log in." }, 409);
    const salt = randomHex(16), hash = await passwordHash(body.password, salt), id = crypto.randomUUID();
    const role = env.ADMIN_EMAIL && email === env.ADMIN_EMAIL.toLowerCase() ? "admin" : "member";
    await env.DB.prepare("INSERT INTO users(id,name,email,password_hash,password_salt,role) VALUES(?,?,?,?,?,?)").bind(id,name,email,hash,salt,role).run();
    const token = await createSession(id, env);
    return json({ ok: true, user: { id, name, email, role, premium: false } }, 201, { "set-cookie": cookie(token, SESSION_DAYS * 86400) });
  }
  if (request.method === "POST" && path === "/api/login") {
    const body = await request.json().catch(() => null);
    if (!body || typeof body.email !== "string" || typeof body.password !== "string") return json({ error: "Enter your email and password." }, 400);
    const user = await env.DB.prepare("SELECT id,name,email,role,password_hash,password_salt FROM users WHERE email=?").bind(body.email.trim().toLowerCase()).first();
    if (!user || await passwordHash(body.password, user.password_salt) !== user.password_hash) return json({ error: "Email or password is incorrect." }, 401);
    const token = await createSession(user.id, env);
    return json({ ok: true }, 200, { "set-cookie": cookie(token, SESSION_DAYS * 86400) });
  }
  if (request.method === "POST" && path === "/api/logout") {
    const token = cookieValue(request, COOKIE);
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
    return json({ ok: true }, 200, { "set-cookie": cookie("", 0) });
  }
  if (request.method === "GET" && path === "/api/me") {
    const user = await currentUser(request, env);
    if (!user) return json({ user: null });
    const subscription = await env.DB.prepare("SELECT status,plan,amount_ngn,starts_at,ends_at FROM subscriptions WHERE user_id=? ORDER BY created_at DESC LIMIT 1").bind(user.id).first();
    return json({ user, subscription: subscription || null });
  }
  if (request.method === "GET" && path === "/api/premium/access") {
    const user = await currentUser(request, env);
    if (!user) return json({ error: "Please log in to continue.", code: "LOGIN_REQUIRED" }, 401);
    if (user.role !== "admin" && !user.premium) return json({ error: "An active Premium membership is required.", code: "PREMIUM_REQUIRED" }, 403);
    const area = url.searchParams.get("area");
    if (!PREMIUM_AREAS.has(area)) return json({ error: "Unknown premium area." }, 404);
    return json({ ok: true, area, message: "Access verified. Add the protected learning content for this area to the server-backed content endpoint before publishing." });
  }
  if (request.method === "POST" && path === "/api/admin/grant-month") {
    const admin = await currentUser(request, env);
    if (!admin || admin.role !== "admin") return json({ error: "Administrator access required." }, 403);
    const body = await request.json().catch(() => null);
    if (!body || typeof body.email !== "string") return json({ error: "Provide the member email." }, 400);
    const member = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(body.email.trim().toLowerCase()).first();
    if (!member) return json({ error: "No account found for that email." }, 404);
    const now = new Date();
    const active = await env.DB.prepare("SELECT ends_at FROM subscriptions WHERE user_id=? AND status='active' AND ends_at > datetime('now') ORDER BY ends_at DESC LIMIT 1").bind(member.id).first();
    const start = active ? new Date(active.ends_at) : now;
    const end = new Date(start); end.setMonth(end.getMonth() + 1);
    await env.DB.prepare("INSERT INTO subscriptions(id,user_id,status,plan,amount_ngn,starts_at,ends_at,provider) VALUES(?,?,'active','monthly',2000,?,?,'admin_manual')").bind(crypto.randomUUID(),member.id,start.toISOString(),end.toISOString()).run();
    return json({ ok: true, ends_at: end.toISOString(), note: "Manual activation recorded. Use only after confirming payment or an approved complimentary membership." });
  }
  return json({ error: "API route not found." }, 404);
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await api(request, env, url); }
      catch (error) { console.error("AZGK API error", error); return json({ error: "A server error occurred. Please try again later." }, 500); }
    }
    return env.ASSETS.fetch(request);
  }
};
