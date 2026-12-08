/* =========================================================
   Fragmental. — 인터랙션
   ========================================================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------- 데이터 ---------- */

const PIECES = [
  { name: "영화", desc: "불이 꺼지면 두 시간 동안 남의 인생을 빌려 산다.", room: "movie", src: "images/movie.webp" },
  { name: "음악", desc: "작업할 때는 가사 없는 노래만.", room: "music", src: "images/music.webp" },
  { name: "게임", desc: "져도 다시 시작할 수 있는 세계.", room: "game", paint: "game" },
  { name: "독서", desc: "누군가 접어 둔 페이지를 좋아한다.", room: "reading", paint: "books" },
  { name: "사진", desc: "여기까지 오는 길에 주운 장면들.", room: "walk", paint: "collage" },
  { name: "포트폴리오", desc: "흩어진 조각을 모아 직접 만들어 본 것들.", room: "portfolio", paint: "grid" },
];
/* =========================================================
   1. 커튼
   ========================================================= */
const curtain = $(".curtain"), sticky = $(".curtain-sticky"), front = $("#front");
const seam = $("#seam"), svg = $("#edges"), edgeL = $("#edge-l"), edgeR = $("#edge-r");

let lastP = -1, lastSize = "";
function drawCurtain() {
  const total = curtain.offsetHeight - innerHeight;
  const p = clamp(-curtain.getBoundingClientRect().top / total);
  const size = innerWidth + "x" + innerHeight;
  if (p === lastP && size === lastSize) return;
  lastP = p; lastSize = size;
  const W = sticky.clientWidth, H = sticky.clientHeight;

  const sr = sticky.getBoundingClientRect(), mr = seam.getBoundingClientRect();
  const x0 = mr.left - sr.left, y0 = mr.top - sr.top;

  const open = easeInOut(clamp((p - .06) / .9));
  const reach = W * .7;
  const xL = x0 - open * (x0 + reach);
  const xR = x0 + open * (W - x0 + reach);
  const pin = lerp(y0, -H * .8, Math.pow(open, 1.25));
  const d = H - pin;
  const c1 = pin + d * .45, c2 = H - d * .35;

  const left = `M ${x0} ${pin} C ${x0} ${c1} ${xL} ${c2} ${xL} ${H}`;
  const right = `M ${x0} ${pin} C ${x0} ${c1} ${xR} ${c2} ${xR} ${H}`;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  edgeL.setAttribute("d", left);
  edgeR.setAttribute("d", right);

  front.style.clipPath =
    `path('M 0 0 H ${W} V ${H} H ${xR} C ${xR} ${c2} ${x0} ${c1} ${x0} ${pin} C ${x0} ${c1} ${xL} ${c2} ${xL} ${H} H 0 Z')`;

  const done = open > .995;
  front.style.visibility = done ? "hidden" : "";
  svg.style.opacity = done ? 0 : 1 - clamp((open - .85) / .15);
  sticky.style.setProperty("--open", open.toFixed(3));
}

/* =========================================================
   2. 조각의 방
   ========================================================= */
const rooms = $("#rooms"), track = $("#room-track"), roomNo = $("#room-no");
const roomEls = PIECES.map((p) => $(`#room-${p.room}`));
const outside = [...document.body.children].filter((el) => el !== rooms && el.tagName !== "SCRIPT");
const baseTitle = document.title;
const pad2 = (n) => String(n).padStart(2, "0");

roomEls.forEach((r, i) => {
  $$("[data-kicker]", r).forEach((e) => (e.textContent = `Piece ${pad2(i + 1)} — ${PIECES[i].name}`));
});
let current = -1;

function paintHeroes(room) {
  $$("canvas[data-paint]:not(.done)", room).forEach((cv) => {
    if (!window.paintScene) return;
    cv.width = cv.height = 1024;
    cv.getContext("2d").drawImage(window.paintScene(cv.dataset.paint, 1024), 0, 0);
    cv.classList.add("done");
  });
}

const doors = $("#glass-doors");
PIECES.forEach((p, i) => {
  const li = document.createElement("li"), b = document.createElement("button");
  b.type = "button"; b.textContent = `${String(i + 1).padStart(2, "0")} ${p.name} 방으로 들어가기`;
  b.addEventListener("click", () => openRoom(i));
  li.append(b); doors.append(li);
});

function placeRoom() { if (current >= 0) track.scrollTop = roomEls[current].offsetTop; }

function openRoom(i, push = true) {
  const el = roomEls[i];
  if (!el) return;
  current = i;
  document.documentElement.classList.add("in-room");
  rooms.hidden = false;
  rooms.dataset.current = PIECES[i].room;
  outside.forEach((o) => (o.inert = true));
  roomEls.forEach((r, k) => (r.inert = k !== i));
  paintHeroes(el);
  el.scrollTop = 0;
  placeRoom();
  roomNo.textContent = `${pad2(i + 1)} / ${pad2(PIECES.length)} · ${PIECES[i].name}`;
  document.title = `${PIECES[i].name} — Fragmental.`;
  el.focus({ preventScroll: true });
  if (push) history.pushState({ room: PIECES[i].room }, "", `#/${PIECES[i].room}`);
  dispatchEvent(new CustomEvent("roomchange", { detail: i }));
}

function closeRoom() {
  if (current < 0) return;
  current = -1;
  rooms.hidden = true;
  outside.forEach((o) => (o.inert = false));
  document.documentElement.classList.remove("in-room");
  document.title = baseTitle;
  dispatchEvent(new CustomEvent("roomchange", { detail: -1 }));
}

function exitRoom() {

  if (history.state && history.state.room) history.back();
  else { history.replaceState(null, "", location.pathname + location.search); closeRoom(); }
}
$("#room-exit").addEventListener("click", exitRoom);

document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#/"]');
  const k = a ? PIECES.findIndex((p) => a.getAttribute("href") === `#/${p.room}`) : -1;
  if (k >= 0) { e.preventDefault(); openRoom(k); }
});

const roomFromHash = () => PIECES.findIndex((p) => location.hash === `#/${p.room}`);
addEventListener("popstate", () => {
  const k = roomFromHash();
  if (k >= 0) openRoom(k, false); else closeRoom();
});
addEventListener("resize", placeRoom);
window.openRoom = openRoom;

addEventListener("DOMContentLoaded", () => { if (roomFromHash() >= 0) openRoom(roomFromHash(), false); });

/* =========================================================
   3. 음악 방 — My Year in Sound
   ========================================================= */
