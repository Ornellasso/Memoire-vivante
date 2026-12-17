(function () {
  "strict";

  window.MEMOIRES_ROLE = "screen";
  const people = window.MEMOIRES_DATA;
  const home = document.getElementById("screen-home");
  const storyView = document.getElementById("screen-story");
  const orbit = document.getElementById("portrait-orbit");
  let returnTimer = null;
  let inactivityTimer = null;

  const params = new URLSearchParams(window.location.search);
  const session = params.get("session");
  if (session) {
    const qr = document.getElementById("session-qr");
    qr.src = `/api/qr?session=${encodeURIComponent(session)}&v=${Date.now()}`;
  }

  people.forEach((person) => {
    const card = document.createElement("div");
    card.className = "orbit-person";
    card.innerHTML = `<img src="${person.portrait}" alt="Portrait historique de ${person.name}"><span>${person.name}</span>`;
    orbit.appendChild(card);
  });

  function showHome() {
    clearTimeout(returnTimer);
    storyView.hidden = true;
    home.hidden = false;
  }

  function showStory(person) {
    if (!person) return;
    home.hidden = true;
    storyView.hidden = false;
    document.getElementById("story-portrait").src = person.portrait;
    document.getElementById("story-portrait").alt = `Portrait historique de ${person.name}`;
    document.getElementById("story-country").textContent = person.country;
    document.getElementById("story-name").textContent = person.name;
    document.getElementById("story-dates").textContent = person.dates;
    document.getElementById("story-title").textContent = person.title;
    document.getElementById("story-anecdote").textContent = person.anecdote;
    document.getElementById("story-takeaway").textContent = `« ${person.takeaway} »`;

    window.MEMOIRES_ANIMATIONS.replay(document.querySelector(".story-portrait-wrap"), "reveal-photo");
    window.MEMOIRES_ANIMATIONS.replay(document.querySelector(".story-content"), "reveal-in");

    clearTimeout(returnTimer);
    returnTimer = setTimeout(showHome, 30000);
  }

  function resetInactivity() {
    clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(() => showHome(), 120000);
  }

  window.MEMOIRES_SYNC.subscribe((message) => {
    const person = people.find((item) => item.id === message.personId);
    showStory(person);
  });

  ["pointermove", "keydown", "touchstart"].forEach((eventName) => {
    window.addEventListener(eventName, resetInactivity, { passive: true });
  });
  resetInactivity();
})();
