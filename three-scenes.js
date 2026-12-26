/* =========================================================
   MIRA · 3D scenes (Three.js r128)
   1. Hero    : dress form + flowing fabric + sparkles
   2. About   : thread spool + needle
   3. Skills  : clothes hanger
   4. Contact : needle, looping thread and buttons
   ========================================================= */
(function () {
  "use strict";
  if (typeof THREE === "undefined") return;   // 3D is a bonus: the page works without it

  var TEAL = 0x20e2d7, YELLOW = 0xf9fea5;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mouse = { x: 0, y: 0 };

  window.addEventListener("pointermove", function (e) {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  /* ---------- shared helper: renderer, camera, lights, loop ---------- */
  function makeScene(box, opts, build) {
    var canvas = box.querySelector("canvas");
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    } catch (e) { box.classList.add("no-webgl"); return; }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(opts.fov || 40, 1, 0.1, 100);
    camera.position.set(0, opts.camY || 0, opts.camZ || 7);

    scene.add(new THREE.AmbientLight(0xffffff, 0.32));
    var key = new THREE.DirectionalLight(0xffffff, 0.75);
    key.position.set(3, 4, 5);
    scene.add(key);
    var tealLight = new THREE.PointLight(TEAL, 0.9, 20);
    tealLight.position.set(-4, 1, 3);
    scene.add(tealLight);
    var yellowLight = new THREE.PointLight(YELLOW, 0.55, 20);
    yellowLight.position.set(4, -2, 3);
    scene.add(yellowLight);

    var api = build(scene, camera) || {};
    var visible = true, clock = new THREE.Clock();

    function resize() {
      var w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(box);
    else window.addEventListener("resize", resize);

    function frame() {
      var t = clock.getElapsedTime();
      if (api.update) api.update(t);
      renderer.render(scene, camera);
    }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { rootMargin: "100px" }).observe(box);
    }
    if (reduce) { if (api.update) api.update(1.2); renderer.render(scene, camera); return; }
    (function loop() {
      requestAnimationFrame(loop);
      if (visible && !document.hidden) frame();
    })();
  }

  function mat(color, rough, metal) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.5 : rough, metalness: metal || 0 });
  }

  /* ---------- 1. HERO: dress form with flowing fabric ---------- */
  function buildHero(scene) {
    var g = new THREE.Group();
    scene.add(g);

    // body profile, smoothed, then turned on a lathe
    var prof = [[0.001,-1.25],[0.55,-1.2],[0.64,-0.75],[0.5,-0.3],[0.62,0.15],[0.72,0.55],[0.62,0.95],[0.46,1.15],[0.22,1.3],[0.16,1.5],[0.001,1.55]]
      .map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var pts = new THREE.SplineCurve(prof).getPoints(60);
    var body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), mat(YELLOW, 0.45, 0.05));
    body.scale.set(1.08, 1, 0.8);
    g.add(body);

    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 24), mat(TEAL, 0.3, 0.5));
    knob.position.y = 1.66;
    g.add(knob);

    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 20), mat(TEAL, 0.3, 0.6));
    pole.position.y = -2.05;
    g.add(pole);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.1, 40), mat(TEAL, 0.35, 0.5));
    base.position.y = -2.95;
    g.add(base);

    // measuring tape around the waist
    var tape = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.03, 12, 90), mat(TEAL, 0.4, 0.2));
    tape.rotation.x = Math.PI / 2;
    tape.position.y = -0.3;
    tape.scale.set(1.08, 0.8, 1);
    g.add(tape);

    // fabric: a wavy plane, coloured teal to yellow
    var W = 1.7, H = 2.8, sx = 36, sy = 56;
    var fgeo = new THREE.PlaneGeometry(W, H, sx, sy);
    var cols = [], c1 = new THREE.Color(TEAL), c2 = new THREE.Color(YELLOW), cc = new THREE.Color();
    var pa = fgeo.attributes.position;
    for (var i = 0; i < pa.count; i++) {
      cc.copy(c1).lerp(c2, (pa.getY(i) + H / 2) / H);
      cols.push(cc.r, cc.g, cc.b);
    }
    fgeo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    var base0 = pa.array.slice();
    var fabric = new THREE.Mesh(fgeo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 }));
    fabric.position.set(1.15, -0.2, 0.1);
    fabric.rotation.y = -0.75;
    g.add(fabric);

    // sparkles
    var n = 140, sp = new Float32Array(n * 3);
    for (i = 0; i < n; i++) {
      var r = 2.4 + Math.random() * 1.6, th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1);
      sp[i * 3] = r * Math.sin(ph) * Math.cos(th);
      sp[i * 3 + 1] = r * Math.cos(ph) * 0.9;
      sp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    var sgeo = new THREE.BufferGeometry();
    sgeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    var sparkles = new THREE.Points(sgeo, new THREE.PointsMaterial({ color: YELLOW, size: 0.06, transparent: true, opacity: 0.9 }));
    scene.add(sparkles);

    g.position.y = 0.65;
    g.scale.setScalar(0.92);

    return {
      update: function (t) {
        // wave the fabric
        var p = fgeo.attributes.position.array;
        for (var k = 0; k < pa.count; k++) {
          var x = base0[k * 3], y = base0[k * 3 + 1];
          var hang = (H / 2 - y) / H;            // 0 at top, 1 at the bottom
          p[k * 3 + 2] = Math.sin(x * 4.2 + t * 1.8 + y * 1.8) * 0.26 * (0.25 + hang) + Math.sin(y * 2.6 - t * 1.2) * 0.1 + x * x * 0.35;
          p[k * 3] = x + Math.sin(y * 1.6 + t * 1.4) * 0.05 * hang;
        }
        fgeo.attributes.position.needsUpdate = true;
        fgeo.computeVertexNormals();

        g.rotation.y = Math.sin(t * 0.4) * 0.5 + mouse.x * 0.6;
        g.rotation.x = mouse.y * 0.1;
        g.position.y = 0.65 + Math.sin(t * 1.2) * 0.06;
        sparkles.rotation.y = t * 0.06;
        sparkles.rotation.x = Math.sin(t * 0.2) * 0.1;
      }
    };
  }

  /* ---------- 2. ABOUT: thread spool + needle ---------- */
  function buildSpool(scene) {
    var g = new THREE.Group();
    scene.add(g);

    // thread texture: fine stripes
    var cv = document.createElement("canvas");
    cv.width = 8; cv.height = 128;
    var cx = cv.getContext("2d");
    for (var y = 0; y < 128; y += 4) {
      cx.fillStyle = (y / 4) % 2 ? "#20e2d7" : "#14b8ae";
      cx.fillRect(0, y, 8, 4);
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);

    var core = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.7, 32), mat(YELLOW, 0.5));
    var thread = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.5, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    var f1 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.14, 48), mat(YELLOW, 0.4, 0.1));
    var f2 = f1.clone();
    f1.position.y = 0.82; f2.position.y = -0.82;
    g.add(core, thread, f1, f2);

    // thread end leaving the spool, going to the needle eye
    var curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.95, 0.2, 0), new THREE.Vector3(1.8, 0.6, 0.4), new THREE.Vector3(2.3, 1.5, 0.2),
      new THREE.Vector3(1.6, 2.7, 0.15), new THREE.Vector3(0.62, 2.3, 0.1)
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.04, 8, false), mat(TEAL, 0.5)));

    // needle
    var needle = new THREE.Group();
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 12), mat(0xdfe9ea, 0.2, 0.8));
    var tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.3, 12), mat(0xdfe9ea, 0.2, 0.8));
    tip.position.y = -1.7;
    var eye = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 20), mat(0xdfe9ea, 0.2, 0.8));
    eye.position.y = 1.35;
    needle.add(shaft, tip, eye);
    needle.position.set(1.25, 1.1, 0.1);
    needle.rotation.z = 0.5;
    g.add(needle);

    g.rotation.x = 0.35;
    g.scale.setScalar(0.95);
    return {
      update: function (t) {
        g.rotation.y = t * 0.5;
        g.position.y = Math.sin(t * 1.1) * 0.1 - 0.2;
        g.rotation.z = Math.sin(t * 0.6) * 0.08;
      }
    };
  }

  /* ---------- 3. SKILLS: hanger ---------- */
  function buildHanger(scene) {
    var g = new THREE.Group();
    scene.add(g);
    var M = mat(TEAL, 0.3, 0.45);

    // hook: an open arc
    var hook = [];
    for (var a = -0.4 * Math.PI; a <= 1.35 * Math.PI; a += 0.12) {
      hook.push(new THREE.Vector3(Math.sin(a) * 0.32, 1.35 + (1 - Math.cos(a)) * 0.32 * 0.9 - 0.0, 0));
    }
    var neck = new THREE.CatmullRomCurve3(hook);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(neck, 50, 0.055, 10, false), M));

    // body: triangle
    var path = new THREE.CurvePath();
    var A = new THREE.Vector3(0, 1.0, 0), B = new THREE.Vector3(-1.7, -0.35, 0), C = new THREE.Vector3(1.7, -0.35, 0);
    path.add(new THREE.LineCurve3(A, B));
    path.add(new THREE.LineCurve3(B, C));
    path.add(new THREE.LineCurve3(C, A));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 120, 0.055, 10, true), M));
    [A, B, C].forEach(function (p) {
      var s = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), M);
      s.position.copy(p);
      g.add(s);
    });
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.4, 10), M);
    stem.position.set(0, 1.18, 0);
    g.add(stem);

    // little cloth draped on the bar
    var cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3, 24, 12), new THREE.MeshStandardMaterial({ color: YELLOW, side: THREE.DoubleSide, roughness: 0.6 }));
    cloth.position.set(0, -0.95, 0.02);
    g.add(cloth);
    var cg = cloth.geometry, cp = cg.attributes.position, c0 = cp.array.slice();

    g.position.y = 0.1;
    return {
      update: function (t) {
        g.rotation.y = Math.sin(t * 0.7) * 0.7 + mouse.x * 0.3;
        g.rotation.z = Math.sin(t * 1.1) * 0.05;
        var p = cp.array;
        for (var i = 0; i < cp.count; i++) {
          var x = c0[i * 3], y = c0[i * 3 + 1];
          var k = (0.65 - y) / 1.3;
          p[i * 3 + 2] = Math.sin(x * 3 + t * 2) * 0.09 * k;
          p[i * 3] = x * (1 - 0.1 * (1 - k));
        }
        cp.needsUpdate = true;
        cg.computeVertexNormals();
      }
    };
  }

  /* ---------- 4. CONTACT: needle, looping thread, buttons ---------- */
  function buildNeedle(scene) {
    var g = new THREE.Group();
    scene.add(g);

    var needle = new THREE.Group();
    var steel = mat(0xe3eeee, 0.2, 0.8);
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 14), steel);
    var tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.45, 14), steel);
    tip.position.y = -2.4;
    var eye = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 24), steel);
    eye.position.y = 1.85;
    needle.add(shaft, tip, eye);
    needle.rotation.z = -0.65;
    needle.position.set(0.7, 0, 0);
    g.add(needle);

    // thread loops, starting exactly at the needle eye
    var eyeP = new THREE.Vector3(1.81, 1.47, 0), endP = new THREE.Vector3(-1.7, -1.7, 0.2), pts = [];
    for (var i = 0; i <= 90; i++) {
      var tt = i / 90, u = tt * Math.PI * 4, env = Math.sin(Math.PI * tt);
      var p = eyeP.clone().lerp(endP, tt);
      p.x += Math.sin(u) * 0.55 * env;
      p.y += Math.cos(u * 1.5) * 0.35 * env;
      p.z += Math.sin(u * 0.8) * 0.6 * env;
      pts.push(p);
    }
    var thread = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.045, 8, false), mat(TEAL, 0.5));
    g.add(thread);

    // floating buttons with four holes
    var buttons = [];
    function button(color, x, y, z, s) {
      var b = new THREE.Group();
      b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 40), mat(color, 0.35, 0.1)));
      var rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 40), mat(color, 0.3, 0.2));
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.05;
      b.add(rim);
      [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].forEach(function (h) {
        var hole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), mat(0x06201f, 0.8));
        hole.position.set(h[0], 0.01, h[1]);
        b.add(hole);
      });
      b.position.set(x, y, z);
      b.scale.setScalar(s);
      b.rotation.x = Math.PI / 2.6;
      g.add(b);
      buttons.push(b);
    }
    button(YELLOW, -1.5, 1.8, 0.4, 1);
    button(TEAL, -2.0, 0.2, 0.6, 0.85);
    button(YELLOW, 1.6, -1.8, 0.3, 0.7);

    g.scale.setScalar(0.95);
    return {
      update: function (t) {
        g.rotation.y = Math.sin(t * 0.5) * 0.6 + mouse.x * 0.3;
        g.rotation.x = Math.sin(t * 0.4) * 0.08 + mouse.y * 0.1;
        buttons.forEach(function (b, i) {
          b.rotation.z = t * (0.6 + i * 0.25);
          b.position.y += Math.sin(t * 1.3 + i) * 0.002;
        });
      }
    };
  }

  /* ---------- start everything ---------- */
  function boot(id, opts, fn) {
    var box = document.getElementById(id);
    if (box) makeScene(box, opts, fn);
  }
  boot("sceneHero",   { camZ: 7.4, fov: 40 }, buildHero);
  boot("sceneSpool",  { camZ: 7.4, fov: 40 }, buildSpool);
  boot("sceneHanger", { camZ: 6.2, fov: 40 }, buildHanger);
  boot("sceneNeedle", { camZ: 7.6, fov: 40 }, buildNeedle);
})();
