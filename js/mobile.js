(function () {
  "strict";

  window.MEMOIRES_ROLE = "mobile";
  const people = window.MEMOIRES_DATA;
  const home = document.getElementById("mobile-home");
  const gallery = document.getElementById("mobile-gallery");
  const story = document.getElementById("mobile-story");
  const dialog = document.getElementById("share-dialog");
  const confirmation = document.getElementById("share-confirmation");
  const grid = document.getElementById("gallery-grid");
  const search = document.getElementById("person-search");
  let selectedId = null;

  const statusElement = document.createElement("span");
  statusElement.className = "connection-status";
  statusElement.setAttribute("aria-live", "polite");
  document.querySelector(".mobile-header").appendChild(statusElement);

  window.MEMOIRES_SYNC.subscribeConnection((connection) => {
    statusElement.textContent = connection.connected ? "● Connecté" : "○ Hors ligne";
    statusElement.dataset.connected = String(connection.connected);
  });

  function show(view) {
    [home, gallery, story].forEach((section) => { section.hidden = section !== view; });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderGallery(items) {
    grid.innerHTML = "";
    document.getElementById("no-results").hidden = items.length !== 0;
    items.forEach((person) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "gallery-card";
      card.setAttribute("aria-label", `${person.name}, ${person.country}`);
      card.innerHTML = `
        <img src="${person.portrait}" alt="Portrait historique de ${person.name}">
        <div class="gallery-card-copy">
          <strong>${person.name}</strong>
          <span>${person.country} · ${person.dates}</span>
        </div>`;
      card.addEventListener("click", () => openStory(person));
      grid.appendChild(card);
    });
  }

  function openStory(person) {
    selectedId = person.id;
    document.getElementById("mobile-story-portrait").src = person.portrait;
    document.getElementById("mobile-story-portrait").alt = `Portrait historique de ${person.name}`;
    document.getElementById("mobile-story-country").textContent = person.country;
    document.getElementById("mobile-story-dates").textContent = person.dates;
    document.getElementById("story-name").textContent = person.name;
    document.getElementById("story-title").textContent = person.title;
    document.getElementById("story-anecdote").textContent = person.anecdote;
    document.getElementById("story-takeaway").textContent = `« ${person.takeaway} »`;
    show(story);
    window.MEMOIRES_ANIMATIONS.replay(document.querySelector(".mobile-story-portrait"), "reveal-photo");
  }

  document.getElementById("discover-button").addEventListener("click", () => {
    show(gallery);
  });
  document.querySelector(".back-home").addEventListener("click", () => show(home));
  document.querySelector(".back-gallery").addEventListener("click", () => show(gallery));

  search.addEventListener("input", () => {
    const query = search.value.trim().toLocaleLowerCase("fr");
    const filtered = people.filter((person) =>
      `${person.name} ${person.country}`.toLocaleLowerCase("fr").includes(query)
    );
    renderGallery(filtered);
  });

  document.getElementById("share-button").addEventListener("click", () => {
    dialog.hidden = false;
    document.getElementById("confirm-share").focus();
  });
  document.getElementById("close-share").addEventListener("click", () => { dialog.hidden = true; });
  document.querySelector(".share-dialog-backdrop").addEventListener("click", () => { dialog.hidden = true; });
  document.getElementById("continue-share").addEventListener("click", () => { dialog.hidden = true; });

  document.getElementById("confirm-share").addEventListener("click", () => {
    dialog.hidden = true;
    const available = window.MEMOIRES_SYNC.share(selectedId);
    document.getElementById("share-status").textContent = window.MEMOIRES_SYNC.getStatus();
    confirmation.hidden = false;
    document.querySelector(".confirmation-mark").animate
      ? document.querySelector(".confirmation-mark").animate(
          [{ transform: "scale(.2)" }, { transform: "scale(1.12)", offset: .7 }, { transform: "scale(1)" }],
          { duration: 700, easing: "ease-out" }
        )
      : null;
  });

  document.getElementById("back-gallery").addEventListener("click", () => {
    confirmation.hidden = true;
    show(gallery);
  });

  renderGallery(people);
})();
