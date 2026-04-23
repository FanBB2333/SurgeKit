import "./style.css";

const KEY = "surgekit.landing.theme";
type Mode = "light" | "dark" | "system";

function apply(mode: Mode) {
  const dark =
    mode === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : mode === "dark";
  document.documentElement.classList.toggle("dark", dark);
}

function load(): Mode {
  const v = localStorage.getItem(KEY);
  return v === "light" || v === "dark" || v === "system" ? v : "system";
}

let mode = load();
apply(mode);

document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach((btn) => {
  btn.addEventListener("click", () => {
    mode = mode === "dark" ? "light" : "dark";
    localStorage.setItem(KEY, mode);
    apply(mode);
  });
});

if (window.matchMedia) {
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (load() === "system") apply("system");
  });
}
