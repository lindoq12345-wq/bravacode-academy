const dock = document.getElementById("radio-brava");
const radio = dock?.querySelector("audio");
const ambient = document.getElementById("ambient-audio");
const toggle = document.getElementById("ambient-toggle");
const tv = document.getElementById("brava-tv");
const status = dock?.querySelector(".radio-mini-status");

if (radio && ambient && toggle && tv && status) {
  const message = "Música ambiente indisponível. Tente novamente.";
  const setPlaying = (playing) => {
    const label = playing ? "Pausar música ambiente" : "Tocar música ambiente";
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  };
  const unavailable = () => {
    setPlaying(false);
    status.textContent = message;
  };
  const pauseAmbient = () => {
    if (!ambient.paused) ambient.pause();
  };

  ambient.volume = 0.6;
  radio.addEventListener("playing", pauseAmbient);
  tv.addEventListener("click", (event) => {
    if (event.target.closest("[data-tv-id], [data-tv-audio], [data-tv-official-frame]")) pauseAmbient();
  });
  ambient.addEventListener("playing", () => {
    radio.pause();
    if (tv.open) tv.close();
    setPlaying(true);
  });
  ambient.addEventListener("pause", () => setPlaying(false));
  ambient.addEventListener("error", unavailable);
  toggle.addEventListener("click", () => {
    if (!ambient.paused) {
      ambient.pause();
      return;
    }
    if (status.textContent === message) status.textContent = "";
    if (!ambient.hasAttribute("src") || ambient.error) ambient.src = ambient.dataset.stream;
    ambient.play().catch((error) => {
      if (error.name !== "AbortError") unavailable();
    });
  });
  toggle.hidden = false;
}
