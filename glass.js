/* =========================================================
   유리 조각 (Three.js r147)
   ========================================================= */
(function () {
  const stage = document.getElementById("glass-stage");
  const canvas = document.getElementById("glass");
  function fallback() {
    canvas.hidden = true;
    const doors = document.getElementById("glass-doors");
    doors.classList.remove("sr-only"); doors.classList.add("glass-doors");
  }
  if (!window.THREE || !THREE.RoomEnvironment) return fallback();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (e) { return fallback(); }

  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;

  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 13);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe8d8, 1.4); rim.position.set(-6, -3, -4); scene.add(rim);

  /* ---------- 시드 난수 ---------- */
  let seed = 20060407;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();

  /* =========================================================
     1. 조각 이미지
     ========================================================= */
  function themeTexture(piece) {
    let tex;
    if (piece.src) {
      tex = new THREE.TextureLoader().load(window.PIECE_IMAGES[piece.src] || piece.src, (t) => {
        mats.get(piece).forEach((m) => (m.uniforms.uAspect.value = t.image.width / t.image.height));
      });
    } else tex = new THREE.CanvasTexture(window.paintScene(piece.paint, 512));
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }
  const mats = new Map();

  /* =========================================================
     2. 유리판 깨기
     ========================================================= */
  const W = 9.6, H = 5.4, N = PIECES.length;
  const sites = [];
  while (sites.length < N) {
    let best = null, bestD = -1;
    for (let k = 0; k < 14; k++) {
      const p = [rr(-W / 2 + .6, W / 2 - .6), rr(-H / 2 + .5, H / 2 - .5)];
      const d = Math.min(...sites.map((s) => Math.hypot(s[0] - p[0], (s[1] - p[1]) * 1.4)), 99);
      if (d > bestD) { bestD = d; best = p; }
    }
    sites.push(best);
  }
  const clip = (poly, nx, ny, c) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c;
      if (da <= 0) out.push(a);
      if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  };
  const cells = sites.map((s, i) => {
    let poly = [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]];
    sites.forEach((o, j) => {
      if (i === j) return;
      const nx = o[0] - s[0], ny = o[1] - s[1];
      poly = clip(poly, nx, ny, nx * (s[0] + o[0]) / 2 + ny * (s[1] + o[1]) / 2);
    });
    return poly;
  });

  function jag(poly) {
    const out = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(2, Math.round(len / .35)), px = -(b[1] - a[1]) / len, py = (b[0] - a[0]) / len;
      for (let k = 0; k < n; k++) {
        const t = k / n, j = k === 0 ? 0 : rr(-.07, .07);
        out.push([a[0] + (b[0] - a[0]) * t + px * j, a[1] + (b[1] - a[1]) * t + py * j]);
      }
    });
    return out;
  }

  /* =========================================================
     3. 재질
     ========================================================= */

  const faceMat = new THREE.MeshPhysicalMaterial({
    color: 0x000000, metalness: 0, roughness: .02, ior: 1.5,
    specularIntensity: .8, envMapIntensity: .22,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });

  const edgeMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1f18, emissive: 0x03100a, metalness: 0, roughness: .05, ior: 1.5,
    specularIntensity: 1, envMapIntensity: .75,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });

  const imgVert = `
    uniform vec4 uBox; varying vec2 vUv;
    void main(){ vUv = (position.xy - uBox.xy) / uBox.z + .5;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const imgFrag = `
    uniform sampler2D uMap; uniform float uProgress, uAlpha, uTime, uSheen, uAspect; uniform vec3 uTint; uniform vec2 uShift;
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){
      float nn = n(vUv * 4.) * .7 + n(vUv * 11.) * .3;
      float r = uProgress * 1.4 - nn * .4;
      float a = smoothstep(.42, .58, r) * uAlpha;
      if (a < .003) discard;
      float zoom = 1.12 - uProgress * .12;
      vec2 uv = (vUv - .5) / zoom;
      if (uAspect > 1.) uv.x /= uAspect; else uv.y *= uAspect;
      uv += .5 + uShift;
      vec3 c = texture2D(uMap, uv).rgb * uTint;
      float band = vUv.x * .8 + vUv.y * .55 - .75 - sin(uTime * .35) * .12;
      c += uSheen * (smoothstep(.16, 0., abs(band)) * .05 + smoothstep(.035, 0., abs(band - .2)) * .07);
      gl_FragColor = linearToOutputTexel(vec4(c, a));
    }`;

  /* =========================================================
     4. 조각 만들기
     ========================================================= */
  const group = new THREE.Group(); scene.add(group);
  const shards = [];
  const DEPTH = .28;

  cells.forEach((poly, i) => {
    const piece = PIECES[i];
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    const pts = jag(poly).map(([x, y]) => new THREE.Vector2((x - cx) * .93, (y - cy) * .93));
    const shape = new THREE.Shape(pts);

    const geo = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: true, bevelThickness: .06, bevelSize: .055, bevelSegments: 3, curveSegments: 1 });
    geo.translate(0, 0, -DEPTH / 2);
    const glass = new THREE.Mesh(geo, [faceMat, edgeMat]);
    glass.renderOrder = 20;
    glass.userData.index = i;

    const inner = new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => p.clone().multiplyScalar(.9))));
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    pts.forEach((p) => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); });
    const box = new THREE.Vector4((minX + maxX) / 2, (minY + maxY) / 2, Math.max(maxX - minX, maxY - minY), 0);
    const tex = themeTexture(piece);
    const layers = [
      { z: 0, alpha: .96, tint: [.9, .9, .9], shift: [0, 0], off: [0, 0], scale: 1, add: false },
      { z: .01, alpha: .32, tint: [1, .25, .2], shift: [.025, .008], off: [.07, .02], scale: 1.05, add: true },
      { z: .02, alpha: .3, tint: [.2, .55, 1], shift: [-.022, -.01], off: [-.06, -.025], scale: 1.04, add: true },
    ];
    const list = [];
    const imgs = layers.map((L) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: imgVert, fragmentShader: imgFrag, side: THREE.DoubleSide,

        transparent: true, depthTest: false, depthWrite: false,
        blending: L.add ? THREE.AdditiveBlending : THREE.NormalBlending,
        uniforms: { uMap: { value: tex }, uAspect: { value: 1 }, uProgress: { value: 0 }, uAlpha: { value: L.alpha }, uTime: { value: 0 }, uSheen: { value: L.add ? 0 : 1 },
          uTint: { value: new THREE.Vector3(...L.tint) }, uShift: { value: new THREE.Vector2(...L.shift) }, uBox: { value: box } },
      });
      list.push(m);
      const mesh = new THREE.Mesh(inner, m);
      mesh.position.set(L.off[0], L.off[1], L.z);
      mesh.scale.setScalar(L.scale);
      mesh.renderOrder = L.add ? 11 : 10;
      return mesh;
    });
    mats.set(piece, list);

    const holder = new THREE.Group();
    holder.add(glass, ...imgs);

    const base = {
      pos: new THREE.Vector3(cx * 1.16, cy * 1.2, rr(-.9, .6)),
      rot: new THREE.Euler(rr(-.45, .45), rr(-.55, .55), rr(-.25, .25)),
    };
    holder.position.copy(base.pos); holder.rotation.copy(base.rot);
    group.add(holder);
    shards.push({ holder, glass, mats: list, base, p: 0, phase: rnd() * 6.28, hover: 0 });
  });

  /* =========================================================
     5. 배경 그라데이션
     ========================================================= */
  const THEMES = {
    base:      ["#15161b", "#23262f", "#3b3f4c"],
    movie:     ["#050505", "#262626", "#8f8f8f"],
    game:      ["#070b26", "#3a1b5c", "#b4468e"],
    music:     ["#b8407a", "#ee7aa2", "#f6d36b"],
    walk:      ["#1d5537", "#72b083", "#f3f8f1"],
    reading:   ["#24180f", "#6b4a2f", "#d8c9a7"],
    portfolio: ["#15152a", "#3b2a6e", "#f2804a"],
  };
  const STARS = { game: 1 };
  const hex = (h) => new THREE.Vector3(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
  const THEME_V = Object.fromEntries(Object.entries(THEMES).map(([k, v]) => [k, v.map(hex)]));
  const bgNow = THEMES.base.map(hex), bgStar = { now: 0 };

  const word = document.createElement("canvas"); word.width = 2048; word.height = 1024;
  const wordTex = new THREE.CanvasTexture(word);
  const drawWord = () => {
    const c = word.getContext("2d"); c.clearRect(0, 0, 2048, 1024);
    c.font = "300px 'Cutive Mono', monospace"; c.textAlign = "center"; c.textBaseline = "middle";
    c.strokeStyle = "rgba(255,255,255,1)"; c.lineWidth = 2; c.strokeText("Fragmental.", 1024, 512);
    wordTex.needsUpdate = true;
  };
  drawWord(); if (document.fonts) document.fonts.ready.then(drawWord);
  const bgMat = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: { uC1: { value: bgNow[0] }, uC2: { value: bgNow[1] }, uC3: { value: bgNow[2] }, uTime: { value: 0 }, uStar: { value: 0 }, uWord: { value: wordTex } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      uniform vec3 uC1, uC2, uC3; uniform float uTime, uStar; uniform sampler2D uWord; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){
        vec2 p = vUv;
        float w = n(p * 3. + vec2(uTime * .05, -uTime * .04)) * .22 + n(p * 7. - uTime * .03) * .08;
        float t = clamp(p.x * .62 + p.y * .38 + w - .15, 0., 1.);
        vec3 col = mix(uC1, uC2, smoothstep(0., .55, t));
        col = mix(col, uC3, smoothstep(.45, 1., t));
        vec2 sp = p * vec2(520., 260.), g = floor(sp); float s = h(g);
        float dot_ = smoothstep(.34, .0, length(fract(sp) - .5));
        col += uStar * step(.985, s) * dot_ * (.55 + .45 * sin(uTime * 2. + s * 60.)) * mix(vec3(.75, .8, 1.), vec3(1., .8, .95), fract(s * 7.));
        float a = texture2D(uWord, (p - .5) * vec2(1.25, 1.25) + .5).a;
        float lum = dot(col, vec3(.299, .587, .114));
        col += a * (lum > .55 ? -.12 : .12);
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(26, 13), bgMat);
  backdrop.position.z = -4; backdrop.renderOrder = -1; scene.add(backdrop);

  /* =========================================================
     6. 호버 · 애니메이션
     ========================================================= */
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(9, 9), look = new THREE.Vector2();
  let hovered = -1;
  const cap = document.getElementById("glass-cap"), gcName = document.getElementById("gc-name"), gcDesc = document.getElementById("gc-desc");

  const IDLE = { name: gcName.textContent, desc: gcDesc.textContent };
  function setCaption(i) {
    document.getElementById("gc-no").textContent = i < 0 ? `— / ${String(N).padStart(2, "0")}` : `${String(i + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}`;
    gcName.textContent = i < 0 ? IDLE.name : PIECES[i].name;
    gcDesc.textContent = i < 0 ? IDLE.desc : PIECES[i].desc;
    cap.classList.remove("swap"); void cap.offsetWidth; cap.classList.add("swap");
  }
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    look.copy(mouse);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(shards.map((s) => s.glass))[0];
    const i = hit ? hit.object.userData.index : -1;
    if (i !== hovered) { hovered = i; setCaption(i); stage.classList.toggle("hovering", i >= 0); }
  }
  canvas.addEventListener("pointermove", pick);

  let downType = "mouse", hoverAtDown = -1;
  canvas.addEventListener("pointerdown", (e) => { downType = e.pointerType; hoverAtDown = hovered; pick(e); });
  canvas.addEventListener("click", (e) => {
    if (downType === "mouse") pick(e);
    if (hovered < 0) return;
    if (downType !== "mouse" && hoverAtDown !== hovered) return;
    window.openRoom && window.openRoom(hovered);
  });

  addEventListener("roomchange", () => { hovered = -1; setCaption(-1); stage.classList.remove("hovering"); look.set(0, 0); });
  canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hovered = -1; setCaption(-1); stage.classList.remove("hovering"); look.set(0, 0); } });

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const visW = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z * camera.aspect;
    const visH = visW / camera.aspect, wide = camera.aspect > 1.1;
    group.scale.setScalar(Math.min((visW * (wide ? .7 : .94)) / (W * 1.2), (visH * .82) / (H * 1.25)));
    group.position.x = wide ? visW * .08 : 0;
  }
  addEventListener("resize", resize); resize();

  let visible = false, looping = false, last = performance.now(), time = 0;
  const inRoom = () => document.documentElement.classList.contains("in-room");
  function start() {
    if (looping || !visible || inRoom()) return;
    looping = true; last = performance.now(); requestAnimationFrame(loop);
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }, { threshold: 0 }).observe(stage);
  addEventListener("roomchange", start);

  const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
  function loop(now) {
    if (!visible || inRoom()) { looping = false; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;

    shards.forEach((s, i) => {
      const on = i === hovered ? 1 : 0;
      s.hover += (on - s.hover) * Math.min(1, dt * 6);
      s.p += (on - s.p) * Math.min(1, dt * (on ? 2.2 : 3.5));

      const f = 1 - s.hover * .8;
      tmpE.set(s.base.rot.x * f + Math.sin(time * .6 + s.phase) * .06 * f,
               s.base.rot.y * f + Math.cos(time * .5 + s.phase) * .08 * f,
               s.base.rot.z * f);
      tmpQ.setFromEuler(tmpE); s.holder.quaternion.slerp(tmpQ, Math.min(1, dt * 5));
      s.holder.position.set(s.base.pos.x, s.base.pos.y + Math.sin(time * .8 + s.phase) * .05, s.base.pos.z + s.hover * 1.4);
      s.holder.scale.setScalar(1 + s.hover * .08);
      s.mats.forEach((m) => { m.uniforms.uProgress.value = s.p; m.uniforms.uTime.value = time; });
    });

    camera.position.x += (look.x * .7 - camera.position.x) * dt * 2;
    camera.position.y += (look.y * .45 - camera.position.y) * dt * 2;

    const key = hovered >= 0 ? PIECES[hovered].room : "base", target = THEME_V[key] || THEME_V.base, k = Math.min(1, dt * 2.6);
    target.forEach((v, j) => bgNow[j].lerp(v, k));
    bgStar.now += ((STARS[key] ? 1 : 0) - bgStar.now) * k;
    bgMat.uniforms.uTime.value = time; bgMat.uniforms.uStar.value = bgStar.now;

    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
})();
