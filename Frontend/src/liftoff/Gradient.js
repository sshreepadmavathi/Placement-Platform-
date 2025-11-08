// src/liftoff/Gradient.js
export const gradient = {
  initGradient(canvasId) {
    const canvas = document.querySelector(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    function draw(time) {
      const gradient = ctx.createLinearGradient(0, 0, w, h);

      // animated color stops
      const r = Math.sin(time * 0.001) * 127 + 128;
      const g = Math.sin(time * 0.002 + 2) * 127 + 128;
      const b = Math.sin(time * 0.003 + 4) * 127 + 128;

      gradient.addColorStop(0, `rgb(${r}, ${g}, 255)`);
      gradient.addColorStop(1, `rgb(255, ${b}, ${r})`);

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);

    window.addEventListener("resize", () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    });
  },
};
