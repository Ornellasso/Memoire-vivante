(function () {
  "strict";

  const people = window.MEMOIRES_DATA;
  const home = document.getElementById("screen-home");
  const storyView = document.getElementById("screen-story");
  const figureIndex = document.getElementById("figure-index");

  const session = window.MEMOIRES_SYNC.getSession();
  const qr = document.getElementById("session-qr");
  const syncStatus = document.getElementById("screen-sync-status");
  try {
    if (!window.QRious) throw new Error("La bibliothèque de QR code n'est pas chargée.");
    const publicBaseUrl = window.MEMOIRES_REALTIME_CONFIG?.publicBaseUrl;
    let mobileUrl;
    if (publicBaseUrl) {
      const publicBase = new URL(publicBaseUrl);
      if (!["http:", "https:"].includes(publicBase.protocol)) {
        throw new Error("L'URL publique doit utiliser HTTP ou HTTPS.");
      }
      mobileUrl = new URL("mobile.html", `${publicBase.origin}/`);
    } else {
      mobileUrl = new URL("mobile.html", window.location.href);
    }
    mobileUrl.searchParams.set("session", session);
    qr.src = new QRious({
      value: mobileUrl.href,
      size: 320,
      level: "H",
      foreground: "#151515",
      background: "#F2EFE8"
    }).toDataURL();
  } catch (error) {
    console.error("Impossible de générer le QR code.", error);
    qr.hidden = true;
    document.getElementById("qr-unavailable").hidden = false;
  }

  window.MEMOIRES_SYNC.subscribeConnection((connection) => {
    syncStatus.textContent = connection.connected
      ? "Synchronisation avec le téléphone active."
      : connection.status.includes("Configuration")
        ? "Partage à distance inactif : configurez Supabase."
        : connection.status;
  });

  people.forEach((person) => {
    const item = document.createElement("li");
    item.className = "figure-index-item";

    const portrait = document.createElement("img");
    portrait.src = person.portrait;
    portrait.alt = "";

    const name = document.createElement("span");
    name.textContent = person.name;

    item.append(portrait, name);
    figureIndex.appendChild(item);
  });

  function showStory(person) {
    if (!person) return;
    storyView.dataset.person = person.id;
    home.hidden = true;
    storyView.hidden = false;
    document.getElementById("story-portrait").src = person.portrait;
    document.getElementById("story-portrait").alt = `Portrait historique de ${person.name}`;
    document.getElementById("story-country").textContent = person.country;
    document.getElementById("story-index").textContent =
      `${String(people.indexOf(person) + 1).padStart(2, "0")} / 05`;
    document.getElementById("story-photo-credit").textContent = person.credit;
    document.getElementById("story-name").textContent = person.name;
    document.getElementById("story-dates").textContent = person.dates;
    document.getElementById("story-title").textContent = person.title;
    document.getElementById("story-anecdote").textContent = person.anecdote;
    document.getElementById("story-takeaway").textContent = `« ${person.takeaway} »`;

    window.MEMOIRES_ANIMATIONS.replay(document.querySelector(".story-portrait-wrap"), "reveal-photo");
    window.MEMOIRES_ANIMATIONS.replay(document.querySelector(".story-content"), "reveal-in");
    window.MEMOIRES_3D?.setPortrait(person.portrait);
  }

  window.MEMOIRES_SYNC.subscribe((message) => {
    const person = people.find((item) => item.id === message.personId);
    showStory(person);
  });
})();
