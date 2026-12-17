(function () {
  "strict";

  const CHANNEL_NAME = "memoires-vivantes";
  const urlParams = new URLSearchParams(window.location.search);
  const session = window.MEMOIRES_SESSION || urlParams.get("session") || "exposition";
  const wsUrl = window.MEMOIRES_WS_URL || (
    (window.location.protocol === "https:" ? "wss://" : "ws://") +
    window.location.host + "/ws"
  );
  let channel = null;
  let socket = null;
  let reconnectTimer = null;
  let connected = false;

  try {
    if ("BroadcastChannel" in window) channel = new BroadcastChannel(CHANNEL_NAME);
  } catch (error) {
    console.warn("BroadcastChannel unavailable", error);
  }

  function connectWebSocket() {
    if (!wsUrl || !("WebSocket" in window)) {
      announceConnection();
      return;
    }
    try {
      socket = new WebSocket(wsUrl);
      socket.addEventListener("open", () => {
        connected = true;
        socket.send(JSON.stringify({
          type: "join",
          session,
          role: window.MEMOIRES_ROLE || "mobile"
        }));
        announceConnection();
      });
      socket.addEventListener("message", (event) => {
        try { handleIncoming(JSON.parse(event.data)); } catch (_) {}
      });
      socket.addEventListener("close", () => {
        connected = false;
        announceConnection();
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(connectWebSocket, 3000);
      });
    } catch (error) {
      console.warn("WebSocket unavailable", error);
    }
  }

  const listeners = new Set();
  const connectionListeners = new Set();

  function announceConnection() {
    connectionListeners.forEach((listener) => listener({
      connected,
      session,
      status: getStatus()
    }));
  }

  function handleIncoming(message) {
    if (!message || message.type !== "share-story") return;
    listeners.forEach((listener) => listener(message));
  }

  if (channel) channel.addEventListener("message", (event) => handleIncoming(event.data));
  connectWebSocket();

  window.MEMOIRES_SYNC = {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    subscribeConnection(listener) {
      connectionListeners.add(listener);
      listener({ connected, session, status: getStatus() });
      return () => connectionListeners.delete(listener);
    },
    share(personId) {
      const message = { type: "share-story", personId, session, sentAt: Date.now() };
      if (channel) channel.postMessage(message);
      if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
      return connected || Boolean(channel);
    },
    getStatus() {
      if (connected && socket && socket.readyState === WebSocket.OPEN) return "Synchronisation réseau activée.";
      if (channel) return "Synchronisation locale activée.";
      return "Mode démonstration : aucune synchronisation disponible.";
    },
    getSession() { return session; },
    isConnected() { return connected; }
  };
})();