(function () {
  const WRAP = {
    year: 2026,
    name: "DAYUN",
    minutes: 48213,
    topPercent: 0.3,
    genres: [["게임 OST", 38], ["인디 밴드", 24], ["재즈", 19], ["클래식", 11]],
    topSong: {
      title: "The Clear Blue Sky", artist: "Jo Eunsae", plays: 312,
    },
    artists: [
      { name: "Masayoshi Soken", mins: 4120, color: "#ff4fa3" },
      { name: "DOUDOU", mins: 3388, color: "#3a3dff" },
      { name: "Lorien Testard", mins: 2911, color: "#ff6a2b" },
      { name: "쏜애플", mins: 2405, color: "#8a5cff" },
      { name: "Balming Tiger", mins: 1980, color: "#1f8a5b" },
    ],
    months: [2900, 3100, 3600, 3300, 4200, 3800, 3500, 4600, 4100, 4400, 5900, 4700],
    persona: {
      name: "발 넓은 모험가", en: "THE MIDNIGHT COLLECTOR",
      desc: "여러 장르를 가리지 않고 듣고, 마음에 든 곡은 수십 번 반복해요. 새로운 노래를 찾는 데 망설임이 없어요.",
      traits: ["다양한 장르", "무한 반복", "새로운 발견", "가사 중시"], share: 4,
    },
  };

  const fmt = (n) => n.toLocaleString("ko-KR");
  const MONTHS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
  const initial = (s) => s.trim()[0].toUpperCase();

  /* ---------- 슬라이드 정의 ---------- */
  const peak = WRAP.months.indexOf(Math.max(...WRAP.months));
  const maxMonth = Math.max(...WRAP.months);
  const hoursPerDay = WRAP.minutes / 365 / 60;

  const SLIDES = [
    {
      cls: "s-intro", bg: "var(--blue)", fg: "var(--lime)",
      html: `
        <div class="marquee m1" style="top:16%"><span>${WRAP.year} ${WRAP.year} ${WRAP.year} ${WRAP.year} </span></div>
        <div class="marquee m2" style="top:40%"><span>SOUND SOUND SOUND SOUND </span></div>
        <i class="blob b1"></i><i class="blob b2"></i>
        <div class="content">
          <p class="kicker a" style="--d:.1s">${WRAP.name}'S ${WRAP.year}</p>
          <h1 class="h-xl a" style="--d:.25s">올해 내가<br>들은 것들,<br>다시<br>들어볼까요?</h1>
          <span class="tap-hint a" style="--d:.6s">TAP TO START →</span>
        </div>`,
    },
    {
      cls: "s-minutes", bg: "var(--pink)", fg: "#fff",
      html: `
        <div class="rings">${[0, 1, 2, 3, 4].map((k) => `<i style="--k:${k}"></i>`).join("")}</div>
        <p class="kicker a" style="--d:.1s">MINUTES LISTENED</p>
        <h2 class="h-m a" style="--d:.2s">올해 나는</h2>
        <p class="count a" style="--d:.3s" data-count="${WRAP.minutes}">0</p>
        <h2 class="h-m a" style="--d:.45s">분 동안 음악을 들었어요</h2>
        <p class="body a mt-auto" style="--d:.8s">하루 평균 약 ${Math.floor(hoursPerDay)}시간 ${Math.round((hoursPerDay % 1) * 60)}분.<br>깨어 있는 시간의 꽤 많은 부분이 노래였네요.</p>
        <span class="badge a pop" style="--d:1.1s;margin-top:4cqi">상위 ${WRAP.topPercent}% 리스너</span>`,
    },
    {
      cls: "s-genre", bg: "var(--black)", fg: "#fff",
      html: `
        <p class="kicker a" style="--d:.1s;color:var(--lime)">TOP GENRE</p>
        <h2 class="h-l a" style="--d:.2s">가장 많이 들은<br>장르는 <span style="color:var(--lime)">${WRAP.genres[0][0]}</span></h2>
        <div class="vinyl"><div class="label">${WRAP.genres[0][0]}</div></div>
        ${WRAP.genres.map(([g, p], i) => `
          <div class="genre-row a" style="--d:${0.5 + i * 0.12}s">
            <span>${g}</span><span class="track"><i style="--p:${p}%;--d:${0.7 + i * 0.12}s"></i></span><b>${p}%</b>
          </div>`).join("")}`,
    },
    {
      cls: "s-song", bg: "var(--lime)", fg: "var(--black)",
      html: `
        <p class="kicker a" style="--d:.1s">SONG OF THE YEAR</p>
        <h2 class="h-m a" style="--d:.2s">올해 가장 많이 들은 노래</h2>
        <div class="cover a pop" style="--d:.35s" data-title="${WRAP.topSong.title}"></div>
        <div class="song-row a" style="--d:.6s">
          <div class="info">
            <p class="h-m">${WRAP.topSong.title}</p>
            <p class="body">${WRAP.topSong.artist} · <span data-count="${WRAP.topSong.plays}">0</span>번 재생</p>
            <div class="eq">${Array.from({ length: 14 }, (_, k) => `<i style="--k:${k}"></i>`).join("")}</div>
          </div>
          <button class="play" type="button" data-play aria-label="올해의 노래 듣기">▶</button>
        </div>`,
    },
    {
      cls: "s-artists", bg: "var(--cream)", fg: "var(--black)",
      html: `
        <p class="kicker a" style="--d:.1s">TOP ARTISTS</p>
        <div class="artist-top">
          <span class="avatar a spin-in" style="--d:.2s;background:${WRAP.artists[0].color}">${initial(WRAP.artists[0].name)}</span>
          <div class="a" style="--d:.35s">
            <p class="small">올해의 아티스트</p>
            <h2 class="h-l">${WRAP.artists[0].name}</h2>
            <p class="body"><span data-count="${WRAP.artists[0].mins}">0</span>분</p>
          </div>
        </div>
        <ol class="artist-list">
          ${WRAP.artists.map((a, i) => `
            <li class="a" style="--d:${0.5 + i * 0.1}s">
              <span class="rank">${i + 1}</span>
              <span class="avatar" style="background:${a.color}">${initial(a.name)}</span>
              <span class="nm">${a.name}</span>
              <span class="mins">${fmt(a.mins)}분</span>
            </li>`).join("")}
        </ol>`,
    },
    {
      cls: "s-months", bg: "var(--violet)", fg: "#fff",
      html: `
        <p class="kicker a" style="--d:.1s">YOUR YEAR, MONTH BY MONTH</p>
        <h2 class="h-l a" style="--d:.2s"><span style="color:var(--lime)">${MONTHS[peak]}월</span>에<br>가장 많이 들었어요</h2>
        <div class="chart">
          ${WRAP.months.map((m, i) => `
            <div class="col ${i === peak ? "peak" : ""}">
              <span class="bar" style="--h:${(m / maxMonth) * 88}%;--d:${0.3 + i * 0.06}s"></span>
              <span class="m">${MONTHS[i]}</span>
            </div>`).join("")}
        </div>
        <p class="body a mt-auto" style="--d:1.2s">${MONTHS[peak]}월 한 달 동안만 ${fmt(WRAP.months[peak])}분.<br>무슨 일이 있었던 걸까요?</p>`,
    },
    {
      cls: "s-persona", bg: "var(--orange)", fg: "var(--black)",
      html: `
        <p class="kicker a" style="--d:.1s">LISTENING PERSONALITY</p>
        <h2 class="h-m a" style="--d:.2s">나의 리스너 유형은</h2>
        <div class="persona a pop" style="--d:.4s">
          <i class="star"></i>
          <p class="en">${WRAP.persona.en}</p>
          <p class="h-l">${WRAP.persona.name}</p>
          <p class="small" style="opacity:.9">${WRAP.persona.desc}</p>
          <div class="chips">${WRAP.persona.traits.map((t) => `<span>#${t}</span>`).join("")}</div>
        </div>
        <p class="body a mt-auto" style="--d:.9s">전체 리스너 중 ${WRAP.persona.share}%만 이 유형이에요.</p>`,
    },
    {
      cls: "s-summary", bg: "var(--black)", fg: "#fff", last: true,
      html: `
        <p class="kicker a" style="--d:.1s;color:var(--lime)">${WRAP.name} · ${WRAP.year} WRAP-UP</p>
        <div class="summary a pop" style="--d:.25s">
          <div class="full sum-head"><p class="h-m">MY ${WRAP.year}<br>IN SOUND</p><p class="lab">${WRAP.year}.01 — 12</p></div>
          <div><p class="lab">TOP ARTISTS</p><ol>${WRAP.artists.slice(0, 5).map((a, i) => `<li><span>${i + 1}</span>${a.name}</li>`).join("")}</ol></div>
          <div><p class="lab">TOP GENRES</p><ol>${WRAP.genres.map(([g], i) => `<li><span>${i + 1}</span>${g}</li>`).join("")}</ol></div>
          <div><p class="lab">MINUTES</p><p class="big">${fmt(WRAP.minutes)}</p></div>
          <div><p class="lab">SONG OF THE YEAR</p><p class="body">${WRAP.topSong.title}</p></div>
          <div class="full sum-foot"><p class="lab">LISTENING PERSONALITY</p><p class="big">${WRAP.persona.name}</p></div>
        </div>
        <div class="actions a" style="--d:.6s">
          <button class="btn-save" type="button" data-save>이미지로 저장</button>
          <button class="btn-replay" type="button" data-replay>처음부터 다시</button>
        </div>
        <p class="toast"></p>`,
    },
  ];

  /* ---------- 슬라이드 만들기 ---------- */
  const root = $("#room-music"), stage = $(".stage", root), slidesEl = $(".slides", root), barsEl = $(".bars", root), pauseBtn = $(".pause", root);
  $(".who", root).textContent = `${WRAP.name} · ${WRAP.year}`;
  SLIDES.forEach((s) => {
    const el = document.createElement("section");
    el.className = `slide ${s.cls}`;
    el.style.setProperty("--bg", s.bg); el.style.setProperty("--fg", s.fg);
    el.innerHTML = s.html;
    slidesEl.append(el);
    barsEl.insertAdjacentHTML("beforeend", "<span><i></i></span>");
  });
  const slideEls = $$(".slide", root), barFills = $$("i", barsEl);

  /* ---------- 숫자 카운트업 ---------- */
  function countUp(el) {
    const target = +el.dataset.count, dur = 1600, t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(Math.round(target * e));
      if (p < 1 && el.closest(".slide").classList.contains("active")) requestAnimationFrame(tick);
      else el.textContent = fmt(target);
    };
    el.textContent = "0";
    setTimeout(() => requestAnimationFrame(tick), 350);
  }

  /* =========================================================
     스토리 넘기기
     ========================================================= */
  const DURATION = 6500;
  let cur = 0, elapsed = 0, paused = false, last = performance.now(), looping = false;
  const isOpen = () => rooms.dataset.current === "music" && !rooms.hidden;

  function go(i) {
    i = Math.max(0, Math.min(SLIDES.length - 1, i));
    slideEls[cur].classList.remove("active");
    cur = i; elapsed = 0;
    const el = slideEls[cur];
    void el.offsetWidth;
    el.classList.add("active");
    stage.style.setProperty("--fg", SLIDES[cur].fg);
    root.style.setProperty("--page", SLIDES[cur].bg);
    $$("[data-count]", el).forEach(countUp);
    barFills.forEach((b, k) => (b.style.width = k < cur ? "100%" : "0%"));
  }

  function loop(t) {
    if (!isOpen()) { looping = false; return; }
    const dt = t - last; last = t;
    if (!paused && !SLIDES[cur].last) {
      elapsed += dt;
      if (elapsed >= DURATION) go(cur + 1);
    }
    barFills[cur].style.width = SLIDES[cur].last ? "100%" : `${Math.min(100, (elapsed / DURATION) * 100)}%`;
    requestAnimationFrame(loop);
  }

  function setPaused(v) {
    paused = v;
    stage.classList.toggle("paused", v);
    pauseBtn.textContent = v ? "▶" : "❚❚";
    pauseBtn.setAttribute("aria-label", v ? "재생" : "일시정지");
  }

  let downAt = 0, wasPaused = false;
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    downAt = performance.now(); wasPaused = paused; setPaused(true);
  });
  stage.addEventListener("pointerup", (e) => {
    if (!downAt) return;
    const held = performance.now() - downAt; downAt = 0;
    setPaused(wasPaused);
    if (held > 300) return;
    const r = stage.getBoundingClientRect();
    go(e.clientX - r.left < r.width / 3 ? cur - 1 : cur + 1);
  });
  stage.addEventListener("pointercancel", () => { downAt = 0; setPaused(wasPaused); });

  addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "ArrowRight") go(cur + 1);
    if (e.key === "ArrowLeft") go(cur - 1);
    if (e.key === " ") { e.preventDefault(); setPaused(!paused); }
  });
  pauseBtn.addEventListener("click", () => setPaused(!paused));
  document.addEventListener("visibilitychange", () => { if (document.hidden) setPaused(true); });

  slidesEl.addEventListener("click", (e) => {
    const play = e.target.closest("[data-play]");
    if (play) toggleTopSong();
    if (e.target.closest("[data-replay]")) go(0);
    if (e.target.closest("[data-save]")) saveCard();
  });

  /* =========================================================
     결산 카드 저장
     ========================================================= */
  function toast(msg) {
    const t = $(".toast", root); t.textContent = msg; t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 1800);
  }
  async function saveCard() {
    await document.fonts.ready;
    const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1920;
    const c = cv.getContext("2d"), W = 1080, H = 1920;
    const D = '"Black Han Sans", sans-serif', B = '"Noto Sans KR", sans-serif', M = '"Space Mono", monospace';
    c.fillStyle = "#0d0d0d"; c.fillRect(0, 0, W, H);

    c.fillStyle = "#ff4fa3"; c.beginPath(); c.arc(W - 60, 260, 260, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#3a3dff"; c.beginPath(); c.arc(80, H - 120, 200, 0, Math.PI * 2); c.fill();

    c.fillStyle = "#c6f432"; c.beginPath(); c.roundRect(70, 360, W - 140, 1300, 56); c.fill();
    c.fillStyle = "#c6f432"; c.font = `700 34px ${M}`; c.fillText(`${WRAP.name} · ${WRAP.year} WRAP-UP`, 80, 140);
    c.fillStyle = "#fff"; c.font = `130px ${D}`; c.fillText(`MY ${WRAP.year}`, 80, 290);

    c.fillStyle = "#0d0d0d";
    c.font = `96px ${D}`; c.fillText("IN SOUND", 130, 500);
    c.font = `700 30px ${M}`; c.globalAlpha = .7; c.fillText(WRAP.persona.en, 130, 560); c.globalAlpha = 1;

    const list = (x, y, label, items) => {
      c.font = `700 28px ${M}`; c.globalAlpha = .65; c.fillText(label, x, y); c.globalAlpha = 1;
      items.forEach((it, i) => {
        c.font = `700 30px ${M}`; c.globalAlpha = .5; c.fillText(String(i + 1), x, y + 70 + i * 62); c.globalAlpha = 1;
        c.font = `900 40px ${B}`; c.fillText(it, x + 44, y + 70 + i * 62, 360);
      });
    };
    list(130, 680, "TOP ARTISTS", WRAP.artists.slice(0, 5).map((a) => a.name));
    list(570, 680, "TOP GENRES", WRAP.genres.map((g) => g[0]));

    c.font = `700 28px ${M}`; c.globalAlpha = .65;
    c.fillText("MINUTES LISTENED", 130, 1100); c.fillText("SONG OF THE YEAR", 570, 1100); c.globalAlpha = 1;
    c.font = `110px ${D}`; c.fillText(fmt(WRAP.minutes), 130, 1220, 420);
    c.font = `900 44px ${B}`; c.fillText(WRAP.topSong.title, 570, 1180, 400);
    c.font = `400 34px ${B}`; c.fillText(WRAP.topSong.artist, 570, 1235, 400);

    c.fillStyle = "#0d0d0d"; c.beginPath(); c.roundRect(130, 1330, W - 260, 230, 36); c.fill();
    c.fillStyle = "#c6f432"; c.font = `700 28px ${M}`; c.fillText("LISTENING PERSONALITY", 180, 1395);
    c.fillStyle = "#f3ecd9"; c.font = `84px ${D}`; c.fillText(WRAP.persona.name, 180, 1500, W - 360);

    c.fillStyle = "#fff"; c.font = `400 30px ${M}`; c.globalAlpha = .6;
    c.fillText("made with HTML · CSS · JavaScript", 80, H - 90); c.globalAlpha = 1;

    cv.toBlob((blob) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `my-${WRAP.year}-in-sound.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast("이미지를 저장했어요");
    }, "image/png");
  }

  /* =========================================================
     배경 음악 (NOW PLAYING)
     ========================================================= */
  const BGM = { main: "1OZDaRhHHyM", top: "NytaKCgLa_Y", volume: 60 };
  const bgmFrame = $(".wr-bgm-frame", root);
  let yt = null, ytReady = false, songId = BGM.main;
  function loadBgm() {
    if (!bgmFrame || yt) return;
    if (location.protocol === "file:") {
      bgmFrame.innerHTML = `<p class="wr-bgm-note">배경 음악은 웹 주소로 열면 재생돼요.<br><a href="https://youtu.be/${BGM.main}" target="_blank" rel="noopener">YouTube에서 듣기 ↗</a></p>`;
      return;
    }
    if (window.YT && YT.Player) return createBgm();
    window.onYouTubeIframeAPIReady = createBgm;
    if (!document.getElementById("yt-api")) {
      const sc = document.createElement("script"); sc.id = "yt-api"; sc.src = "https://www.youtube.com/iframe_api";
      document.head.append(sc);
    }
  }
  function createBgm() {
    if (yt) return;
    yt = new YT.Player("wr-yt", {
      videoId: songId, width: "100%", height: "100%",
      playerVars: { autoplay: 1, controls: 1, rel: 0, playsinline: 1 },
      events: {
        onReady: () => { ytReady = true; yt.setVolume(BGM.volume); syncBgm(true); },
        onStateChange: (e) => { if (e.data === YT.PlayerState.ENDED) { yt.seekTo(0, true); yt.playVideo(); } },
      },
    });
  }
  function syncBgm(restart) {
    if (!ytReady) return;
    if (!isOpen()) return yt.pauseVideo();
    if ((yt.getVideoData() || {}).video_id !== songId) yt.loadVideoById(songId);
    else { if (restart) yt.seekTo(0, true); yt.playVideo(); }
  }
  function markSong() {
    const on = songId === BGM.top;
    $$(".song-row", root).forEach((r) => r.classList.toggle("playing", on));
    $$("[data-play]", root).forEach((b) => { b.textContent = on ? "■" : "▶"; b.setAttribute("aria-label", on ? "배경 음악으로 돌아가기" : "올해의 노래 듣기"); });
  }
  function toggleTopSong() {
    if (!ytReady) { if (location.protocol === "file:") window.open(`https://youtu.be/${BGM.top}`, "_blank", "noopener"); return; }
    songId = songId === BGM.top ? BGM.main : BGM.top;
    setPaused(songId === BGM.top);
    markSong(); syncBgm(true);
  }

  /* ---------- 방에 들어올 때마다 처음부터 ---------- */
  go(0);
  addEventListener("roomchange", () => {
    if (!isOpen()) { songId = BGM.main; markSong(); syncBgm(false); return; }
    loadBgm(); syncBgm(true);
    go(0); setPaused(false);
    if (!looping) { looping = true; requestAnimationFrame((t) => { last = t; loop(t); }); }
  });
})();

