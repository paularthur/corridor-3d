/*
 * Minimal GFM renderer - headings, pipe tables, lists, blockquotes, code,
 * bold/italic/inline-code/links. Vendored rather than pulled from a CDN so the
 * page works offline and on Pages with no third-party request.
 *
 *   renderMarkdown(text) -> HTML string
 */
(function (root) {
  "use strict";

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function inline(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/__([^_]+)__/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
    return s;
  }

  function cells(line) {
    var t = line.trim();
    if (t.charAt(0) === "|") t = t.slice(1);
    if (t.charAt(t.length - 1) === "|") t = t.slice(0, -1);
    return t.split("|").map(function (c) { return c.trim(); });
  }

  function isSep(line) {
    return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);
  }

  function table(rows) {
    var head = cells(rows[0]);
    var sep = cells(rows[1]);
    var align = sep.map(function (c) {
      var l = c.charAt(0) === ":", r = c.charAt(c.length - 1) === ":";
      return l && r ? "center" : r ? "right" : l ? "left" : "";
    });
    function row(r, tag) {
      var cs = cells(r);
      var out = "<tr>";
      for (var i = 0; i < head.length; i++) {
        var a = align[i] ? ' style="text-align:' + align[i] + '"' : "";
        out += "<" + tag + a + ">" + inline(cs[i] || "") + "</" + tag + ">";
      }
      return out + "</tr>";
    }
    var html = "<table><thead>" + row(rows[0], "th") + "</thead><tbody>";
    for (var i = 2; i < rows.length; i++) html += row(rows[i], "td");
    return html + "</tbody></table>";
  }

  function renderMarkdown(src) {
    var lines = src.replace(/\r\n?/g, "\n").split("\n");
    var out = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];

      if (/^\s*$/.test(line)) { i++; continue; }

      var fence = line.match(/^```/);
      if (fence) {
        var buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        out.push("<pre><code>" + esc(buf.join("\n")) + "</code></pre>");
        continue;
      }

      var h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        var lvl = h[1].length;
        out.push("<h" + lvl + ">" + inline(h[2].replace(/\s+#+\s*$/, "")) + "</h" + lvl + ">");
        i++;
        continue;
      }

      if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)) { out.push("<hr>"); i++; continue; }

      if (line.indexOf("|") === 0 && i + 1 < lines.length && isSep(lines[i + 1])) {
        var t = [line, lines[i + 1]];
        i += 2;
        while (i < lines.length && lines[i].indexOf("|") === 0) t.push(lines[i++]);
        out.push(table(t));
        continue;
      }

      if (/^>\s?/.test(line)) {
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
        out.push("<blockquote>" + renderMarkdown(q.join("\n")) + "</blockquote>");
        continue;
      }

      if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
        var items = [];
        while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
          var m = lines[i].match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
          items.push({ depth: Math.floor(m[1].length / 2), text: m[3] });
          i++;
        }
        var html = "", depth = 0;
        items.forEach(function (it) {
          while (depth < it.depth) { html += "<ul>"; depth++; }
          while (depth > it.depth) { html += "</ul>"; depth--; }
          html += "<li>" + inline(it.text) + "</li>";
        });
        while (depth-- > 0) html += "</ul>";
        out.push("<ul>" + html + "</ul>");
        continue;
      }

      var para = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) &&
             !/^(#{1,6})\s/.test(lines[i]) && !/^```/.test(lines[i]) &&
             !/^\s*([-*+]|\d+\.)\s+/.test(lines[i]) && !/^>\s?/.test(lines[i]) &&
             lines[i].indexOf("|") !== 0 &&
             !/^\s*(---+|\*\*\*+|___+)\s*$/.test(lines[i])) {
        para.push(lines[i++]);
      }
      if (para.length) out.push("<p>" + inline(para.join("\n")) + "</p>");
    }
    return out.join("\n");
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { renderMarkdown: renderMarkdown };
  root.renderMarkdown = renderMarkdown;
})(typeof window !== "undefined" ? window : globalThis);
