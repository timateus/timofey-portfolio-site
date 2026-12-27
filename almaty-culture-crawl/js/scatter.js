// Первый экран: дата, абзац и площадки встают в случайные точки без наложений.
(function () {
  var field = document.getElementById("festival");
  if (!field) return;
  var colors = ["#00c853", "#ff4fa3", "#9b5cff", "#00b3ff", "#6ed320", "#ff6f61", "#ffb000", "#00d1b2"];
  var date = field.querySelector(".date");
  var big = field.querySelector(".big");
  date.style.color = colors[Math.floor(Math.random() * colors.length)];

  var items = [date, big].concat(Array.prototype.slice.call(field.querySelectorAll(".lector")));
  var GAP = 24;

  function layout() {
    field.classList.add("field");
    var W = field.clientWidth;
    big.style.width = Math.min(760, W) + "px";
    date.style.whiteSpace = "";
    if (date.offsetWidth > W) date.style.whiteSpace = "normal";
    var boxes = items.map(function (el) { return { el: el, w: el.offsetWidth, h: el.offsetHeight }; });
    atoms.stop();
    if (W < 640) {
      // на телефоне: случайный порядок, каждый элемент в случайном месте по горизонтали
      var head = boxes.slice(0, 2).sort(function () { return Math.random() - 0.5; });
      var rest = boxes.slice(2).sort(function () { return Math.random() - 0.5; });
      boxes = head.concat(rest);
      var y = 0;
      boxes.forEach(function (b) {
        b.el.style.left = Math.random() * Math.max(0, W - b.w) + "px";
        b.el.style.top = y + "px";
        y += b.h + GAP + Math.random() * 40;
      });
      field.style.height = y + "px";
      return;
    }
    // сколько высоты блока видно без прокрутки
    var firstScreen = Math.max(200, window.innerHeight - (field.getBoundingClientRect().top + window.scrollY) - 24);
    var area = boxes.reduce(function (s, b) { return s + (b.w + GAP) * (b.h + GAP); }, 0);
    var H = Math.max(window.innerHeight * 1.2, area * 2.4 / W);

    for (var attempt = 0; attempt < 40; attempt++) {
      var placed = [], ok = true;
      for (var i = 0; i < boxes.length && ok; i++) {
        var b = boxes[i], spot = null;
        for (var k = 0; k < 400; k++) {
          var maxY = i < 2 ? Math.min(H, firstScreen) : H;
          var x = Math.random() * Math.max(0, W - b.w), y = Math.random() * Math.max(0, maxY - b.h);
          var hit = placed.some(function (p) {
            return x < p.x + p.w + GAP && x + b.w + GAP > p.x && y < p.y + p.h + GAP && y + b.h + GAP > p.y;
          });
          if (!hit) { spot = { x: x, y: y, w: b.w, h: b.h }; break; }
        }
        if (spot) placed.push(spot); else ok = false;
      }
      if (ok) {
        placed.forEach(function (p, i) { boxes[i].el.style.left = p.x + "px"; boxes[i].el.style.top = p.y + "px"; });
        field.style.height = H + "px";
        atoms.start(boxes, placed, W, H);
        return;
      }
      H *= 1.1;
    }
  }

  // Площадки плавают, как атомы; между соседними то появляются, то гаснут связи.
  var atoms = (function () {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "links");
    var bodies = [], walls = [], links = [], W = 0, H = 0, raf = 0, last = 0, nextLink = 0;
    var SPEED = 18, PAD = 16, R = 36; // px/с, зазор, центр картинки 72×72

    function stop() {
      cancelAnimationFrame(raf); raf = 0;
      links.forEach(function (l) { l.line.remove(); }); links = [];
      bodies.forEach(function (b) { b.el.style.transform = ""; });
      bodies = [];
      if (svg.parentNode) svg.remove();
    }

    function start(boxes, placed, w, h) {
      stop();
      if (reduce) return;
      W = w; H = h;
      field.insertBefore(svg, field.firstChild);
      svg.style.color = date.style.color;
      walls = placed.slice(0, 2).map(function (p) { return p; }); // дата и абзац стоят на месте
      bodies = boxes.slice(2).map(function (b, i) {
        var p = placed[i + 2], a = Math.random() * Math.PI * 2;
        b.el.style.left = "0px"; b.el.style.top = "0px";
        var body = { el: b.el, x: p.x, y: p.y, w: p.w, h: p.h, vx: Math.cos(a) * SPEED, vy: Math.sin(a) * SPEED, hold: false };
        b.el.onmouseenter = function () { body.hold = true; };
        b.el.onmouseleave = function () { body.hold = false; };
        return body;
      });
      last = performance.now(); nextLink = last + 300;
      raf = requestAnimationFrame(tick);
    }

    function push(a, b, gap, onlyA) {
      var ox = Math.min(a.x + a.w, b.x + b.w) + gap - Math.max(a.x, b.x);
      var oy = Math.min(a.y + a.h, b.y + b.h) + gap - Math.max(a.y, b.y);
      if (ox <= 0 || oy <= 0) return;
      var k = onlyA ? 1 : 0.5;
      if (ox < oy) {
        var sx = a.x + a.w / 2 < b.x + b.w / 2 ? -1 : 1;
        a.x += sx * ox * k; a.vx = Math.abs(a.vx) * sx;
        if (!onlyA) { b.x -= sx * ox * k; b.vx = -Math.abs(b.vx) * sx; }
      } else {
        var sy = a.y + a.h / 2 < b.y + b.h / 2 ? -1 : 1;
        a.y += sy * oy * k; a.vy = Math.abs(a.vy) * sy;
        if (!onlyA) { b.y -= sy * oy * k; b.vy = -Math.abs(b.vy) * sy; }
      }
    }

    function tick(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      bodies.forEach(function (b) {
        if (b.hold) return;
        // лёгкое броуновское дрожание, скорость держится около SPEED
        b.vx += (Math.random() - 0.5) * 40 * dt; b.vy += (Math.random() - 0.5) * 40 * dt;
        var v = Math.hypot(b.vx, b.vy) || 1, f = SPEED / v;
        b.vx += (b.vx * f - b.vx) * 0.05; b.vy += (b.vy * f - b.vy) * 0.05;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx); }
        if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy); }
        if (b.x > W - b.w) { b.x = W - b.w; b.vx = -Math.abs(b.vx); }
        if (b.y > H - b.h) { b.y = H - b.h; b.vy = -Math.abs(b.vy); }
      });
      for (var i = 0; i < bodies.length; i++) {
        for (var j = i + 1; j < bodies.length; j++) push(bodies[i], bodies[j], PAD, false);
      }
      bodies.forEach(function (b) { b.el.style.transform = "translate(" + b.x.toFixed(1) + "px," + b.y.toFixed(1) + "px)"; });

      // связи
      if (now > nextLink && links.length < 7) {
        var a = bodies[Math.floor(Math.random() * bodies.length)];
        var near = bodies.filter(function (b) {
          return b !== a && Math.hypot(b.x - a.x, b.y - a.y) < 520 &&
            !links.some(function (l) { return (l.a === a && l.b === b) || (l.a === b && l.b === a); });
        });
        if (near.length) {
          var line = document.createElementNS("http://www.w3.org/2000/svg", "line");
          svg.appendChild(line);
          links.push({ a: a, b: near[Math.floor(Math.random() * near.length)], line: line, born: now, life: 2500 + Math.random() * 3000 });
        }
        nextLink = now + 350 + Math.random() * 700;
      }
      links = links.filter(function (l) {
        var t = now - l.born;
        if (t > l.life) { l.line.remove(); return false; }
        var o = Math.min(1, t / 600, (l.life - t) / 900);
        l.line.setAttribute("x1", l.a.x + R); l.line.setAttribute("y1", l.a.y + R);
        l.line.setAttribute("x2", l.b.x + R); l.line.setAttribute("y2", l.b.y + R);
        l.line.style.opacity = (o * 0.8).toFixed(3);
        return true;
      });
      raf = requestAnimationFrame(tick);
    }

    return { start: start, stop: stop };
  })();

  layout();
  // после загрузки шрифта даты размеры меняются — раскладываем заново
  if (document.fonts) document.fonts.ready.then(layout);
  var t;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(layout, 200); });
})();