/* =========================================================
   4. 사진 방 — On My Way Here
   ========================================================= */
(function () {
  const root = $("#room-walk"), stage = $(".stage", root), svg = $(".links", root);

  const SCENES = [
    { title: "파란 물속의 물고기", en: "fish in the blue water", desc: "친구와 갔던 코엑스 아쿠아리움. 내가 좋아하는 파란 화면에 가득 움직이는 하얀 물고기를 한 참을 보다 왔다.",
      x: 16, y: 7, w: 10, h: 27, src: "images/photo/photo-01.webp", cap: { dx: -9, dy: 15, w: 9 } },
    { title: "보라색 친구", en: "a purple friend", desc: "제 2롯데월드의 메타몽 전시에서의 사진. 넓은 공터에 가득 있는 메타몽들이 영원히 귀어웠다. 왜 메타몽이 현실에 없지?",
      x: 1.5, y: 49, w: 11.5, h: 14, src: "images/photo/photo-02.webp", cap: { dx: -1, dy: -9, w: 9 } },
    { title: "풀숲의 고양이들", en: "cats in the bushes", desc: "가족끼리 갔던 여행. 어른들은 쌍화차를 마시고 어린이들은 나와 카페에 가서 에이드를 시켰다. 정원이 예쁜 그 카페의 고양이.",
      x: 12, y: 75, w: 8, h: 15, src: "images/photo/photo-03.webp", cap: { dx: -9.5, dy: 6, w: 9 } },
    { title: "싱가포르", en: "Singapore", desc: "싱가포르의 큰 수목원. 언니와의 단 둘만 간 여행이라 긴장했지만. 참 알찼던 일정이었다.",
      x: 30, y: 41, w: 7, h: 12.5, src: "images/photo/photo-04.webp", cap: null },
    { title: "한강", en: "the Han River", desc: "좋은 사람과 좋은 시간. 그리고 좋은 사람이 찍어준 예쁜 사진.",
      x: 23, y: 63, w: 8, h: 9.5, src: "images/photo/photo-05.webp", cap: { dx: 4, dy: 11, w: 7 } },
    { title: "일본 여행", en: "a trip to Japan", desc: "머물던 숙소 앞의 이자카야. 팔뚝만한 물고기 구이를 3명에서 3개를 시킬 뻔 했지만 일하시는 분이 말려주셨다.",
      x: 54, y: 9, w: 11, h: 13.5, src: "images/photo/photo-06.webp", cap: { dx: -9.5, dy: 5, w: 9 } },
    { title: "환타지 랜드", en: "Fantasy Land", desc: "롯데윌드에서 가장 좋아하는 어트랙션. 어릴 때는 마냥 예뻤는데 지금 보면 묘한 기분이 참 좋다.",
      x: 50, y: 52, w: 7.5, h: 9, src: "images/photo/photo-07.webp", cap: { dx: 8, dy: -2, w: 8 } },
    { title: "단상", en: "the center stage", desc: "잇다의 필드. 그리고 가장 중앙의 단상 사진. 살아있는 이끼를 역시 사길 잘 했다.",
      x: 56, y: 79, w: 8, h: 15, src: "images/photo/photo-08.webp", cap: { dx: -7, dy: -6, w: 7 } },
    { title: "파란 꽃", en: "blue flowers", desc: "내가 좋아하는 파란색 꽃으로 가득 채웠던 어항.",
      x: 76, y: 60, w: 10.5, h: 12.5, src: "images/photo/photo-09.webp", cap: { dx: -1.5, dy: 13.5, w: 9 } },
    { title: "수영", en: "swimming", desc: "가족끼리 갔었던 워터파크. 물 위에 비쳤던 햇빛이 참 예뻤다.",
      x: 84, y: 30, w: 8.5, h: 22, src: "images/photo/photo-10.webp", cap: { dx: 2.5, dy: 23, w: 10 } },
  ];

  const LINKS = [[0, 3], [1, 0], [2, 1], [3, 4], [6, 3], [4, 2], [6, 5], [6, 7], [7, 8], [8, 9]];

  const PATCHES = [
    { x: 31.5, y: 37, w: 11.5, h: 9 }, { x: 54, y: 50, w: 10, h: 5 },
    { x: 17, y: 34, w: 7, h: 3.5 }, { x: 91, y: 46, w: 7, h: 8 },
  ];
  const STORE_KEY = "collage-positions-v1";

  /* ---------- 유틸 ---------- */
  function rng(seed) {
    return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function makeNoise(seed) {
    const r = rng(seed), P = new Float32Array(256 * 256).map(() => r());
    const at = (x, y) => P[(y & 255) * 256 + (x & 255)];
    const sm = (t) => t * t * (3 - 2 * t);
    const n = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
      const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
      return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
    };
    return (x, y, oct = 4) => { let v = 0, amp = .5, f = 1; for (let i = 0; i < oct; i++) { v += amp * n(x * f, y * f); amp *= .5; f *= 2; } return v; };
  }

  /* =========================================================
     망점 배경
     ========================================================= */
  const noise = makeNoise(7);
  function drawBackground() {
    const cv = $(".bg", root), W = stage.clientWidth, H = stage.clientHeight;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d"), img = ctx.createImageData(W, H), d = img.data;
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const s = 1280 / W;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const u = x / W, v = y / H, X = x * s, Y = y * s;

        const edge = (noise(X / 40, Y / 40, 2) - .5) * .05;
        if (u < .17 + edge || u > .91 + edge || v < .13 + edge * 1.3 || v > .87 + edge * 1.3) continue;

        let p = .42 + .6 * (noise(X / 90, Y / 90) - .5) * 2 + (1 - v) * .3;
        p += (noise(X / 14, Y / 14, 2) - .5) * .7 + (noise(X / 4, Y / 4, 1) - .5) * .5;
        const pathX = .25 + (1 - v) * .45 + Math.sin(v * 5) * .03;
        const dist = Math.abs(u - pathX) / (.04 + v * .16);
        if (v > .42) p -= Math.max(0, 1 - dist) * .9;
        if (u > .6 && v > .4 && v < .62) p -= .25;
        const th = (bayer[(y & 3) * 4 + (x & 3)] + .5) / 16;
        if (clamp(p, 0, 1) > th) {
          const i = (y * W + x) * 4;
          d[i] = 207; d[i + 1] = 200; d[i + 2] = 168; d[i + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function makePicture(scene) {
    const pic = document.createElement("div"), img = new Image();
    pic.className = "pic";
    img.src = scene.src; img.alt = scene.title; img.draggable = false;
    pic.append(img);
    return pic;
  }

  /* =========================================================
     사진 · 캡션 배치
     ========================================================= */
  const defaults = SCENES.map((s) => ({ x: s.x, y: s.y }));
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (Array.isArray(saved)) saved.forEach((p, i) => { if (SCENES[i] && p) Object.assign(SCENES[i], p); });
  } catch (e) {}

  PATCHES.forEach((p) => {
    const el = document.createElement("div"); el.className = "patch";
    Object.assign(el.style, { left: p.x + "%", top: p.y + "%", width: p.w + "%", height: p.h + "%" });
    stage.append(el);
  });

  const nodes = SCENES.map((s, i) => {
    const el = document.createElement("div");
    el.className = "node"; el.tabIndex = 0; el.dataset.i = i;
    el.setAttribute("role", "button"); el.setAttribute("aria-label", s.title);
    el.style.transitionDelay = `${i * 70}ms`;
    el.append(makePicture(s));
    el.insertAdjacentHTML("beforeend", `<span class="num">${String(i + 1).padStart(2, "0")}</span>`);
    stage.append(el);

    let cap = null;
    if (s.cap) {
      cap = document.createElement("p"); cap.className = "caption";
      cap.innerHTML = `${s.title}<em>${s.en}</em>`;
      stage.append(cap);
    }
    return { el, cap };
  });

  function place(i) {
    const s = SCENES[i], { el, cap } = nodes[i];
    Object.assign(el.style, { left: s.x + "%", top: s.y + "%", width: s.w + "%", height: s.h + "%" });
    if (cap) Object.assign(cap.style, { left: s.x + s.cap.dx + "%", top: s.y + s.cap.dy + "%", width: s.cap.w + "%" });
  }

  /* =========================================================
     화살표 + 거리
     ========================================================= */
  const NS = "http://www.w3.org/2000/svg";
  const links = LINKS.map(([a, b, label]) => {
    const g = document.createElementNS(NS, "g"); g.classList.add("link"); g.dataset.a = a; g.dataset.b = b;
    const line = document.createElementNS(NS, "line"); const text = document.createElementNS(NS, "text");
    text.setAttribute("text-anchor", "middle");
    g.append(line, text); svg.append(g);
    return { a, b, label, g, line, text };
  });

  function drawLinks() {
    const W = stage.clientWidth, H = stage.clientHeight;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const box = (s) => ({ cx: (s.x + s.w / 2) * W / 100, cy: (s.y + s.h / 2) * H / 100, hw: s.w * W / 200, hh: s.h * H / 200 });
    const gap = W * .008;
    links.forEach((L) => {
      const A = box(SCENES[L.a]), B = box(SCENES[L.b]);
      const dx = B.cx - A.cx, dy = B.cy - A.cy, len = Math.hypot(dx, dy) || 1;

      const tA = Math.min((A.hw + gap) / Math.abs(dx || 1e-6), (A.hh + gap) / Math.abs(dy || 1e-6));
      const tB = Math.min((B.hw + gap) / Math.abs(dx || 1e-6), (B.hh + gap) / Math.abs(dy || 1e-6));
      const visible = tA + tB < .95;
      L.g.style.display = visible ? "" : "none";
      if (!visible) return;
      const x1 = A.cx + dx * tA, y1 = A.cy + dy * tA, x2 = B.cx - dx * tB, y2 = B.cy - dy * tB;
      Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => L.line.setAttribute(k, v.toFixed(1)));
      L.len = Math.hypot(x2 - x1, y2 - y1);

      let ang = Math.atan2(dy, dx) * 180 / Math.PI;
      if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
      const rad = ang * Math.PI / 180, off = W * .007;
      const mx = (x1 + x2) / 2 + Math.sin(rad) * off, my = (y1 + y2) / 2 - Math.cos(rad) * off;
      L.text.setAttribute("transform", `translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${ang.toFixed(1)})`);
      L.text.textContent = L.label || `${(len / W * 30).toFixed(2)}m`;
    });
  }

  function animateLinks() {
    links.forEach((L, i) => {
      const { line, text } = L;
      line.removeAttribute("marker-end");
      line.style.strokeDasharray = L.len; line.style.strokeDashoffset = L.len;
      text.style.opacity = 0;
      line.getBoundingClientRect();
      line.style.transition = `stroke-dashoffset .9s ease ${0.8 + i * 0.12}s`;
      text.style.transition = `opacity .6s ease ${1.4 + i * 0.12}s`;
      line.style.strokeDashoffset = 0; text.style.opacity = 1;
      line.addEventListener("transitionend", () => {
        line.style.strokeDasharray = "none"; line.style.transition = "";
        line.setAttribute("marker-end", "url(#cl-head)");
      }, { once: true });
    });
  }

  /* =========================================================
     드래그 · 크게 보기
     ========================================================= */
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(SCENES.map((s) => ({ x: s.x, y: s.y })))); } catch (e) {}
  }
  function focusNode(i) {
    stage.classList.toggle("focus", i !== null);
    links.forEach((L) => L.g.classList.toggle("hot", i !== null && (L.a == i || L.b == i)));
  }

  nodes.forEach(({ el }, i) => {
    let start = null;
    el.addEventListener("pointerenter", () => focusNode(i));
    el.addEventListener("pointerleave", () => { if (!start) focusNode(null); });
    el.addEventListener("pointerdown", (e) => {
      el.setPointerCapture(e.pointerId);
      start = { px: e.clientX, py: e.clientY, x: SCENES[i].x, y: SCENES[i].y, moved: false };
    });
    el.addEventListener("pointermove", (e) => {
      if (!start) return;
      const s = SCENES[i], dx = e.clientX - start.px, dy = e.clientY - start.py;
      if (!start.moved && Math.hypot(dx, dy) < 5) return;
      start.moved = true; el.classList.add("dragging");
      s.x = clamp(start.x + dx / stage.clientWidth * 100, 0, 100 - s.w);
      s.y = clamp(start.y + dy / stage.clientHeight * 100, 0, 100 - s.h);
      place(i); drawLinks();
    });
    const end = () => {
      if (!start) return;
      el.classList.remove("dragging");
      if (start.moved) save(); else openViewer(i);
      start = null;
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", () => { el.classList.remove("dragging"); start = null; });
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openViewer(i); } });
    el.addEventListener("focus", () => focusNode(i));
    el.addEventListener("blur", () => focusNode(null));
  });

  const viewer = $(".viewer", root);
  function openViewer(i) {
    const s = SCENES[i];
    const box = $(".viewer-img", viewer); box.innerHTML = "";
    box.append(makePicture(s));
    $(".v-no", viewer).textContent = `No. ${String(i + 1).padStart(2, "0")} / ${String(SCENES.length).padStart(2, "0")}`;
    $(".v-title", viewer).textContent = s.title;
    $(".v-desc", viewer).textContent = s.desc;
    $(".v-pos", viewer).textContent = `POSITION  x ${s.x.toFixed(1)} · y ${s.y.toFixed(1)}`;
    viewer.showModal();
  }
  $(".close", viewer).addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });

  $(".reset", root).addEventListener("click", () => {
    SCENES.forEach((s, i) => Object.assign(s, defaults[i]));
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    SCENES.forEach((_, i) => place(i)); drawLinks();
  });

  /* ---------- 방이 열릴 때 ---------- */

  SCENES.forEach((_, i) => place(i));
  const isOpen = () => rooms.dataset.current === "walk" && !rooms.hidden;
  let started = false, bgW = 0;
  function refresh() {
    if (stage.clientWidth !== bgW) { bgW = stage.clientWidth; drawBackground(); }
    drawLinks();
  }
  addEventListener("roomchange", () => {
    if (!isOpen()) { if (viewer.open) viewer.close(); return; }
    refresh();
    if (!started) { started = true; requestAnimationFrame(() => { stage.classList.add("in"); animateLinks(); }); }
  });
  let rt;
  addEventListener("resize", () => {
    if (!isOpen()) return;
    drawLinks();
    clearTimeout(rt); rt = setTimeout(refresh, 150);
  });
})();

