(() => {
  const $ = (id) => document.getElementById(id);
  const games = [];
  function add(a, name, img, description, topic) {
    const slug = a.pathname.split("/")[2];
    // Suggested starting ages and difficulty, based on the opening levels.
    const easy =
      "flow dice rocket snake two-by-two birds-on-a-wire secret-knock snowfall-piano hum-the-dragon rain-check long-dog sweet-revenge cute-as-a-button ducks-in-a-row counting-sheep cold-shoulder lightbloom going-down saucer-serenade goat-in-a-coat".split(
        " ",
      );
    const hard =
      "lost-in-the-noise dont-look-yet strings-attached crash-course weak-at-the-knees poles-apart special-delivery thick-as-thieves fieldwork light-eater slippery-slope fat-chance chord-detective the-way-home grand-staff-hotel both-paws doomish dead-rail bull-at-a-gate".split(
        " ",
      );
    const level = easy.includes(slug)
      ? "Easy"
      : hard.includes(slug)
        ? "Hard"
        : "Medium";
    const age =
      ["doomish", "dead-rail", "after-you"].includes(slug)
        ? 13
        : slug === "goat-in-a-coat"
        ? 3
        : level === "Easy"
          ? 6
          : level === "Hard"
            ? 12
            : 9;
    const players = [
      "two-by-two",
      "birds-on-a-wire",
      "gravity-duel",
      "bad-day-for-hats",
      "pop-goes-the-weasel",
      "cut-to-the-quick",
    ].includes(slug)
      ? 2
      : ["dice", "cold-feet"].includes(slug)
        ? 3
        : 1;
    games.push({
      slug,
      name,
      img,
      topic,
      level,
      age,
      players,
      text: [name, topic, description, slug].join(" ").toLowerCase(),
    });
  }
  const hero = document.querySelectorAll(".hero .more a");
  add(
    hero[0],
    "Earth",
    "/games/img/earth.webp",
    "Spin the globe and dive into a city",
    "Geography",
  );
  add(
    hero[1],
    "Any City Madness",
    "/games/img/any-city.webp",
    "Drive real streets around the world",
    "Geography",
  );
  const ski = document.querySelector(".ski-feature");
  add(
    ski,
    ski.querySelector("h2").textContent,
    ski.querySelector("img").src,
    ski.querySelector("p").textContent + " skiing slalom snow racing",
    "Arcade and more",
  );
  for (const card of document.querySelectorAll(".group a.item")) {
    const heading = card.parentElement.previousElementSibling;
    const group = card.closest(".group").querySelector("h2").textContent;
    add(
      card,
      card.querySelector("h3,h4").textContent,
      card.querySelector("img").src,
      card.querySelector("p").textContent,
      group + (heading.matches(".topic") ? " · " + heading.textContent : ""),
    );
  }
  const lists = { stars: [], recent: [] };
  for (const key in lists) {
    try {
      const data = JSON.parse(localStorage.getItem("games." + key));
      if (Array.isArray(data)) lists[key] = data;
    } catch {}
  }
  function save(key) {
    try {
      localStorage.setItem("games." + key, JSON.stringify(lists[key]));
    } catch {
      $("finder").querySelector("small").textContent =
        "Age and difficulty are estimates. Storage unavailable, changes last for this visit.";
    }
  }
  document.addEventListener("click", (event) => {
    const slug = event.target.closest("a")?.pathname.split("/")[2];
    if (games.some((g) => g.slug === slug)) {
      lists.recent = [slug, ...lists.recent.filter((x) => x !== slug)].slice(
        0,
        12,
      );
      save("recent");
    }
  });
  const fields = ["query", "age", "level", "players", "collection"];
  let visible = [];
  function render(pick) {
    const words = $("query").value.toLowerCase().trim().split(/\s+/);
    const key = $("collection").value;
    visible = games.filter(
      (g) =>
        words.every((w) => g.text.includes(w)) &&
        g.age <= +$("age").value &&
        (!$("level").value || $("level").value === g.level) &&
        (!$("players").value || g.players === +$("players").value) &&
        (!key || lists[key].includes(g.slug)),
    );
    if (key === "recent")
      visible.sort(
        (a, b) => lists.recent.indexOf(a.slug) - lists.recent.indexOf(b.slug),
      );
    $("daily").hidden = pick !== "today";
    if (pick === "today") {
      const date = new Date();
      const day = Math.floor(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) /
          86400000,
      );
      const pool = games.filter(
        (g) => g.topic.startsWith("Physics") || g.topic.startsWith("Math"),
      );
      visible = [pool[day % pool.length]];
      $("daily").textContent =
        "Today’s challenge · Finish one level of " +
        visible[0].name +
        " without a hint.";
    }
    if (pick === "random" && visible.length)
      visible = [visible[Math.floor(Math.random() * visible.length)]];
    $("matches").textContent = visible.length
      ? visible.length + (visible.length === 1 ? " game" : " games")
      : "No games here yet. Try clearing filters.";
    $("random").disabled = !visible.length;
    $("results").replaceChildren();
    for (const g of visible) {
      const row = document.createElement("article");
      const starred = lists.stars.includes(g.slug);
      row.innerHTML =
        '<a href="/games/' +
        g.slug +
        '/"><img loading="lazy" alt=""><span><strong></strong><small></small></span></a><button aria-pressed="' +
        starred +
        '">' +
        (starred ? "★" : "☆") +
        "</button>";
      row.querySelector("img").src = g.img;
      row.querySelector("strong").textContent = g.name;
      row.querySelector("small").textContent =
        g.topic +
        " · " +
        g.level +
        " · " +
        g.age +
        "+" +
        (g.players === 2 ? " · 2 players" : g.players === 3 ? " · Group" : "");
      const star = row.querySelector("button");
      star.setAttribute("aria-label", "Favourite " + g.name);
      star.onclick = () => {
        const active = lists.stars.includes(g.slug);
        lists.stars = active
          ? lists.stars.filter((s) => s !== g.slug)
          : [g.slug, ...lists.stars];
        save("stars");
        if (key === "stars") render();
        else {
          star.textContent = active ? "☆" : "★";
          star.setAttribute("aria-pressed", !active);
        }
      };
      $("results").append(row);
    }
  }
  for (const id of fields) $(id).oninput = () => render();
  function reset() {
    for (const id of fields) $(id).value = id === "age" ? "99" : "";
  }
  $("today").onclick = () => {
    reset();
    render("today");
  };
  $("random").onclick = () => render("random");
  $("reset").onclick = () => {
    reset();
    render();
  };
  $("find").hidden = false;
  $("find").onclick = () => {
    render();
    $("finder").showModal();
    $("finder").scrollTop = 0;
  };
  $("dismiss").onclick = () => $("finder").close();
})();
