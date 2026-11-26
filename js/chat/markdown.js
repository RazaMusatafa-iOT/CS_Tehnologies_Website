/* ==========================================================================
   Safe markdown for chat answers.
   Uses marked + DOMPurify (pinned, from jsDelivr) when they load; otherwise
   a small built-in renderer that escapes everything first, so model output
   can never inject HTML or scripts either way.
   Exposes window.csMarkdown.render(text) -> safe HTML string.
   ========================================================================== */
(function () {
  "use strict";

  var CDN = [
    "https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js",
    "https://cdn.jsdelivr.net/npm/dompurify@3.1.6/dist/purify.min.js"
  ];

  function load(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.crossOrigin = "anonymous";
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  var libsReady = false;
  if (location.protocol !== "file:") {
    Promise.all(CDN.map(load)).then(function () {
      if (window.marked && window.DOMPurify) {
        window.marked.setOptions({ gfm: true, breaks: true });
        libsReady = true;
      }
    }).catch(function () { /* offline or blocked: fallback renderer is used */ });
  }

  /* ---------- Fallback renderer ---------- */
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function safeUrl(url) {
    var u = url.trim();
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    if (/^[a-z0-9._\-\/?=&#%]+$/i.test(u) && !/^javascript/i.test(u)) return u; // relative site link
    return "#";
  }

  function inline(s) {
    // s is already escaped
    var codes = [];
    s = s.replace(/`([^`]+)`/g, function (_, c) { codes.push(c); return "\u0000" + (codes.length - 1) + "\u0000"; });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, t, u) { return '<a href="' + safeUrl(u.replace(/&amp;/g, "&")) + '">' + t + "</a>"; });
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    s = s.replace(/(^|\s)_([^_\n]+)_(?=\s|$|[.,!?])/g, "$1<em>$2</em>");
    s = s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return "<code>" + codes[+i] + "</code>"; });
    return s;
  }

  function fallback(md) {
    var lines = esc(String(md || "")).replace(/\r/g, "").split("\n");
    var html = "";
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];

      // fenced code block
      if (/^```/.test(line)) {
        var code = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
        i++;
        html += "<pre><code>" + code.join("\n") + "</code></pre>";
        continue;
      }

      // table: header row followed by |---|---|
      if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
        var cells = function (l) { return l.trim().replace(/^\||\|$/g, "").split("|").map(function (c) { return inline(c.trim()); }); };
        var head = cells(line);
        i += 2;
        var rows = [];
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
        html += '<div class="md-table"><table><thead><tr>' + head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" +
          rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
        continue;
      }

      // headings
      var h = line.match(/^(#{1,4})\s+(.*)$/);
      if (h) { html += "<h4>" + inline(h[2]) + "</h4>"; i++; continue; }

      // lists
      if (/^\s*([-*•]|\d+[.)])\s+/.test(line)) {
        var ordered = /^\s*\d+[.)]\s+/.test(line);
        var items = [];
        while (i < lines.length && /^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) {
          items.push(inline(lines[i].replace(/^\s*([-*•]|\d+[.)])\s+/, "")));
          i++;
        }
        html += (ordered ? "<ol>" : "<ul>") + items.map(function (it) { return "<li>" + it + "</li>"; }).join("") + (ordered ? "</ol>" : "</ul>");
        continue;
      }

      // blank line
      if (!line.trim()) { i++; continue; }

      // paragraph: gather consecutive text lines
      var para = [];
      while (i < lines.length && lines[i].trim() && !/^(```|#{1,4}\s|\s*([-*•]|\d+[.)])\s+|\s*\|)/.test(lines[i])) para.push(inline(lines[i++]));
      if (para.length) html += "<p>" + para.join("<br>") + "</p>";
      else i++;
    }
    return html;
  }

  /* External links open in a new tab; site links stay in the same tab */
  function fixLinks(html) {
    var box = document.createElement("div");
    box.innerHTML = html;
    Array.prototype.forEach.call(box.querySelectorAll("a[href]"), function (a) {
      var href = a.getAttribute("href");
      if (/^https?:/i.test(href) && href.indexOf(location.host) === -1) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
    });
    return box.innerHTML;
  }

  window.csMarkdown = {
    render: function (md) {
      var html;
      if (libsReady) {
        html = window.DOMPurify.sanitize(window.marked.parse(String(md || "")), { USE_PROFILES: { html: true } });
        html = html.replace(/<table>/g, '<div class="md-table"><table>').replace(/<\/table>/g, "</table></div>");
      } else {
        html = fallback(md);
      }
      return fixLinks(html);
    }
  };
})();
