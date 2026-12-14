(() => {
  const DATA = window.GAME_DATA;
  const screenEl = document.querySelector("#screen");
  const progressLabel = document.querySelector("#progress-label");
  const toastEl = document.querySelector("#toast");
  const storageKey = "aventura-llamada-nosotros-v1";
  const chapterIcons = ["🎓", "🍔", "⛽", "💝"];
  const chapterGames = ["Memorama", "Encuentra los objetos", "Plataformas", "Arma la frase"];
  const phraseSolution = [
    { id: "siempre", word: "SIEMPRE" },
    { id: "vuelvo", word: "VUELVO" },
    { id: "a", word: "A" },
    { id: "elegirte", word: "ELEGIRTE" }
  ];
  const memoryFaces = ["📒", "📱", "📸", "💌", "🎓", "📚"];
  const objectTargets = [
    { id: "burger", icon: "🍔", name: "Hamburguesa", left: 16, top: 56 },
    { id: "ticket", icon: "🎟️", name: "Boleto de cine", left: 42, top: 19 },
    { id: "popcorn", icon: "🍿", name: "Palomitas", left: 68, top: 55 },
    { id: "chocolate", icon: "🍫", name: "Chocolate", left: 84, top: 22 }
  ];
  const clutter = [
    ["🪴", 10, 22], ["🧸", 29, 24], ["🕰️", 56, 25], ["🪟", 74, 14],
    ["📦", 26, 66], ["🧦", 54, 70], ["🧃", 77, 68], ["🪑", 91, 49]
  ];
  const gasConversation = [
    ["Él", "Oye, ¿podemos ir por gasolina?", "🙂"],
    ["Yo", "Sí, pero ¿no es peligroso que tengas gasolina en el carro?", "🤔"],
    ["Él", "¿Cómo?", "😅"],
    ["Yo", "Sí, pues la vas a traer en botes y es flamable.", "🤔"],
    ["Él", "No jajaja, o sea, ponerle gasolina al carro.", "😄"],
    ["Yo", "Ahhh jajaja, pensé que íbamos a ir a huachicolear.", "😳"],
    ["Él", "Ah, sí jajaja. Y de hecho traigo una pala en la cajuela.", "😏"],
    ["Yo", "¿Cómo?", "😱"],
    ["Él", "Sí, pues lo normal, ¿no?", "🙂"],
    ["Yo", "No.", "😨"],
    ["Él", "¡Es broma! JAJAJA.", "😂"]
  ];

  function readSaved() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return { completed: Array.isArray(saved.completed) ? saved.completed.filter(n => n >= 0 && n < 4) : [] };
    } catch { return { completed: [] }; }
  }
  const saved = readSaved();
  const state = {
    view: "home", completed: [...new Set(saved.completed)].sort(), level: 0,
    memoryDeck: [], memoryOpen: [], memoryMatched: [], memoryLocked: false,
    objectsFound: [], quizIndex: 0, quizChoice: null, quizMessage: "", quizCorrect: false,
    dialogueIndex: 0, treasureChoice: null, treasureMessage: "", codeMessage: "",
    phraseBuilt: [], phrasePool: [], phraseMessage: "", phraseWrong: false,
    platform: null, sound: false
  };
  let toastTimer;
  let memoryTimer;
  let audioContext;
  const heldKeys = new Set();
  const levelDefs = DATA.levels;

  function saveProgress() {
    try { localStorage.setItem(storageKey, JSON.stringify({ completed: state.completed })); } catch { /* el progreso solo se conserva en este navegador */ }
    updateProgressLabel();
  }
  function updateProgressLabel() {
    progressLabel.textContent = `${state.completed.length} de 4 recuerdos`;
  }
  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1900);
  }
  function playTone(frequency = 600) {
    if (!state.sound) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.frequency.value = frequency;
      osc.type = "sine";
      gain.gain.setValueAtTime(.045, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .16);
      osc.connect(gain).connect(audioContext.destination);
      osc.start();
      osc.stop(audioContext.currentTime + .17);
    } catch { /* el juego sigue funcionando si el navegador bloquea audio */ }
  }
  function updateButtonSound() {
    const button = document.querySelector("#sound-toggle");
    button.textContent = state.sound ? "♫" : "♪";
    button.setAttribute("aria-label", state.sound ? "Desactivar sonidos" : "Activar sonidos" );
    button.title = state.sound ? "Sonidos activados" : "Sonidos desactivados";
  }
  function finishMinigame() {
    stopPlatformer();
    beginQuiz();
  }
  function beginQuiz() {
    state.quizIndex = 0;
    state.quizChoice = null;
    state.quizCorrect = false;
    state.quizMessage = "";
    state.view = "quiz";
    render();
  }
  function startLevel(index) {
    if (index > 0 && !state.completed.includes(index - 1)) return;
    clearTimeout(memoryTimer);
    state.level = index;
    state.objectsFound = [];
    state.quizIndex = 0;
    state.quizChoice = null;
    state.quizCorrect = false;
    state.quizMessage = "";
    state.dialogueIndex = 0;
    if (index === 0) {
      const deck = memoryFaces.flatMap((face, pair) => [{ face, pair }, { face, pair }]);
      state.memoryDeck = deck.sort(() => Math.random() - .5);
      state.memoryOpen = [];
      state.memoryMatched = [];
      state.memoryLocked = false;
      state.view = "memory";
    } else if (index === 1) {
      state.view = "objects";
    } else if (index === 2) {
      state.view = "platform";
    } else {
      state.phraseBuilt = [];
      state.phrasePool = phraseSolution.map(item => item.id).sort(() => Math.random() - .5);
      state.phraseMessage = "";
      state.phraseWrong = false;
      state.view = "phrase";
    }
    render();
  }
  function renderHome() {
    return `<section class="hero">
      <div class="hero-copy">
        <div class="eyebrow">Una aventura que él preparó para mí</div>
        <h1>${DATA.title}</h1>
        <p>${DATA.subtitle}. Entre recuerdos, juegos sencillos y cuatro pistas, me espera una sorpresa preparada con mucho amor.</p>
        <button class="button" data-action="start">Comenzar aventura <span>♡</span></button>
        <p class="home-footnote">Cuatro capítulos · minijuegos cortitos · una sorpresa escondida</p>
      </div>
      <div class="hero-art" aria-label="Protagonista ilustrada">
        <span class="orb orb-one"></span><span class="orb orb-two"></span><span class="orb orb-three"></span>
        <img src="avatar-elegido.png" alt="Avatar ilustrado de cabello rizado, lentes y chaqueta de mezclilla" />
      </div>
    </section>`;
  }
  function renderMap() {
    const cards = levelDefs.map((level, index) => {
      const unlocked = index === 0 || state.completed.includes(index - 1);
      const done = state.completed.includes(index);
      return `<button class="level-card" data-level="${index}" ${unlocked ? "" : "disabled"}>
        <span class="level-state" aria-label="${done ? "Completado" : unlocked ? "Disponible" : "Bloqueado"}">${done ? "✓" : unlocked ? "✦" : "🔒"}</span>
        <span class="level-number">CAPÍTULO 0${index + 1}</span>
        <span class="level-emoji">${chapterIcons[index]}</span>
        <strong>${level.title}</strong>
        <small>${level.subtitle}</small>
      </button>`;
    }).join("");
    return `<div>
      <div class="section-heading"><div class="eyebrow">El mapa de nuestra historia</div><h2>¿Qué recuerdo quiero revivir?</h2><p>Cada capítulo me acerca a la siguiente parte de nuestra historia.</p></div>
      <div class="map-grid">${cards}</div>
      <div class="map-bottom"><span>♡ ${state.completed.length} / 4 recuerdos desbloqueados</span><button class="button ghost" data-action="home">Volver al inicio</button></div>
    </div>`;
  }
  function renderMemory() {
    const allMatched = state.memoryMatched.length === state.memoryDeck.length;
    const cards = state.memoryDeck.map((card, index) => {
      const matched = state.memoryMatched.includes(index);
      const open = state.memoryOpen.includes(index) || matched;
      return `<button class="memory-card ${open ? "is-open" : ""} ${matched ? "is-matched" : ""}" data-card="${index}" aria-label="${open ? card.face : "Tarjeta de recuerdo"}" ${matched ? "disabled" : ""}>${open ? card.face : "♡"}</button>`;
    }).join("");
    return `<article class="game-panel">
      <div class="game-heading"><div><div class="eyebrow">Capítulo 01 · El comienzo</div><h2>Memorama de recuerdos</h2><p>Voy a encontrar las parejas que nos acercaron.</p></div><span class="pill">${state.memoryMatched.length / 2} / 6 parejas</span></div>
      <div class="memory-grid">${cards}</div>
      <div class="game-status">${allMatched ? "¡Encontré todas las parejas! Un recuerdo especial me espera." : "Volteo dos tarjetas para descubrir cada pareja."}</div>
      <div class="game-actions">${allMatched ? `<button class="button" data-action="continue-game">Seguir al recuerdo <span>→</span></button>` : `<button class="button secondary" data-action="map">Salir al mapa</button>`}</div>
    </article>`;
  }
  function renderObjects() {
    const done = state.objectsFound.length === objectTargets.length;
    const targets = objectTargets.map(item => {
      const found = state.objectsFound.includes(item.id);
      return `<button class="target-object ${found ? "found" : ""}" style="left:${item.left}%;top:${item.top}%" data-object="${item.id}" aria-label="${found ? `${item.name}, encontrado` : "Objeto escondido"}" ${found ? "disabled" : ""}>${item.icon}</button>`;
    }).join("");
    const decorations = clutter.map(([icon, left, top]) => `<span class="decor-object" style="left:${left}%;top:${top}%" aria-hidden="true">${icon}</span>`).join("");
    const chips = objectTargets.map(item => `<span class="object-chip ${state.objectsFound.includes(item.id) ? "found" : ""}">${item.icon} ${item.name}</span>`).join("");
    return `<article class="game-panel">
      <div class="game-heading"><div><div class="eyebrow">Capítulo 02 · Nuestra primera cita</div><h2>Encuentro el recuerdo</h2><p>Encuentro las cuatro cosas de nuestra salida antes del cine.</p></div><span class="pill">${state.objectsFound.length} / 4 encontradas</span></div>
      <div class="object-board" aria-label="Escena de una habitación con objetos escondidos"><span class="shelf"></span>${decorations}${targets}</div>
      <div class="object-list">${chips}</div>
      <div class="game-status">${done ? "¡Misión completada! Sobrevivimos a nuestra primera cita. 🍔" : "Las cuatro cosas de la cita están mezcladas con lo demás."}</div>
      <div class="game-actions">${done ? `<button class="button" data-action="continue-game">Seguir con las preguntas <span>→</span></button>` : `<button class="button secondary" data-action="map">Salir al mapa</button>`}</div>
    </article>`;
  }
  function renderPlatform() {
    const isFinal = state.level === 3;
    const heading = isFinal ? "Mi último paseo" : "La parada por gasolina";
    const helper = isFinal ? "Salto, recojo corazones y llego al cofre." : "Me muevo, salto los conos y recojo corazones hasta la gasolinera.";
    return `<article class="game-panel">
      <div class="game-heading"><div><div class="eyebrow">Capítulo 0${state.level + 1} · ${chapterGames[state.level]}</div><h2>${heading}</h2><p>${helper}</p></div><span class="pill">${isFinal ? "💝 misión final" : "⛽ misión"}</span></div>
      <div class="platform-wrap">
        <canvas id="platform-canvas" class="platform-canvas" width="960" height="330" aria-label="Juego de plataformas: las flechas me mueven y espacio me hace saltar."></canvas>
        <div class="platform-hud"><span id="platform-hud-left">♡ 0 / 3 corazones</span><span id="platform-hud-right">Avanzo hasta la meta →</span></div>
      </div>
      <div class="touch-controls" aria-label="Controles táctiles">
        <button class="touch-button" data-key="left" aria-label="Mover a la izquierda">←</button>
        <button class="touch-button" data-key="right" aria-label="Mover a la derecha">→</button>
        <button class="touch-button jump" data-key="jump">SALTAR</button>
      </div>
      <p class="small-note center">Controles: ← → y espacio. Si choco con algo, lo intento de nuevo.</p>
      <div class="game-actions"><button class="button secondary" data-action="map">Salir al mapa</button></div>
    </article>`;
  }
  function renderPhrase() {
    const wordById = Object.fromEntries(phraseSolution.map(item => [item.id, item.word]));
    const correct = state.phraseBuilt.length === phraseSolution.length && state.phraseBuilt.every((id, index) => id === phraseSolution[index].id);
    const slots = phraseSolution.map((_, index) => {
      const id = state.phraseBuilt[index];
      if (!id) return `<span class="phrase-slot empty">·</span>`;
      return `<button class="phrase-slot" data-phrase-remove="${id}">${wordById[id]}</button>`;
    }).join("");
    const pool = state.phrasePool.map(id => `<button class="phrase-word" data-phrase-add="${id}">${wordById[id]}</button>`).join("");
    const ready = state.phraseBuilt.length === phraseSolution.length && !correct;
    return `<article class="game-panel">
      <div class="game-heading"><div><div class="eyebrow">Capítulo 04 · Nuestro pequeño universo</div><h2>Arma la frase</h2><p>Ordeno las palabras hasta que digan lo que él me diría otra vez.</p></div><span class="pill">${state.phraseBuilt.length} / ${phraseSolution.length}</span></div>
      <div class="phrase-stage ${state.phraseWrong ? "is-wrong" : ""}"><div class="phrase-line">${slots}</div><div class="phrase-pool">${pool}</div></div>
      <div class="game-status">${correct ? "La frase ya está completa." : state.phraseMessage || "Toco una palabra para colocarla y otra vez para regresarla."}</div>
      <div class="game-actions">${correct ? `<button class="button" data-action="continue-game">Seguir con las preguntas <span>→</span></button>` : `${ready ? `<button class="button" data-action="check-phrase">Comprobar frase</button>` : ""}<button class="button secondary" data-action="map">Salir al mapa</button>`}</div>
    </article>`;
  }
  function renderDialogue() {
    const line = gasConversation[state.dialogueIndex];
    const speaker = line[0];
    const last = state.dialogueIndex === gasConversation.length - 1;
    return `<article class="game-panel">
      <div class="game-heading"><div><div class="eyebrow">Recuerdo desbloqueado</div><h2>La parada por gasolina</h2><p>La anécdota que todavía me hace reír.</p></div><span class="pill">⛽ ♥</span></div>
      <div class="dialogue-stage">
        <img class="dialogue-avatar" src="avatar-elegido.png" alt="${line[0] === "Yo" ? "La protagonista responde" : "La protagonista escucha"}" />
        <div><div class="speech"><div class="speech-speaker">${speaker} ${line[2]}</div><p>${line[1]}</p></div><div class="game-actions">${last ? `<button class="button" data-action="dialogue-next">Completar recuerdo <span>♡</span></button>` : `<button class="button" data-action="dialogue-next">Siguiente <span>→</span></button>`}</div></div>
      </div>
      <div class="game-status">${state.dialogueIndex + 1} / ${gasConversation.length}</div>
    </article>`;
  }
  function renderQuiz() {
    const questions = levelDefs[state.level].questions;
    const question = questions[state.quizIndex];
    const pct = Math.round((state.quizIndex / questions.length) * 100);
    const answers = question.options.map((option, index) => {
      const selected = state.quizChoice === index;
      return `<button class="answer-option ${selected ? (state.quizCorrect ? "correct" : "selected") : ""}" data-answer="${index}">${option}</button>`;
    }).join("");
    return `<article class="game-panel">
      <div class="game-heading"><div><div class="eyebrow">Después del minijuego</div><h2>¿Cuánto recuerdo de nuestra historia?</h2><p>Respondo desde lo que vivimos.</p></div><span class="pill">${state.quizIndex + 1} / ${questions.length}</span></div>
      <div class="quiz-progress"><span style="width:${pct}%"></span></div>
      <div class="question">${question.text}</div>
      <div class="answer-list">${answers}</div>
      <div class="feedback ${state.quizCorrect ? "good" : "try-again"}">${state.quizMessage}</div>
      <div class="game-actions">${state.quizCorrect ? `<button class="button" data-action="quiz-next">${state.quizIndex + 1 === questions.length ? "Descubrir mi pista" : "Siguiente pregunta"} <span>→</span></button>` : `<button class="button secondary" data-action="map">Salir al mapa</button>`}</div>
    </article>`;
  }
  function renderReward() {
    const level = levelDefs[state.level];
    const clue = DATA.clues[state.level];
    return `<div class="center">
      <div class="eyebrow">Capítulo 0${state.level + 1} completado</div><h2>Un recuerdo para guardar</h2>
      <p>${level.reward} <span class="sparkle">✦</span></p>
      <div class="reward-card"><div class="reward-icon">${chapterIcons[state.level]}</div><div class="eyebrow">Pista ${state.level + 1} de 4</div><blockquote>“${clue}”</blockquote><p>${level.questions[level.questions.length - 1].note}</p></div>
      <figure class="photo-frame" id="photo-frame"><img src="${DATA.memoryPhoto}" alt="Un recuerdo especial de los dos" /></figure>
      <div class="stack" style="margin-top:22px"><button class="button" data-action="reward-next">${state.level === 3 ? "Reunir todas las pistas" : "Seguir la aventura"} <span>→</span></button><button class="button ghost" data-action="map">Volver al mapa</button></div>
    </div>`;
  }
  function renderTreasure() {
    const clues = DATA.clues.map((clue, index) => `<article class="clue-card"><span class="clue-number">Pista 0${index + 1}</span><p>${clue}</p></article>`).join("");
    const options = DATA.treasureOptions.map((option, index) => `<button class="answer-option ${state.treasureChoice === index ? "selected" : ""}" data-treasure-answer="${index}">${option}</button>`).join("");
    return `<article class="game-panel">
      <div class="section-heading"><div class="eyebrow">La búsqueda final</div><h2>Mi última misión comienza ahora</h2><p>Reuní las cuatro pistas. ¿Dónde creo que él escondió mi sorpresa?</p></div>
      <div class="clue-list">${clues}</div>
      <div class="treasure-question"><h3>¿Dónde crees que está?</h3><div class="answer-list">${options}</div><div class="feedback ${state.treasureMessage.startsWith("¡Sí") ? "good" : "try-again"}">${state.treasureMessage}</div><div class="game-actions"><button class="button" data-action="check-treasure" ${state.treasureChoice === null ? "disabled" : ""}>Comprobar respuesta <span>♡</span></button></div></div>
    </article>`;
  }
  function renderCode() {
    return `<div class="center"><div class="eyebrow">¡Sorpresa encontrada!</div><h2>El regalo tiene la última llave</h2><p>Cuando encuentre el detalle escondido, escribiré la palabra que él dejó para mí.</p>
      <form id="code-form" class="inline-form" style="max-width:490px;margin:22px auto 8px"><input id="code-input" class="text-input" autocomplete="off" placeholder="La palabra secreta" aria-label="Palabra secreta" /><button class="button" type="submit">Abrir video</button></form>
      <div class="feedback try-again">${state.codeMessage}</div><p class="small-note">Puede ser más de una palabra. Está junto a mi sorpresa.</p></div>`;
  }
  function renderEnding() {
    return `<div class="center"><div class="eyebrow">Fin de la aventura · comienzo de algo más</div><h2>Llegué al final de nuestra aventura</h2>
      <div class="video-wrap"><video id="final-video" controls playsinline preload="metadata" hidden><source src="${DATA.finalVideo}" type="video/mp4" /></video><div id="video-placeholder" class="video-placeholder"><div class="video-icon">🎬</div><h3>Aquí empieza nuestro video</h3><p>El video que él preparó aparecerá en este espacio.</p></div></div>
      <div class="letter">${DATA.finalLetter}<div style="margin-top:12px;color:var(--pink-strong)">Con todo mi amor ♥</div></div>
      <div class="stack"><button class="button secondary" data-action="map">Volver a nuestros recuerdos</button></div></div>`;
  }

  function stopPlatformer() {
    if (state.platform?.frameId) cancelAnimationFrame(state.platform.frameId);
    if (state.platform) {
      state.platform.active = false;
      state.platform.cleanup?.();
    }
    heldKeys.clear();
  }
  function render() {
    stopPlatformer();
    updateProgressLabel();
    const views = { home: renderHome, map: renderMap, memory: renderMemory, objects: renderObjects, platform: renderPlatform, phrase: renderPhrase, dialogue: renderDialogue, quiz: renderQuiz, reward: renderReward, treasure: renderTreasure, code: renderCode, ending: renderEnding };
    screenEl.innerHTML = (views[state.view] || renderHome)();
    updateButtonSound();
    if (state.view === "platform") startPlatformer();
    if (state.view === "reward") {
      const image = document.querySelector("#photo-frame img");
      image.addEventListener("load", () => { document.querySelector("#photo-frame").style.display = "block"; });
      image.addEventListener("error", () => { document.querySelector("#photo-frame").remove(); });
    }
    if (state.view === "ending") {
      const video = document.querySelector("#final-video");
      video.addEventListener("loadedmetadata", () => { video.hidden = false; document.querySelector("#video-placeholder").hidden = true; });
      video.addEventListener("error", () => { video.hidden = true; document.querySelector("#video-placeholder").hidden = false; });
      video.load();
    }
  }

  function startPlatformer() {
    const canvas = document.querySelector("#platform-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const finalLevel = state.level === 3;
    const worldWidth = 1280;
    const floorY = 273;
    const avatar = new Image();
    avatar.src = "Avatar.png";
    state.platform = {
      active: true, x: 42, y: floorY - 82, vx: 0, vy: 0, width: 53, height: 78,
      grounded: true, hearts: [], collected: 0, camera: 0, lastTime: 0,
      obstacles: [{ x: 255, y: floorY - 40, w: 43, h: 40 }, { x: 482, y: floorY - 46, w: 46, h: 46 }, { x: 720, y: floorY - 40, w: 43, h: 40 }, { x: 946, y: floorY - 48, w: 48, h: 48 }],
      platforms: [{ x: 340, y: 221, w: 98, h: 14 }, { x: 575, y: 190, w: 112, h: 14 }, { x: 820, y: 216, w: 106, h: 14 }]
    };
    const platform = state.platform;
    const heartXs = [155, 310, 410, 535, 650, 770, 885, 1030, 1150];
    platform.hearts = heartXs.map((x, index) => ({ x, y: [210, 195, 165, 185, 138, 190, 165, 178, 205][index], found: false }));
    const leftButton = document.querySelector('[data-key="left"]');
    const rightButton = document.querySelector('[data-key="right"]');
    const jumpButton = document.querySelector('[data-key="jump"]');
    const bindHold = (button, key) => {
      button.addEventListener("pointerdown", event => { event.preventDefault(); heldKeys.add(key); if (key === "jump") jump(); });
      for (const evt of ["pointerup", "pointerleave", "pointercancel"]) button.addEventListener(evt, () => heldKeys.delete(key));
    };
    bindHold(leftButton, "left"); bindHold(rightButton, "right"); bindHold(jumpButton, "jump");
    function jump() { if (platform.grounded) { platform.vy = -12.2; platform.grounded = false; playTone(720); } }
    function keyDown(event) {
      if (state.view !== "platform") return;
      const key = event.key.toLowerCase();
      if (["arrowleft", "arrowright", " ", "arrowup", "a", "d", "w"].includes(key)) event.preventDefault();
      if (key === "arrowleft" || key === "a") heldKeys.add("left");
      if (key === "arrowright" || key === "d") heldKeys.add("right");
      if (key === " " || key === "arrowup" || key === "w") { heldKeys.add("jump"); jump(); }
    }
    function keyUp(event) {
      const key = event.key.toLowerCase();
      if (key === "arrowleft" || key === "a") heldKeys.delete("left");
      if (key === "arrowright" || key === "d") heldKeys.delete("right");
      if ([" ", "arrowup", "w"].includes(key)) heldKeys.delete("jump");
    }
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    const resizeObserver = new ResizeObserver(() => draw());
    resizeObserver.observe(canvas);
    platform.cleanup = () => { window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp); resizeObserver.disconnect(); };

    function draw() {
      if (!platform.active) return;
      const w = canvas.width, h = canvas.height;
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#9885be"); sky.addColorStop(.65, "#e5aac4"); sky.addColorStop(1, "#f1c9b6");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,246,222,.88)"; ctx.beginPath(); ctx.arc(770 - platform.camera * .08, 58, 28, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 32; i++) {
        const sx = ((i * 131 - platform.camera * .16) % (w + 40) + w + 40) % (w + 40);
        const sy = 20 + (i * 53) % 120;
        ctx.fillStyle = i % 3 ? "rgba(255,255,255,.62)" : "rgba(255,230,169,.8)";
        ctx.fillRect(sx, sy, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
      }
      ctx.fillStyle = "#83729e"; ctx.beginPath(); ctx.moveTo(0, 220); ctx.quadraticCurveTo(230, 128, 490, 224); ctx.quadraticCurveTo(700, 143, 960, 220); ctx.lineTo(960, h); ctx.lineTo(0, h); ctx.fill();
      ctx.fillStyle = "#66547e"; ctx.beginPath(); ctx.moveTo(0, 251); ctx.quadraticCurveTo(240, 184, 510, 252); ctx.quadraticCurveTo(710, 190, 960, 246); ctx.lineTo(960, h); ctx.lineTo(0, h); ctx.fill();
      ctx.fillStyle = "#5b4657"; ctx.fillRect(0, floorY, w, h - floorY);
      ctx.fillStyle = "#c18b80"; ctx.fillRect(0, floorY, w, 9);
      ctx.fillStyle = "rgba(247,220,187,.25)";
      for (let x = -(platform.camera % 86); x < w; x += 86) ctx.fillRect(x, floorY + 26, 39, 3);
      const screenX = x => x - platform.camera;
      platform.platforms.forEach(p => { if (screenX(p.x) < w && screenX(p.x + p.w) > 0) { ctx.fillStyle = "#765766"; ctx.fillRect(screenX(p.x), p.y, p.w, p.h); ctx.fillStyle = "#e9b7a7"; ctx.fillRect(screenX(p.x), p.y, p.w, 5); } });
      platform.obstacles.forEach((o, i) => {
        const x = screenX(o.x); if (x < -o.w || x > w) return;
        ctx.fillStyle = i % 2 ? "#987c92" : "#866b83"; ctx.beginPath(); ctx.moveTo(x, o.y + o.h); ctx.lineTo(x + o.w / 2, o.y); ctx.lineTo(x + o.w, o.y + o.h); ctx.fill();
        ctx.fillStyle = "#f4d4d7"; ctx.fillRect(x + o.w / 2 - 2, o.y + 12, 4, 4);
      });
      platform.hearts.forEach(heart => {
        if (heart.found) return;
        const x = screenX(heart.x); if (x < -20 || x > w + 20) return;
        ctx.font = "25px sans-serif"; ctx.textAlign = "center"; ctx.fillText("♥", x, heart.y + Math.sin(Date.now() / 230 + x) * 3); 
      });
      const goalX = screenX(1130);
      if (goalX < w + 100) {
        if (finalLevel) {
          ctx.fillStyle = "#80516e"; ctx.fillRect(goalX, floorY - 48, 64, 48); ctx.fillStyle = "#f5d796"; ctx.fillRect(goalX + 5, floorY - 55, 54, 10); ctx.fillStyle = "#ffecb8"; ctx.fillText("♡", goalX + 32, floorY - 20);
        } else {
          ctx.fillStyle = "#e6d8d0"; ctx.fillRect(goalX + 14, floorY - 69, 36, 69); ctx.fillStyle = "#d27b91"; ctx.fillRect(goalX + 9, floorY - 74, 46, 10); ctx.fillStyle = "#694a73"; ctx.fillRect(goalX + 20, floorY - 53, 25, 22); ctx.fillStyle = "#f4d796"; ctx.fillText("⛽", goalX + 32, floorY - 38);
        }
      }
      const px = screenX(platform.x);
      ctx.fillStyle = "rgba(35,25,46,.23)"; ctx.beginPath(); ctx.ellipse(px + 28, floorY + 2, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
      if (avatar.complete && avatar.naturalWidth) {
        const sx = avatar.naturalWidth * .14;
        const sy = avatar.naturalHeight * .1;
        const sw = avatar.naturalWidth * .6;
        const sh = avatar.naturalHeight * .9;
       // Calidad de imagen
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      
      // Dimensiones del avatar
      const avatarWidth = 70;
      const avatarHeight = 105;
      
      // Centrar el personaje y apoyar sus pies en el suelo
      const avatarX = px + (platform.width - avatarWidth) / 2;
      const avatarY = platform.y + platform.height - avatarHeight;
      
      // Dibujar imagen completa
      ctx.drawImage(
        avatar,
        avatarX,
        avatarY,
        avatarWidth,
        avatarHeight
      );
      }
      else { ctx.fillStyle = "#f4d0bf"; ctx.beginPath(); ctx.arc(px + 26, platform.y + 20, 17, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#191721"; ctx.fillRect(px + 9, platform.y + 5, 34, 11); }
    }
    function tick(timestamp) {
      if (!platform.active) return;
      const dt = Math.min((timestamp - (platform.lastTime || timestamp)) / 16.67, 2);
      platform.lastTime = timestamp;
      const oldY = platform.y;
      platform.vx = (heldKeys.has("right") ? 3.5 : 0) - (heldKeys.has("left") ? 3.5 : 0);
      platform.x = Math.max(0, Math.min(worldWidth - platform.width, platform.x + platform.vx * dt));
      platform.vy += .68 * dt;
      platform.y += platform.vy * dt;
      platform.grounded = false;
      if (platform.y + platform.height >= floorY) { platform.y = floorY - platform.height; platform.vy = 0; platform.grounded = true; }
      platform.platforms.forEach(p => {
        const overlapsX = platform.x + platform.width > p.x && platform.x < p.x + p.w;
        const crossedTop = oldY + platform.height <= p.y + 4 && platform.y + platform.height >= p.y;
        if (overlapsX && crossedTop && platform.vy >= 0) { platform.y = p.y - platform.height; platform.vy = 0; platform.grounded = true; }
      });
      platform.obstacles.forEach(o => {
        const collidesX = platform.x + platform.width - 8 > o.x && platform.x + 8 < o.x + o.w;
        const collidesY = platform.y + platform.height > o.y + 7;
        if (collidesX && collidesY) {
          platform.x = Math.max(0, o.x - platform.width - 5);
          platform.vx = 0;
      if (Date.now() - (platform.lastBump || 0) > 1200) { platform.lastBump = Date.now(); showToast("Casi choco. Vuelvo a saltar el obstáculo ✨"); }
        }
      });
      platform.hearts.forEach(heart => {
        if (!heart.found && Math.abs(platform.x + platform.width / 2 - heart.x) < 31 && Math.abs(platform.y + platform.height / 2 - heart.y) < 40) {
          heart.found = true; platform.collected++; playTone(820);
          document.querySelector("#platform-hud-left").textContent = `♡ ${platform.collected} / 3 corazones`;
        }
      });
      platform.camera = Math.max(0, Math.min(worldWidth - canvas.width, platform.x - 175));
      document.querySelector("#platform-hud-right").textContent = platform.collected >= 3 ? "¡Meta desbloqueada! →" : "Recojo 3 corazones →";
      draw();
      if (platform.x > 1105 && platform.collected >= 3) {
        platform.active = false;
        if (platform.cleanup) platform.cleanup();
        if (state.level === 2) { state.dialogueIndex = 0; state.view = "dialogue"; render(); }
        else beginQuiz();
        return;
      }
      if (platform.x > 1105 && platform.collected < 3) platform.x = 1104;
      platform.frameId = requestAnimationFrame(tick);
    }
    draw();
    platform.frameId = requestAnimationFrame(tick);
  }

  screenEl.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.action === "start") { state.view = "map"; render(); return; }
    if (button.dataset.action === "home") { state.view = "home"; render(); return; }
    if (button.dataset.action === "map") { clearTimeout(memoryTimer); state.view = "map"; render(); return; }
    if (button.dataset.level !== undefined) { startLevel(Number(button.dataset.level)); return; }
    if (button.dataset.card !== undefined && !state.memoryLocked) {
      const index = Number(button.dataset.card);
      if (state.memoryOpen.includes(index) || state.memoryMatched.includes(index)) return;
      state.memoryOpen.push(index); playTone(500);
      if (state.memoryOpen.length === 2) {
        const [a, b] = state.memoryOpen;
        if (state.memoryDeck[a].pair === state.memoryDeck[b].pair) {
          state.memoryMatched.push(a, b); state.memoryOpen = []; playTone(760);
        } else {
          state.memoryLocked = true;
          memoryTimer = setTimeout(() => { if (state.view !== "memory") return; state.memoryOpen = []; state.memoryLocked = false; render(); }, 720);
        }
      }
      render(); return;
    }
    if (button.dataset.object) {
      if (!state.objectsFound.includes(button.dataset.object)) { state.objectsFound.push(button.dataset.object); playTone(730); render(); }
      return;
    }
    if (button.dataset.phraseAdd) {
      const id = button.dataset.phraseAdd;
      if (state.phraseBuilt.length >= phraseSolution.length) return;
      state.phrasePool = state.phrasePool.filter(item => item !== id);
      state.phraseBuilt.push(id);
      state.phraseMessage = "";
      state.phraseWrong = false;
      playTone(540);
      render();
      return;
    }
    if (button.dataset.phraseRemove) {
      const id = button.dataset.phraseRemove;
      state.phraseBuilt = state.phraseBuilt.filter(item => item !== id);
      state.phrasePool.push(id);
      state.phraseMessage = "";
      state.phraseWrong = false;
      render();
      return;
    }
    if (button.dataset.action === "check-phrase") {
      const correct = state.phraseBuilt.length === phraseSolution.length && state.phraseBuilt.every((id, index) => id === phraseSolution[index].id);
      state.phraseWrong = !correct;
      state.phraseMessage = correct ? "Así es. Siempre vuelvo a elegirte." : "Casi… ese orden todavía no es el nuestro.";
      playTone(correct ? 780 : 300);
      render();
      return;
    }
    if (button.dataset.action === "continue-game") {
      if (state.level === 2) { state.dialogueIndex = 0; state.view = "dialogue"; render(); }
      else finishMinigame();
      return;
    }
    if (button.dataset.action === "dialogue-next") {
      if (state.dialogueIndex < gasConversation.length - 1) { state.dialogueIndex++; render(); }
      else { beginQuiz(); }
      return;
    }
    if (button.dataset.answer !== undefined) {
      if (state.quizCorrect) return;
      const index = Number(button.dataset.answer);
      const question = levelDefs[state.level].questions[state.quizIndex];
      state.quizChoice = index;
      if (question.answer === null) {
        state.quizCorrect = true; state.quizMessage = "¡Anotado! La respuesta correcta de esta pregunta todavía está pendiente de confirmar."; playTone(780);
      } else if (index === question.answer) {
        state.quizCorrect = true; state.quizMessage = `¡Sí! ${question.note}`; playTone(780);
      } else {
        state.quizCorrect = false; state.quizMessage = "Casi… lo pienso un poquito más y vuelvo a intentarlo."; playTone(300);
      }
      render(); return;
    }
    if (button.dataset.action === "quiz-next") {
      if (state.quizIndex < levelDefs[state.level].questions.length - 1) {
        state.quizIndex++; state.quizChoice = null; state.quizCorrect = false; state.quizMessage = ""; render();
      } else {
        if (!state.completed.includes(state.level)) state.completed.push(state.level);
        state.completed.sort(); saveProgress(); state.view = "reward"; render();
      }
      return;
    }
    if (button.dataset.action === "reward-next") {
      state.view = state.level === 3 ? "treasure" : "map";
      state.treasureChoice = null; state.treasureMessage = ""; render(); return;
    }
    if (button.dataset.treasureAnswer !== undefined) {
      state.treasureChoice = Number(button.dataset.treasureAnswer); state.treasureMessage = ""; render(); return;
    }
    if (button.dataset.action === "check-treasure") {
      const selected = DATA.treasureOptions[state.treasureChoice];
      if (selected === DATA.treasureLocationAnswer) { state.codeMessage = "¡Sí, ahí está! Cuando encuentre el regalo, escribiré la palabra que él dejó para mí."; state.view = "code"; }
      else { state.treasureMessage = "Todavía no… vuelvo a leer las pistas y lo intento otra vez."; }
      render(); return;
    }
  });

  document.querySelector("#sound-toggle").addEventListener("click", () => {
    state.sound = !state.sound; updateButtonSound(); if (state.sound) playTone(660);
  });
  document.querySelector(".brand").addEventListener("click", () => { clearTimeout(memoryTimer); state.view = "home"; render(); });
  screenEl.addEventListener("submit", event => {
    if (event.target.id !== "code-form") return;
    event.preventDefault();
    const entered = document.querySelector("#code-input").value.trim().toLocaleUpperCase("es").replace(/\s+/g, "");
    const expected = DATA.finalCode.trim().toLocaleUpperCase("es").replace(/\s+/g, "");
    if (entered && entered === expected) { state.view = "ending"; state.codeMessage = ""; render(); }
    else { state.codeMessage = "Esa palabra todavía no abre el video. Busco la que él dejó junto a mi sorpresa."; document.querySelector(".feedback").textContent = state.codeMessage; }
  });

  render();
})();