/* =========================================================
   5. 영화 방
   ========================================================= */
(function () {
  const FRAME = { w: 1920, h: 5597 };
  const MOVIES = [
    { title: "파묘", director: "장재현", year: 2024, poster: "images/movie-01.webp",
      note: "한국의 미로 보여줄 수 있는 공포와 슬픔을 넣은 영화. 믿고 보는 배우와 감독의 작품.",
      p: [168, 134, 496, 709], t: [694, 156, 420], side: "right" },
    { title: "군체", director: "연상호", year: 2026, poster: "images/movie-02.webp",
      note: "잘못된 신념을 가진 사람이 행동력을 갖춘다면 생기는 일. 구교환의 매력적인 악역을 볼 수 있었던 영화.",
      p: [1384, 566, 439, 622], t: [923, 1088, 420], side: "left", tAlign: "bottom" },
    { title: "괴물", director: "고레에다 히로카즈", year: 2023, poster: "images/movie-03.webp",
      note: "감독과 연출의 의도에 따라 계속해서 의심하고, 유추하다 그 모습 자체가 괴물이 아닐까 하는 생각이 드는 영화.",
      p: [350, 1237, 453, 664], t: [825, 1558, 459], side: "right" },
    { title: "불한당: 나쁜 놈들의 세상", director: "변성현", year: 2017, poster: "images/movie-04.webp",
      note: "느와르 물을 좋아한다면 한 번쯤 챙겨봐야 하는 영화. 색감과 대사 그리고 사운드까지 모두 완벽하다. 시리게 파란 새벽을 좋아한다면 추천.",
      p: [1299, 2015, 488, 700], t: [849, 2037, 420], side: "left" },
    { title: "한니발", director: "브라이언 풀러 (시리즈)", year: 2013, poster: "images/movie-05.webp",
      note: "아름다우면서 동시에 잔인하게도 필요에만 의한 살인. 영원히 다음 시리즈를 기다리게 되는 드라마.",
      p: [212, 2413, 499, 665], t: [741, 2930, 420], side: "right", tAlign: "bottom" },
    { title: "메기", director: "이옥섭", year: 2019, poster: "images/movie-06.webp",
      note: "의심, 신뢰, 그리고 지금 사회의 청년들의 이야기를 다채로운 색감과 웃음으로 녹인 슬픔을 즐길 수 있다.",
      p: [1258, 3084, 448, 641], t: [808, 3360, 420], side: "left" },
    { title: "검은 사제들", director: "장재현", year: 2015, poster: "images/movie-07.webp",
      note: "나를 귀신과 악마가 나오는 영화에 입문하게 해준 영화. 몰입감과 비주얼이 숨막히다.",
      p: [405, 3778, 488, 699], t: [923, 3800, 420], side: "right" },
    { title: "사바하", director: "장재현", year: 2019, poster: "images/movie-08.webp",
      note: "신흥종교를 다룬 스릴러 영화. 아는 맛이라 더 쉽게 즐길 수 있는..",
      p: [1279, 4753, 522, 745], t: [829, 5330, 420], side: "left", tAlign: "bottom" },
  ];

  const CURVE = [[330, 68.9], [1592.5, 968.4], [215, 1998.4], [1502.5, 2905.9], [534, 3498.9], [1613, 4177.4]];

  const TAIL = { c2: [865, 5031.9], end: [2.5, 5097.4] };
  const BEND = .72;
  const root = $("#room-movie"), reel = $(".mv-reel", root);
  const u = (v) => +(v / FRAME.w * 100).toFixed(3);
  reel.style.setProperty("--frame-h", u(FRAME.h));

  const items = MOVIES.map((m, i) => {
    const el = document.createElement("article");
    el.className = `mv-item mv-${m.side}`;
    const [px, py, pw, ph] = m.p, [tx, ty, tw] = m.t;
    Object.entries({ px, py, pw, ph, tx, ty, tw }).forEach(([k, v]) => el.style.setProperty(`--${k}`, u(v)));

    if (m.tAlign === "bottom") { el.classList.add("mv-tbottom"); el.style.setProperty("--tb", u(FRAME.h - (py + ph))); }
    el.innerHTML = `
      <figure class="mv-poster"><img src="${m.poster}" alt="${m.title} 포스터" loading="lazy" decoding="async" /></figure>
      <div class="mv-text">
        <p class="mv-no">${pad2(i + 1)} — ${m.year}</p>
        <h3 class="mv-title">${m.title}</h3>
        <p class="mv-dir">감독 ${m.director}</p>
        <p class="mv-note">${m.note}</p>
      </div>`;

    reel.append(el);
    return el;
  });
  const posters = items.map((it) => $(".mv-poster", it));

  const P = CURVE;
  function pathD(top) {
    let d = `M ${P[0][0]} ${top} L ${P[0][0]} ${P[0][1]}`;
    for (let i = 0; i < P.length - 1; i++) {
      const [x1, y1] = P[i], [x2, y2] = P[i + 1], dy = y2 - y1;
      d += ` C ${x1} ${y1 + dy * BEND} ${x2} ${y2 - dy * BEND} ${x2} ${y2}`;
    }
    const last = P[P.length - 1];
    return d + ` C ${last[0]} ${last[1] + (TAIL.end[1] - last[1]) * BEND} ${TAIL.c2.join(" ")} ${TAIL.end.join(" ")}`;
  }

  reel.insertAdjacentHTML("afterbegin", `
    <svg class="mv-curve" viewBox="0 0 ${FRAME.w} ${FRAME.h}" aria-hidden="true">
      <defs>
        <mask id="mv-holes" class="mv-area" maskUnits="userSpaceOnUse" fill="none">
          <path class="mv-p" stroke="#fff" stroke-width="210" />
          <path class="mv-p" stroke="#000" stroke-width="182" stroke-dasharray="18 22" />
          <path class="mv-p" stroke="#fff" stroke-width="140" />
          <path class="mv-p" stroke="#7a7a7a" stroke-width="124" stroke-dasharray="150 12" />
        </mask>
        <mask id="mv-reveal" class="mv-area" maskUnits="userSpaceOnUse">
          <path class="mv-p mv-mask" fill="none" stroke="#fff" stroke-width="260" />
        </mask>
      </defs>
      <path class="mv-p mv-film-ghost" mask="url(#mv-holes)" />
      <g mask="url(#mv-reveal)"><path class="mv-p mv-film" mask="url(#mv-holes)" /></g>
    </svg>`);
  const draw$ = $(".mv-mask", reel);
  let top = null, total = 0, table = null;

  function build() {
    const t = -reel.offsetTop * FRAME.w / reel.offsetWidth;
    if (top !== null && Math.abs(t - top) < 1) return;
    top = t;
    const d = pathD(top);
    $$(".mv-p", reel).forEach((p) => p.setAttribute("d", d));
    $$(".mv-area", reel).forEach((m) => { m.setAttribute("x", -300); m.setAttribute("y", top - 300); m.setAttribute("width", FRAME.w + 600); m.setAttribute("height", FRAME.h - top + 600); });
    total = draw$.getTotalLength(); table = [];
    for (let k = 0; k <= 800; k++) { const l = total * k / 800; table.push([l, draw$.getPointAtLength(l).y]); }
    draw$.style.strokeDasharray = total;
  }
  function lengthAtY(y) {
    if (y <= table[0][1]) return 0;
    if (y >= table[table.length - 1][1]) return total;
    let lo = 0, hi = table.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (table[mid][1] < y) lo = mid; else hi = mid; }
    const [l0, y0] = table[lo], [l1, y1] = table[hi];
    return l0 + (l1 - l0) * ((y - y0) / ((y1 - y0) || 1));
  }

  let ticking = false;
  function draw() {
    ticking = false;
    if (!reel.offsetWidth) return;
    const reach = root.scrollTop + root.clientHeight * .62 - reel.offsetTop;
    reel.style.setProperty("--fill", `${clamp(reach, 0, reel.offsetHeight)}px`);
    build();
    const l = lengthAtY(reach / reel.offsetHeight * FRAME.h);
    draw$.style.strokeDashoffset = total - l;
    items.forEach((it, i) => it.classList.toggle("on", posters[i].offsetTop + posters[i].offsetHeight * .3 < reach));
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(draw); } };
  root.addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  addEventListener("roomchange", request);
})();

