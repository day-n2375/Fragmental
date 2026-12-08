/* =========================================================
   조각 그림
   ========================================================= */
(function () {
const S = 512;
let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + (b - a) * rnd();
const PAINT = {

  collage(c) {

    c.fillStyle = "#f7f6f1"; c.fillRect(0, 0, S, S);
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    c.fillStyle = "#cfc8a8";
    for (let y = 70; y < 450; y += 3) for (let x = 90; x < 470; x += 3) {
      const u = (x - 90) / 380, v = (y - 70) / 380;
      let d = .5 + .25 * Math.sin(u * 7 + Math.sin(v * 5) * 1.5) * Math.cos(v * 6) + (1 - v) * .25;
      d -= Math.max(0, 1 - Math.abs(u - (.3 + (1 - v) * .4)) / (.06 + v * .12)) * .8;
      if (d > (bayer[((y / 3) & 3) * 4 + ((x / 3) & 3)] + .5) / 16) c.fillRect(x, y, 2, 2);
    }
    const pics = [[40, 50, 70, 130], [180, 40, 90, 70], [330, 60, 100, 80], [150, 170, 70, 90], [250, 230, 80, 90], [380, 230, 90, 100], [50, 300, 90, 80], [190, 380, 80, 90], [340, 390, 110, 80]];
    c.strokeStyle = "#3a3a36"; c.lineWidth = 1.6; c.fillStyle = "#3a3a36";
    c.font = "italic 15px Georgia, serif"; c.textAlign = "center";
    const mid = (r) => [r[0] + r[2] / 2, r[1] + r[3] / 2];
    [[0, 1], [1, 2], [0, 3], [3, 4], [2, 5], [4, 5], [3, 6], [6, 7], [4, 7], [7, 8], [5, 8]].forEach(([i, j], k) => {
      const [x1, y1] = mid(pics[i]), [x2, y2] = mid(pics[j]);
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      const ang = Math.atan2(y2 - y1, x2 - x1), hx = x1 + (x2 - x1) * .62, hy = y1 + (y2 - y1) * .62;
      c.beginPath(); c.moveTo(hx - Math.cos(ang - .45) * 10, hy - Math.sin(ang - .45) * 10); c.lineTo(hx, hy); c.lineTo(hx - Math.cos(ang + .45) * 10, hy - Math.sin(ang + .45) * 10); c.stroke();
      c.fillText(`${(2.1 + k * 1.37).toFixed(2)}m`, (x1 + x2) / 2 + 14, (y1 + y2) / 2 - 8);
    });
    pics.forEach(([x, y, w, h], i) => {
      const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, "#5b5b55"); g.addColorStop(1, "#c9c9bf");
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.fillStyle = g; c.fillRect(x, y, w, h);
      for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(${rnd() > .5 ? "240,240,230" : "40,40,36"},${.2 + rnd() * .3})`; c.beginPath(); c.ellipse(x + rnd() * w, y + rnd() * h, 3 + rnd() * w * .2, 2 + rnd() * h * .12, rnd() * 3, 0, 7); c.fill(); }
      c.globalCompositeOperation = "multiply";
      c.fillStyle = i % 2 ? "#c8e46a" : "#a9b874"; c.fillRect(x, y, w, h);
      c.globalCompositeOperation = "source-over"; c.restore();
    });
    c.fillStyle = "rgba(200,228,106,.55)"; c.fillRect(150, 476, 150, 30);
    c.fillStyle = "#3a3a36"; c.font = "italic 22px Georgia, serif"; c.textAlign = "left";
    c.fillText("on my way here", 156, 498);
  },

  grid(c) {
    c.fillStyle = "#f0efea"; c.fillRect(0, 0, S, S);
    c.strokeStyle = "rgba(0,0,0,.08)"; for (let x = 0; x <= S; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, S); c.stroke(); c.beginPath(); c.moveTo(0, x); c.lineTo(S, x); c.stroke(); }
    c.fillStyle = "#f24e1e"; c.fillRect(64, 64, 160, 110);
    c.fillStyle = "#a259ff"; c.beginPath(); c.arc(340, 150, 70, 0, 7); c.fill();
    c.fillStyle = "#1abcfe"; c.fillRect(96, 250, 110, 190);
    c.fillStyle = "#0acf83"; c.beginPath(); c.moveTo(270, 440); c.lineTo(440, 440); c.lineTo(355, 270); c.fill();
    c.strokeStyle = "#0d99ff"; c.lineWidth = 2; c.strokeRect(258, 258, 196, 196);
    c.fillStyle = "#fff"; [[258, 258], [454, 258], [258, 454], [454, 454]].forEach(([x, y]) => { c.fillRect(x - 5, y - 5, 10, 10); c.strokeRect(x - 5, y - 5, 10, 10); });
  },

  books(c) {
    c.fillStyle = "#2a1d14"; c.fillRect(0, 0, S, S);
    const cols = ["#7b2e22", "#355e3b", "#c9a464", "#2d3e63", "#8a5a2b", "#5b2a3a", "#d8c9a7"];
    [S * .44, S * .94].forEach((base) => {
      let x = 16; while (x < S - 30) {
        const w = rr(26, 54), h = rr(150, 205); c.fillStyle = cols[Math.floor(rnd() * cols.length)]; c.fillRect(x, base - h, w, h);
        c.fillStyle = "rgba(255,230,170,.55)"; c.fillRect(x + 4, base - h + 24, w - 8, 3); c.fillRect(x + 4, base - 34, w - 8, 3);
        x += w + 3;
      }
      c.fillStyle = "#130d08"; c.fillRect(0, base, S, 14);
    });
  },

  game(c) {
    const g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, "#0d1b2a"); g.addColorStop(1, "#24495a");
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(223,245,232,${.2 + rnd() * .6})`; c.fillRect(Math.floor(rnd() * 64) * 8, Math.floor(rnd() * 30) * 8, 4, 4); }
    const T = 32;
    for (let x = 0; x < S; x += T) { c.fillStyle = "#3e8e5a"; c.fillRect(x, S - T * 3, T, 8); c.fillStyle = "#6b4a2f"; c.fillRect(x, S - T * 3 + 8, T, T * 3); c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(x + T - 3, S - T * 3 + 8, 3, T * 3); }
    c.fillStyle = "#c98a4b"; for (let x = 288; x < 448; x += T) { c.fillRect(x, 260, T - 2, T - 2); }
    c.fillStyle = "#f2c572"; [[318, 214], [362, 214], [406, 214], [150, 300]].forEach(([x, y]) => { c.fillRect(x, y, 16, 24); c.fillStyle = "#fff3c4"; c.fillRect(x + 4, y + 4, 4, 12); c.fillStyle = "#f2c572"; });

    const px = 8, ox = 96, oy = S - T * 3 - px * 12;
    ["..rrrr..", ".rrrrrr.", ".sseses.", ".ssssss.", "..ssss..", ".bbrrbb.", "bbbrrbbb", "ssbbbbss", "..bbbb..", ".bb..bb.", ".bb..bb.", "kkk..kkk"].forEach((row, y) =>
      [...row].forEach((ch, x) => { const col = { r: "#e46f6f", s: "#f2c9a0", e: "#1a1a1a", b: "#4a6fd1", k: "#3a2418" }[ch]; if (col) { c.fillStyle = col; c.fillRect(ox + x * px, oy + y * px, px, px); } }));
    c.fillStyle = "#dff5e8"; c.font = "bold 26px monospace"; c.fillText("1UP  x 03", 24, 44);
    c.fillStyle = "#7fd1b9"; c.fillText("PRESS START", 160, 150);
  },
};
window.paintScene = function (name, size = S) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size;
  const c = cv.getContext("2d");
  seed = [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 2147483646, 7) + 1;
  c.scale(size / S, size / S);
  (PAINT[name] || PAINT.grid)(c);
  const v = c.createRadialGradient(S / 2, S / 2, S * .35, S / 2, S / 2, S * .8); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.18)");
  c.fillStyle = v; c.fillRect(0, 0, S, S);
  return cv;
};
})();
