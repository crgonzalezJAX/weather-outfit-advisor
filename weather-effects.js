// Each drop has its own position and speed, so rain does not look like a striped sheet.
export function setupRain() {
  const rainLayer = document.querySelector(".rain");
  for (let index = 0; index < 45; index += 1) {
    const drop = document.createElement("span");
    drop.className = "raindrop";
    drop.style.setProperty("--x", `${Math.random() * 110 - 5}%`);
    drop.style.setProperty("--delay", `${-Math.random() * 3}s`);
    drop.style.setProperty("--duration", `${0.9 + Math.random() * 0.8}s`);
    drop.style.setProperty("--length", `${12 + Math.random() * 16}px`);
    drop.style.setProperty("--drop-opacity", String(0.35 + Math.random() * 0.45));
    rainLayer.appendChild(drop);
  }
}