/* =========================================================
   6. 게임 방
   ========================================================= */
(function () {
  const GAMES = [
    { name: "Cuphead",           hours: 42,  last: "2026-12-06", color: "#ffd119", cover: "images/game/game-01.webp" },
    { name: "Hollow Knight",     hours: 118, last: "2026-12-02", color: "#112f71", cover: "images/game/game-02.webp" },
    { name: "Baldur's Gate 3",   hours: 196, last: "2026-11-27", color: "#153250", cover: "images/game/game-03.webp" },
    { name: "Resident Evil 2",   hours: 35,  last: "2026-11-18", color: "#162930", cover: "images/game/game-04.webp" },
    { name: "Biohazard Requiem", hours: 21,  last: "2026-11-09", color: "#4f4c4e", cover: "images/game/game-05.webp" },
    { name: "BOMBANANA!",        hours: 9,   last: "2026-10-30", color: "#f80703", cover: "images/game/game-06.webp" },
    { name: "Final Fantasy XVI", hours: 74,  last: "2026-10-12", color: "#2d2e31", cover: "images/game/game-07.webp" },
    { name: "Biohazard RE:4",    hours: 48,  last: "2026-09-25", color: "#2b2e30", cover: "images/game/game-08.webp" },
    { name: "Big Walk",          hours: 6,   last: "2026-09-03", color: "#5894b3", cover: "images/game/game-09.webp" },
  ];
  const root = $("#room-game"), list = $(".gl-list", root), grid = $(".gl-grid", root), recent = $(".gl-recent", root);
  const home = $(".gl-home", root), detail = $(".gl-detail", root), search = $(".gl-search", root);
  $$(".gl-count", root).forEach((e) => (e.textContent = `(${GAMES.length})`));

  const isLight = (hex) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (r * 299 + g * 587 + b * 114) / 1000 > 150; };

  const fmtDate = (s) => { const [y, m, d] = s.split("-").map(Number); return `${y}년 ${m}월 ${d}일`; };
  function build() {
    list.innerHTML = GAMES.map((g, i) => `<li><button type="button" data-g="${i}"><img src="${g.cover}" alt="" />${g.name}</button></li>`).join("");
    grid.innerHTML = GAMES.map((g, i) => `<button type="button" class="gl-card" data-g="${i}"><img src="${g.cover}" alt="${g.name} 표지" /><span class="gl-name">${g.name}</span></button>`).join("");
    recent.innerHTML = GAMES.map((g, i) => [g, i]).sort((a, b) => b[0].last.localeCompare(a[0].last)).slice(0, 3)
      .map(([g, i]) => `<button type="button" class="gl-card" data-g="${i}"><img src="${g.cover}" alt="${g.name} 표지" /><p><b>${g.name}</b><small>총 ${g.hours.toLocaleString("ko-KR")}시간</small></p></button>`).join("");
  }

  /* ---------- 게임 열기 / 닫기 ---------- */
  function openGame(i) {
    const g = GAMES[i], bg = g.color || "#2a475e";
    detail.style.setProperty("--gl-bg", bg);
    detail.style.setProperty("--gl-fg", isLight(bg) ? "#111" : "#fff");
    $(".gl-d-name", detail).textContent = g.name;
    $(".gl-d-time b", detail).textContent = g.hours.toLocaleString("ko-KR");
    $(".gl-d-last", detail).textContent = `마지막 플레이 · ${fmtDate(g.last)}`;
    home.hidden = true; detail.hidden = false;
    $$(".gl-list button", root).forEach((b) => b.classList.toggle("on", +b.dataset.g === i));
    root.scrollTop = 0;
  }
  function closeGame() {
    detail.hidden = true; home.hidden = false;
    $$(".gl-list button", root).forEach((b) => b.classList.remove("on"));
  }
  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-g]");
    if (t) openGame(+t.dataset.g);
    if (e.target.closest(".gl-back")) closeGame();
  });
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && !detail.hidden) closeGame(); });

  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    $$("[data-g]", root).forEach((el) => { const hit = !q || GAMES[+el.dataset.g].name.toLowerCase().includes(q); (el.closest("li") || el).hidden = !hit; });
  });
  addEventListener("roomchange", () => {
    if (rooms.dataset.current !== "game" || rooms.hidden) return;
    if (!list.children.length) build();
    closeGame();
  });
})();

