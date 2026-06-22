const canvas = document.querySelector("#heroWave");
const ctx = canvas.getContext("2d");
const playButton = document.querySelector("[data-play-toggle]");
const chatMessages = document.querySelector("#chatMessages");
const chatControls = document.querySelector("#chatControls");
const chatStatus = document.querySelector("#chatStatus");

let playing = true;
let tick = 0;
let stepIndex = 0;

const state = {
  occasion: "",
  genre: "",
  mood: "",
  voice: "",
  wishes: "",
  package: null,
  addons: [],
};

const flow = [
  {
    key: "occasion",
    text: "Вопрос 1/5. На какое событие вы хотите подарить песню?\n\nМожете выбрать из списка или написать свой вариант.",
    choices: ["День рождения", "Годовщина", "8 марта", "14 февраля", "Признание", "Просто так", "Свой вариант"],
  },
  {
    key: "genre",
    text: "Вопрос 2/5. Выберите жанр для вашей песни.",
    choices: ["Поп", "Рэп", "Рок", "Акустика", "Танцевальная", "Лирическая"],
  },
  {
    key: "mood",
    text: "Вопрос 3/5. Отлично! Теперь выберите настроение.",
    choices: ["Трогательно", "Романтично", "Весело", "Душевно", "Премиально", "Авто-подбор"],
  },
  {
    key: "voice",
    text: "Вопрос 4/5. Каким голосом будем исполнять вашу песню?",
    choices: ["Мужской голос", "Женский голос", "Подберите сами"],
  },
  {
    key: "wishes",
    text: "Последний шаг к созданию песни.\n\nНапишите несколько фактов: кому песня, кем он вам приходится, какие эмоции передать, что знаете только вы, за что вы его любите.\n\nНе усложняйте: хватит пары живых деталей.",
    textarea: true,
  },
];

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.floor(rect.width * ratio));
  canvas.height = Math.max(1, Math.floor(rect.height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawWave() {
  const { width, height } = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = 3;
  ctx.lineCap = "round";

  const center = height / 2;
  const bars = 54;
  const gap = width / bars;

  for (let i = 0; i < bars; i += 1) {
    const x = i * gap + gap * 0.36;
    const wave = Math.sin(i * 0.62 + tick) * 0.5 + Math.sin(i * 0.18 + tick * 1.45) * 0.5;
    const amplitude = playing ? 16 + Math.abs(wave) * 32 : 12 + Math.abs(wave) * 14;
    const color = i % 4 === 0 ? "#d6a14a" : i % 4 === 1 ? "#d81938" : i % 4 === 2 ? "#ffffff" : "#527568";

    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, center - amplitude);
    ctx.lineTo(x, center + amplitude);
    ctx.stroke();
  }

  tick += playing ? 0.036 : 0.008;
  requestAnimationFrame(drawWave);
}

function nowTime() {
  return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date());
}

function scrollChat() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function addMessage(text, from = "bot", html = "") {
  const row = document.createElement("div");
  row.className = `message-row ${from}`;

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  if (html) {
    bubble.innerHTML = html;
  } else {
    bubble.textContent = text;
  }

  const time = document.createElement("span");
  time.className = "message-time";
  time.textContent = nowTime();
  bubble.append(time);
  row.append(bubble);
  chatMessages.append(row);
  scrollChat();
}

function addTyping() {
  const row = document.createElement("div");
  row.className = "message-row bot typing-row";
  row.innerHTML = '<div class="bubble typing"><span></span><span></span><span></span></div>';
  chatMessages.append(row);
  scrollChat();
  return row;
}

function botSay(text, delay = 520) {
  chatStatus.textContent = "печатает...";
  const typing = addTyping();
  return new Promise((resolve) => {
    setTimeout(() => {
      typing.remove();
      addMessage(text);
      chatStatus.textContent = "онлайн · отвечает сразу";
      resolve();
    }, delay);
  });
}

