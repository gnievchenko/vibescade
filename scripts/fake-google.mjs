// Stands in for Google while working on sign-in locally (npm run dev:accounts).
// It signs in whoever you type, so never point a deployed service at it.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const PORT = 8791;

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname === "/auth") {
    const field = (name) =>
      `<input type="hidden" name="${name}" value="${url.searchParams.get(name)?.replace(/[^\w:/.-]/g, "")}">`;
    res.setHeader("Content-Type", "text/html");
    res.end(`<form action="/pick">${field("redirect_uri")}${field("state")}
      <label>Sign in as <input name="code" value="player-1"></label> <button>Continue</button></form>`);
  } else if (url.pathname === "/pick") {
    const { redirect_uri, ...rest } = Object.fromEntries(url.searchParams);
    res.writeHead(302, { Location: `${redirect_uri}?${new URLSearchParams(rest)}` }).end();
  } else if (url.pathname === "/token") {
    let body = "";
    for await (const chunk of req) body += chunk;
    const form = new URLSearchParams(body);
    const claims = {
      aud: form.get("client_id"),
      sub: form.get("code"),
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ id_token: `e30.${payload}.` }));
  } else if (url.pathname === "/games.json") {
    res.setHeader("Content-Type", "application/json");
    res.end(await readFile(new URL("../catalog/games.json", import.meta.url)));
  } else {
    res.writeHead(404).end();
  }
}).listen(PORT, "localhost");