/* =========================================================
   7. 독서 방
   ========================================================= */
(function () {
  const READING = [
    { title: "현장 검증",             author: "이종관",                publisher: "",       note: "프로파일러의 시각으로 사건을 바라본다는 것이 이런 느낌이구나를 알게 해주는 책." },
    { title: "작별하지 않는다",        author: "한강",            publisher: "문학동네", note: "여러 사람들을 오가며 담백하게 써내려가는 이야기는 오랜 여운을 남겼었다." },
    { title: "브람스를 좋아하세요...", author: "프랑수아즈 사강",  publisher: "",       note: "고전이 주는 특유의 곱씹어 읽어야 하는 글로 적혀내려간 한 형태의 사랑 이야기." },
    { title: "하나와 엘리스 살인사건", author: "이와이 슌지",      publisher: "",       note: "살해당한 학생과 1년 째 학교에 나오지 않고 있는 학생의 교차점은 어디였을까." },
    { title: "마이너 코드 러브송",     author: "막강",                publisher: "",       note: "짧지만 날것의, 여운이 남는 시들." },
    { title: "악의 마음을 읽는 자들",       author: "권일용, 고나무",                publisher: "",       note: "프로파일로 다듬어졌던 사건들의 이야기를 자세히 읽을 수 있는 책." },
  ];
  const root = $("#room-reading"), shelf = $(".shelf", root);

  $("#reading-list", root).innerHTML = READING.map((b, i) => `<li><span class="r-n">${pad2(i + 1)}</span><span class="r-t">${b.title}</span>
    <span class="r-m">${[b.author, b.publisher].filter(Boolean).join(" · ")}</span>${b.note ? `<p class="r-d">${b.note}</p>` : ""}</li>`).join("");

  const COLORS = ["#7b2e22", "#355e3b", "#c9a464", "#2d3e63", "#8a5a2b", "#5b2a3a", "#d8c9a7"];
  let seed = 4207; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const rows = [0, 1].map(() => {
    const row = document.createElement("div"); row.className = "shelf-row";
    const books = [];
    for (let used = 0; ;) {
      const w = 4.2 + rnd() * 3.6, hgt = 70 + rnd() * 24;
      if (used + w > 96) break;
      const el = document.createElement("div"); el.className = "bk";
      el.style.cssText = `--w:${w}cqi;--h:${hgt}%;--c:${COLORS[Math.floor(rnd() * COLORS.length)]}`;
      row.append(el); used += w + .55;
      books.push({ el, l: 0, r: 0, y: 0, until: 0 });
    }
    shelf.append(row);
    return { el: row, books };
  });

  const LIFT = .055;
  let px = 0, py = 0, inside = false, running = false;

  function measure() {
    const sr = shelf.getBoundingClientRect();
    rows.forEach((r) => {
      const rr = r.el.getBoundingClientRect(); r.top = rr.top - sr.top; r.bottom = rr.bottom - sr.top;
      r.books.forEach((b) => { const br = b.el.getBoundingClientRect(); b.l = br.left - sr.left; b.r = br.right - sr.left; });
    });
  }
  function step(now) {
    const lift = LIFT * shelf.clientWidth;
    let moving = false;
    rows.forEach((r) => {
      const active = inside && py >= r.top && py <= r.bottom;
      r.books.forEach((b) => {
        if (active && px >= b.l && px <= b.r) b.until = now + 120;
        const target = now < b.until ? lift : 0;
        b.y += (target - b.y) * (target > b.y ? .22 : .12);
        if (Math.abs(target - b.y) > .1) moving = true; else b.y = target;
        b.el.style.transform = `translateY(${-b.y.toFixed(2)}px)`;
      });
    });
    if (moving || inside) requestAnimationFrame(step); else running = false;
  }
  const kick = () => { if (!running) { running = true; requestAnimationFrame(step); } };
  shelf.addEventListener("pointermove", (e) => {
    if (!inside) measure();
    const r = shelf.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; inside = true; kick();
  });
  shelf.addEventListener("pointerleave", () => { inside = false; kick(); });

  shelf.addEventListener("pointerenter", measure);
})();

/* ---------- 스크롤 루프 ---------- */
let ticking = false;
function frame() { drawCurtain(); ticking = false; }
const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
addEventListener("scroll", request, { passive: true });
addEventListener("resize", request);
document.fonts && document.fonts.ready.then(request);
frame();