function setChoices(choices, handler) {
  chatControls.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "choice-grid";
  choices.forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice-button";
    button.textContent = choice;
    button.addEventListener("click", () => handler(choice));
    wrap.append(button);
  });
  chatControls.append(wrap);
}

function setTextControl() {
  chatControls.innerHTML = `
    <div class="text-control">
      <textarea id="wishText" placeholder="Например: жене Оле на годовщину. Вместе 8 лет, познакомились на работе, она моя опора. Хочу нежно и до слез."></textarea>
      <button class="send-button" type="button" id="sendWish">Отправить пожелания</button>
    </div>
  `;
  document.querySelector("#sendWish").addEventListener("click", () => {
    const value = document.querySelector("#wishText").value.trim();
    if (value.length < 8) {
      document.querySelector("#wishText").focus();
      return;
    }
    state.wishes = value;
    addMessage(value, "user");
    showGeneration();
  });
}

async function askCurrentStep() {
  const current = flow[stepIndex];
  await botSay(current.text);
  if (current.textarea) {
    setTextControl();
    return;
  }
  setChoices(current.choices, async (choice) => {
    state[current.key] = choice;
    addMessage(choice, "user");
    stepIndex += 1;
    await askCurrentStep();
  });
}

async function showGeneration() {
  chatControls.innerHTML = "";
  await botSay("✅ Принято! Создание текста началось.\n\nБудет готово примерно за 3 минуты. Пока я собираю вашу историю в песню, покажу прогресс прямо здесь.");
  const progress = addTyping();
  progress.querySelector(".bubble").classList.remove("typing");
  progress.querySelector(".bubble").innerHTML = "Пишу куплеты из ваших фактов... 34%";
  await new Promise((resolve) => setTimeout(resolve, 900));
  progress.querySelector(".bubble").innerHTML = "Подбираю припев и настроение... 71%";
  await new Promise((resolve) => setTimeout(resolve, 900));
  progress.remove();
  await botSay(makeSongPreview(), 720);
  showPackages();
}

function makeSongPreview() {
  const recipientLine = state.wishes.split(/[.!?\n]/).find(Boolean) || "ваша история";
  return `Ваш текст готов. Это демо-превью, чтобы почувствовать направление:\n\nКуплет:\n${recipientLine.trim()}\nВ этих словах — тепло и свет,\nВсе, что хранилось много лет.\n\nПрипев:\nТы — мой главный человек,\nМой дом, мой голос, мой рассвет.\nИ пусть звучит для нас двоих\nЭта песня из живых.\n\nЕсли текст нравится, выберите пакет — и мы превратим его в настоящий трек.`;
}

function showPackages() {
  const html = `
    <div class="summary-card">
      <strong>Выберите пакет</strong>
      <button class="package-button" type="button" data-package="auto">
        <strong>🎁 AI-песня — 990 ₽</strong>
        <span>Автоматически · готовность около 5 минут · MP3</span>
      </button>
      <button class="package-button" type="button" data-package="super">
        <strong>⭐️ Супер-хит — 2 990 ₽</strong>
        <span>Ручная работа звукорежиссера · готовность до 24 часов</span>
      </button>
    </div>
  `;
  chatControls.innerHTML = html;
  document.querySelectorAll("[data-package]").forEach((button) => {
    button.addEventListener("click", async () => {
      const type = button.dataset.package;
      state.package = type === "auto"
        ? { name: "AI-песня", price: 990 }
        : { name: "Супер-хит", price: 2990 };
      addMessage(`${state.package.name} — ${state.package.price.toLocaleString("ru-RU")} ₽`, "user");
      await botSay("Супер. Теперь можно усилить подарок: добавить видео, ваш голос в начало песни или обложку. Это необязательно.");
      showAddons();
    });
  });
}

