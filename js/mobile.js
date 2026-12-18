(function () {
  "strict";

  const people = window.MEMOIRES_DATA;
  const home = document.getElementById("mobile-home");
  const gallery = document.getElementById("mobile-gallery");
  const story = document.getElementById("mobile-story");
  const confirmation = document.getElementById("share-confirmation");
  const grid = document.getElementById("gallery-grid");
  const search = document.getElementById("person-search");
  let selectedId = null;
  let sharedIndex = -1;
  let isSending = false;

  const statusElement = document.createElement("span");
  statusElement.className = "connection-status";
  statusElement.setAttribute("aria-live", "polite");
  document.querySelector(".mobile-header").appendChild(statusElement);

  window.MEMOIRES_SYNC.subscribeConnection((connection) => {
    statusElement.textContent = connection.connected
      ? "● En ligne"
      : connection.status.includes("Configuration") ? "○ Local uniquement" : "○ Hors ligne";
    statusElement.title = connection.status;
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
        <div class="gallery-card-copy" data-index="${String(people.indexOf(person) + 1).padStart(2, "0")}">
          <strong>${person.name}</strong>
          <span>${person.country} · ${person.dates}</span>
        </div>`;
      card.addEventListener("click", () => openStory(person));
      grid.appendChild(card);
    });
  }

  function openStory(person) {
    selectedId = person.id;
    story.dataset.person = person.id;
    document.getElementById("mobile-story-portrait").src = person.portrait;
    document.getElementById("mobile-story-portrait").alt = `Portrait historique de ${person.name}`;
    document.getElementById("mobile-story-country").textContent = person.country;
    document.getElementById("mobile-story-dates").textContent = person.dates;
    document.getElementById("mobile-story-index").textContent =
      `${String(people.indexOf(person) + 1).padStart(2, "0")} / 05`;
    document.getElementById("story-name").textContent = person.name;
    document.getElementById("story-title").textContent = person.title;
    document.getElementById("story-anecdote").textContent = person.anecdote;
    document.getElementById("story-takeaway").textContent = `« ${person.takeaway} »`;
    const photoCredit = document.getElementById("mobile-story-credit");
    photoCredit.href = person.creditUrl;
    photoCredit.textContent = person.credit;

    const sources = document.getElementById("mobile-story-sources");
    sources.replaceChildren();
    person.sources.forEach((source) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = source.label;
      item.appendChild(link);
      sources.appendChild(item);
    });

    show(story);
    window.MEMOIRES_ANIMATIONS.replay(document.querySelector(".mobile-story-portrait"), "reveal-photo");
    window.MEMOIRES_ANIMATIONS.replay(document.querySelector(".mobile-story-copy"), "reveal-in");
    window.MEMOIRES_3D?.setPortrait(person.portrait);
  }

  function updateSharedStoryNavigation() {
    const person = people[sharedIndex];
    document.getElementById("shared-story-name").textContent =
      person ? person.name : "Aucune histoire n’est affichée.";
    document.getElementById("shared-story-index").textContent = person
      ? `${String(sharedIndex + 1).padStart(2, "0")} / ${String(people.length).padStart(2, "0")}`
      : `— / ${String(people.length).padStart(2, "0")}`;
    document.getElementById("previous-story").disabled =
      isSending || sharedIndex <= 0;
    document.getElementById("next-story").disabled =
      isSending || sharedIndex < 0 || sharedIndex >= people.length - 1;
    document.getElementById("back-gallery").disabled = isSending;
  }

  async function shareStory(index) {
    const person = people[index];
    if (!person || isSending) return;

    isSending = true;
    confirmation.hidden = false;
    document.getElementById("share-title").textContent = "Envoi en cours…";
    document.getElementById("share-status").textContent = "Connexion à l’écran en cours.";
    updateSharedStoryNavigation();

    try {
      const delivery = await window.MEMOIRES_SYNC.share(person.id);
      sharedIndex = index;
      selectedId = person.id;
      openStory(person);
      document.getElementById("share-title").textContent = delivery === "realtime"
        ? "Histoire envoyée sur le grand écran"
        : "Histoire partagée sur cet appareil";
      document.getElementById("share-status").textContent = window.MEMOIRES_SYNC.getStatus();

      const mark = document.querySelector(".confirmation-mark");
      if (mark.animate) {
        mark.animate(
          [{ transform: "scale(.2)" }, { transform: "scale(1.12)", offset: .7 }, { transform: "scale(1)" }],
          { duration: 700, easing: "ease-out" }
        );
      }
    } catch (error) {
      document.getElementById("share-title").textContent = "Le partage a échoué";
      document.getElementById("share-status").textContent = error.message;
    } finally {
      isSending = false;
      updateSharedStoryNavigation();
    }
  }

  const featuredPerson = people[0];
  document.getElementById("mobile-home-portrait").src = featuredPerson.portrait;
  document.getElementById("mobile-home-portrait").alt = `Portrait d'archive de ${featuredPerson.name}`;
  document.getElementById("mobile-home-name").textContent = featuredPerson.name;
  document.getElementById("mobile-home-country").textContent =
    `${featuredPerson.country} · ${featuredPerson.dates}`;
  window.MEMOIRES_3D?.setPortrait(featuredPerson.portrait);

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
    const selectedIndex = people.findIndex((person) => person.id === selectedId);
    if (selectedIndex >= 0) shareStory(selectedIndex);
  });

  document.getElementById("previous-story").addEventListener("click", () => {
    shareStory(sharedIndex - 1);
  });
  document.getElementById("next-story").addEventListener("click", () => {
    shareStory(sharedIndex + 1);
  });

  document.getElementById("back-gallery").addEventListener("click", () => {
    confirmation.hidden = true;
    show(gallery);
  });

  updateSharedStoryNavigation();
  renderGallery(people);
})();
