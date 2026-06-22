const canvas = document.querySelector("#heroWave");
const ctx = canvas.getContext("2d");
const playButton = document.querySelector("[data-play-toggle]");
let playing = true;
let tick = 0;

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
  const bars = 52;
  const gap = width / bars;

  for (let i = 0; i < bars; i += 1) {
    const x = i * gap + gap * 0.35;
    const wave = Math.sin(i * 0.62 + tick) * 0.5 + Math.sin(i * 0.21 + tick * 1.6) * 0.5;
    const amplitude = playing ? 18 + Math.abs(wave) * 32 : 14 + Math.abs(wave) * 16;
    const hue = i % 3 === 0 ? "#f7bd42" : i % 3 === 1 ? "#df4e68" : "#27a78f";

    ctx.strokeStyle = hue;
    ctx.beginPath();
    ctx.moveTo(x, center - amplitude);
    ctx.lineTo(x, center + amplitude);
    ctx.stroke();
  }

  tick += playing ? 0.035 : 0.008;
  requestAnimationFrame(drawWave);
}

playButton.addEventListener("click", () => {
  playing = !playing;
  playButton.classList.toggle("is-playing", playing);
});

document.querySelectorAll("[data-demo]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-demo]").forEach((item) => item.classList.remove("is-active"));
    button.classList.add("is-active");
    button.textContent = "Играет";
    setTimeout(() => {
      button.textContent = "Слушать";
      button.classList.remove("is-active");
    }, 1600);
  });
});

document.querySelector("#orderForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const name = form.get("name").trim();
  const occasion = form.get("occasion");
  const recipient = form.get("recipient").trim();

  document.querySelector("#formResult").textContent =
    `${name}, заявка собрана: песня для "${recipient}", повод - ${occasion}. ` +
    "Теперь этот текст можно отправить менеджеру, чтобы обсудить стиль и сроки.";
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
playButton.classList.add("is-playing");
drawWave();