function showAddons() {
  const addons = [
    { id: "video", label: "🎥 Видео из фото", price: 990 },
    { id: "voice", label: "🎙️ Мой голос в интро", price: 490 },
    { id: "cover", label: "🖼️ Обложка трека", price: 290 },
    { id: "none", label: "Без доп. опций", price: 0 },
  ];
  setChoices(addons.map((item) => `${item.label}${item.price ? ` · ${item.price} ₽` : ""}`), async (choice) => {
    const picked = addons.find((item) => choice.startsWith(item.label));
    if (picked.id !== "none") {
      state.addons.push(picked);
      addMessage(choice, "user");
      await botSay("Добавил. Хотите выбрать еще одну опцию или перейти к итогу?");
      setChoices(["Добавить еще", "Перейти к итогу"], (next) => {
        addMessage(next, "user");
        if (next === "Добавить еще") showAddons();
        else showSummary();
      });
      return;
    }
    addMessage(choice, "user");
    showSummary();
  });
}

function showSummary() {
  const total = state.package.price + state.addons.reduce((sum, item) => sum + item.price, 0);
  const rows = [
    `<div class="summary-row"><span>${state.package.name}</span><strong>${state.package.price.toLocaleString("ru-RU")} ₽</strong></div>`,
    ...state.addons.map((item) => `<div class="summary-row"><span>${item.label}</span><strong>${item.price.toLocaleString("ru-RU")} ₽</strong></div>`),
    `<div class="summary-row total"><span>Итого</span><strong>${total.toLocaleString("ru-RU")} ₽</strong></div>`,
  ].join("");

  addMessage("", "bot", `<div class="summary-card"><strong>Заказ собран</strong>${rows}<p>В рабочей версии здесь будет переход к ЮКассе. В этом прототипе деньги не списываются.</p></div>`);
  setChoices(["Перейти к оплате", "Начать заново"], async (choice) => {
    addMessage(choice, "user");
    if (choice === "Начать заново") {
      startChat(true);
      return;
    }
    chatControls.innerHTML = "";
    await botSay("Готово. В продакшене на этом шаге откроется безопасная оплата, а после оплаты заказ уйдет в обработку.");
    setChoices(["Собрать еще один трек"], () => startChat(true));
  });
}

async function startChat(reset = false) {
  document.querySelector("#chat-order").scrollIntoView({ behavior: "smooth", block: "start" });
  if (reset) {
    chatMessages.innerHTML = "";
    state.occasion = "";
    state.genre = "";
    state.mood = "";
    state.voice = "";
    state.wishes = "";
    state.package = null;
    state.addons = [];
    stepIndex = 0;
  }
  if (chatMessages.children.length > 0) return;
  await botSay("🎹 Добро пожаловать в Подари Трек.\n\nСоздайте песню за 5 минут по любой вашей истории. Вам не нужно петь и придумывать стихи — просто ответьте на 5 вопросов.\n\nНачнем?");
  setChoices(["Да, начнем"], async () => {
    addMessage("Да, начнем", "user");
    await askCurrentStep();
  });
}

function initReveals() {
  const items = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach((item) => observer.observe(item));
}

playButton.addEventListener("click", () => {
  playing = !playing;
  playButton.classList.toggle("is-playing", playing);
});

document.querySelectorAll("[data-demo]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-demo]").forEach((item) => {
      item.classList.remove("is-active");
      item.textContent = "Слушать демо";
    });
    button.classList.add("is-active");
    button.textContent = "Играет";
    setTimeout(() => {
      button.classList.remove("is-active");
      button.textContent = "Слушать демо";
    }, 1800);
  });
});

document.querySelectorAll("[data-start-chat]").forEach((button) => {
  button.addEventListener("click", () => startChat(false));
});

document.querySelector(".chat-back").addEventListener("click", () => {
  document.querySelector("#top").scrollIntoView({ behavior: "smooth", block: "start" });
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
playButton.classList.add("is-playing");
drawWave();
initReveals();
