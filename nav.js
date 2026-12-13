/*
 * Corridor view navigation - injected into each qgis2threejs scene page.
 * Walks Scene 1 -> Scene N without returning to the hub.
 *
 * Reads ../views.json (written by scripts/build_views.py). Scene pages carry
 * <base target="_blank">, so every link here sets target="_self" explicitly.
 */
(function () {
  "use strict";
  if (window.__corridorNavLoaded) return;
  window.__corridorNavLoaded = true;

  function currentDir() {
    var p = location.pathname.replace(/\/index\.html?$/i, "").replace(/\/+$/, "");
    var seg = p.split("/").pop() || "";
    try { return decodeURIComponent(seg); } catch (e) { return seg; }
  }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  function render(views) {
    var me = currentDir(), i = -1;
    for (var k = 0; k < views.length; k++) if (views[k].dir === me) i = k;
    if (i < 0) return;

    var prev = views[i - 1], next = views[i + 1], cur = views[i];

    var bar = el("div", { id: "corridor-nav", role: "navigation", "aria-label": "Corridor views" });

    bar.appendChild(el("a", {
      href: "../index.html", title: "All views (Esc)", "class": "home", target: "_self"
    }, "\u2302"));

    function step(v, glyph, label) {
      if (!v) {
        var d = el("span", { "aria-disabled": "true", title: "No view that way" });
        d.style.cssText = "display:flex;align-items:center;padding:9px 13px;border-right:1px solid rgba(255,255,255,.10);opacity:.3";
        d.textContent = glyph;
        return d;
      }
      var a = el("a", {
        href: "../" + v.href, title: v.title, target: "_self",
        "aria-label": label + ": " + v.title
      }, glyph);
      return a;
    }

    bar.appendChild(step(prev, "\u2039", "Previous view"));

    var label = el("div", { "class": "label" });
    label.appendChild(el("b", null, cur.title));
    label.appendChild(el("span", null, "Scene " + cur.num + " of " + views.length));
    bar.appendChild(label);

    bar.appendChild(step(next, "\u203a", "Next view"));

    var hide = el("button", { type: "button", "class": "hide", title: "Hide (Esc)" }, "\u00d7");
    bar.appendChild(hide);

    var toggle = el("button", { type: "button", id: "corridor-nav-toggle", title: "Show navigation" }, "\u2630 views");

    document.body.appendChild(bar);
    document.body.appendChild(toggle);

    function setHidden(h) {
      bar.style.display = h ? "none" : "";
      toggle.className = h ? "show" : "";
    }
    hide.addEventListener("click", function () { setHidden(true); });
    toggle.addEventListener("click", function () { setHidden(false); });

    document.addEventListener("keydown", function (e) {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      if (e.key === "Escape") { setHidden(true); return; }
      if (e.key === "ArrowLeft" && prev) location.href = "../" + prev.href;
      if (e.key === "ArrowRight" && next) location.href = "../" + next.href;
    });
  }

  fetch("../views.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { if (d.views && d.views.length) render(d.views); })
    .catch(function () { /* no manifest: page still works, just no bar */ });
})();
