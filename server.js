const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const QRCode = require("qrcode");
const { WebSocketServer, WebSocket } = require("ws");

const PORT = Number(process.env.PORT) || 8080;
const HOST = "0.0.0.0";
const ROOT = __dirname;
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml"
};

function getLanAddress() {
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family === "IPv4" && !entry.internal) return entry.address;
    }
  }
  return "localhost";
}

function createSessionId() {
  return crypto.randomBytes(4).toString("hex");
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify(value));
}

function isSafeSession(value) {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{4,32}$/.test(value);
}

const server = http.createServer(async (request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host || "localhost"}`);

  if (requestUrl.pathname === "/api/config") {
    const lanAddress = getLanAddress();
    sendJson(response, 200, {
      port: PORT,
      lanAddress,
      publicBaseUrl: `http://${lanAddress}:${PORT}`
    });
    return;
  }

  if (requestUrl.pathname === "/api/session") {
    const requested = requestUrl.searchParams.get("session");
    const session = isSafeSession(requested) ? requested : createSessionId();
    sendJson(response, 200, { session });
    return;
  }

  if (requestUrl.pathname.startsWith("/api/qr")) {
    const session = requestUrl.searchParams.get("session");
    if (!isSafeSession(session)) {
      sendJson(response, 400, { error: "Session invalide" });
      return;
    }
    const lanAddress = getLanAddress();
    const mobileUrl = `http://${lanAddress}:${PORT}/mobile.html?session=${encodeURIComponent(session)}`;
    try {
      const png = await QRCode.toBuffer(mobileUrl, {
        type: "png",
        width: 320,
        margin: 2,
        color: { dark: "#252B27", light: "#F5E9D2" }
      });
      response.writeHead(200, {
        "Content-Type": "image/png",
        "Cache-Control": "no-store"
      });
      response.end(png);
    } catch (error) {
      sendJson(response, 500, { error: "Impossible de générer le QR code" });
    }
    return;
  }

  let pathname = decodeURIComponent(requestUrl.pathname);
  if (pathname === "/") pathname = "/index.html";
  if (pathname === "/index.html" && !requestUrl.searchParams.get("session")) {
    response.writeHead(302, { Location: `/index.html?session=${createSessionId()}` });
    response.end();
    return;
  }
  if (pathname === "/mobile.html" && !requestUrl.searchParams.get("session")) {
    response.writeHead(302, { Location: `/mobile.html?session=${createSessionId()}` });
    response.end();
    return;
  }
  const filePath = path.resolve(ROOT, `.${pathname}`);
  if (!filePath.startsWith(ROOT + path.sep)) {
    response.writeHead(403);
    response.end("Accès refusé");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500);
      response.end(error.code === "ENOENT" ? "Fichier introuvable" : "Erreur serveur");
      return;
    }
    const extension = path.extname(filePath).toLowerCase();
    response.writeHead(200, {
      "Content-Type": MIME_TYPES[extension] || "application/octet-stream",
      "Cache-Control": extension === ".html" ? "no-cache" : "public, max-age=3600"
    });
    response.end(content);
  });
});

const wss = new WebSocketServer({ server, path: "/ws" });
const sessions = new Map();

function getSessionClients(session) {
  if (!sessions.has(session)) sessions.set(session, new Set());
  return sessions.get(session);
}

function broadcastToSession(session, message, excluded) {
  const payload = JSON.stringify(message);
  for (const client of getSessionClients(session)) {
    if (client !== excluded && client.readyState === WebSocket.OPEN) client.send(payload);
  }
}

wss.on("connection", (socket) => {
  socket.isAlive = true;
  socket.session = null;
  socket.role = null;

  socket.on("pong", () => { socket.isAlive = true; });
  socket.on("message", (raw) => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch (_) { return; }

    if (message.type === "join" && isSafeSession(message.session)) {
      socket.session = message.session;
      socket.role = message.role === "screen" ? "screen" : "mobile";
      getSessionClients(socket.session).add(socket);
      socket.send(JSON.stringify({ type: "joined", session: socket.session }));
      return;
    }

    if (message.type === "share-story" && socket.session && isSafeSession(message.session)
      && message.session === socket.session && typeof message.personId === "string") {
      broadcastToSession(socket.session, {
        type: "share-story",
        personId: message.personId,
        session: socket.session,
        sentAt: Date.now()
      });
    }
  });

  socket.on("close", () => {
    if (socket.session && sessions.has(socket.session)) {
      sessions.get(socket.session).delete(socket);
      if (sessions.get(socket.session).size === 0) sessions.delete(socket.session);
    }
  });
});

const heartbeat = setInterval(() => {
  for (const socket of wss.clients) {
    if (!socket.isAlive) {
      socket.terminate();
      continue;
    }
    socket.isAlive = false;
    socket.ping();
  }
}, 30000);

wss.on("close", () => clearInterval(heartbeat));

server.listen(PORT, HOST, () => {
  const lanAddress = getLanAddress();
  console.log(`Mémoires vivantes — http://localhost:${PORT}`);
  console.log(`Grand écran — http://localhost:${PORT}/index.html`);
  console.log(`Réseau local — http://${lanAddress}:${PORT}`);
  console.log(`WebSocket — ws://${lanAddress}:${PORT}/ws`);
});
