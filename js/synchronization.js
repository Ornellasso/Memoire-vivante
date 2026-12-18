(function () {
  "use strict";

  const CHANNEL_NAME = "memoires-vivantes";
  const url = new URL(window.location.href);
  let session = url.searchParams.get("session");
  if (!session || !/^[a-zA-Z0-9_-]{4,64}$/.test(session)) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    session = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    url.searchParams.set("session", session);
    window.history.replaceState(null, "", url);
  }

  const config = window.MEMOIRES_REALTIME_CONFIG || {};
  const listeners = new Set();
  const connectionListeners = new Set();
  let localChannel = null;
  let realtimeChannel = null;
  let connected = false;
  let connectionStatus = "Configuration Supabase manquante : partage entre appareils indisponible.";

  try {
    if ("BroadcastChannel" in window) {
      localChannel = new BroadcastChannel(CHANNEL_NAME);
      localChannel.addEventListener("message", (event) => handleIncoming(event.data));
    }
  } catch (error) {
    console.warn("BroadcastChannel indisponible.", error);
  }

  function announceConnection() {
    connectionListeners.forEach((listener) => listener({
      connected,
      session,
      status: connectionStatus
    }));
  }

  function handleIncoming(message) {
    if (!message || message.type !== "share-story" || message.session !== session
      || typeof message.personId !== "string") return;
    listeners.forEach((listener) => listener(message));
  }

  function connectRealtime() {
    if (!config.url || !config.anonKey) {
      announceConnection();
      return;
    }
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      connectionStatus = "Bibliothèque Supabase indisponible.";
      console.error(connectionStatus);
      announceConnection();
      return;
    }

    try {
      const client = window.supabase.createClient(config.url, config.anonKey);
      realtimeChannel = client
        .channel(`memoires-${session}`)
        .on("broadcast", { event: "share-story" }, ({ payload }) => handleIncoming(payload))
        .subscribe((state, error) => {
          connected = state === "SUBSCRIBED";
          connectionStatus = connected
            ? "Synchronisation entre appareils activée."
            : `Connexion temps réel : ${state}.`;
          if (error) console.error("Erreur Supabase Realtime.", error);
          announceConnection();
        });
    } catch (error) {
      connectionStatus = "Impossible d'initialiser Supabase Realtime.";
      console.error(connectionStatus, error);
      announceConnection();
    }
  }

  connectRealtime();

  window.MEMOIRES_SYNC = {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    subscribeConnection(listener) {
      connectionListeners.add(listener);
      listener({ connected, session, status: connectionStatus });
      return () => connectionListeners.delete(listener);
    },
    async share(personId) {
      const message = { type: "share-story", personId, session, sentAt: Date.now() };
      if (connected && realtimeChannel) {
        const result = await realtimeChannel.send({
          type: "broadcast",
          event: "share-story",
          payload: message
        });
        if (result !== "ok") {
          throw new Error(`Le service temps réel n'a pas confirmé l'envoi (${result}).`);
        }
        return "realtime";
      }
      if (localChannel) {
        localChannel.postMessage(message);
        return "local";
      }
      throw new Error(connectionStatus);
    },
    getStatus() {
      return connected ? connectionStatus : localChannel
        ? `${connectionStatus} Synchronisation locale disponible dans ce navigateur.`
        : connectionStatus;
    },
    getSession() { return session; }
  };
})();
