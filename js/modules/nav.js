import { PROFILE } from "../config.js?v=4";
import { iconSVG, isImageUrl } from "./icons.js?v=4";

const FALLBACK_NAV = [
  { id: "start", label: "start" },
  { id: "projects", label: "projects" },
  { id: "about", label: "about me" },
];

const ARROW =
  '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M9 7h8v8"/></svg>';

const CHEVRON =
  '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6"/></svg>';

const LANG_COLORS = {
  Assembly: "#6E4C13",
  C: "#555555",
  "C#": "#178600",
  "C++": "#f34b7d",
  CSS: "#563d7c",
  Dart: "#00B4AB",
  Dockerfile: "#384d54",
  Go: "#00ADD8",
  HTML: "#e34c26",
  Java: "#b07219",
  JavaScript: "#f1e05a",
  "Jupyter Notebook": "#DA5B0B",
  Kotlin: "#A97BFF",
  Lua: "#000080",
  Makefile: "#427819",
  PHP: "#4F5D95",
  Python: "#3572A5",
  Ruby: "#701516",
  Rust: "#dea584",
  Shell: "#89e051",
  Swift: "#F05138",
  TypeScript: "#3178c6",
  Vue: "#41b883",
  Zig: "#ec915c",
};

export function initNav() {
  const nav = document.getElementById("nav");
  const card = document.getElementById("card");
  if (!nav || !card) return;

  const panels = new Map();
  for (const panel of document.querySelectorAll("#card .panel")) {
    panels.set(panel.dataset.panel, panel);
  }
  if (!panels.size) return;

  buildPages(panels);

  const items = (PROFILE.nav || FALLBACK_NAV).filter((item) => panels.has(item.id));
  if (!items.length) items.push(...FALLBACK_NAV.filter((item) => panels.has(item.id)));

  const pill = document.createElement("span");
  pill.id = "nav-pill";
  pill.setAttribute("aria-hidden", "true");
  nav.appendChild(pill);

  const tabs = new Map();
  for (const item of items) {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "nav-tab";
    tab.dataset.panel = item.id;
    tab.textContent = item.label || item.id;
    tab.addEventListener("click", () => {
      if (tab.getAttribute("aria-current") === "page") return;
      activate(item.id, true);
      pushHash(item.id);
    });
    nav.appendChild(tab);
    tabs.set(item.id, tab);
  }

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let active = null;
  let timer = 0;

  function movePill() {
    const tab = tabs.get(active);
    if (!tab) return;
    const navRect = nav.getBoundingClientRect();
    const rect = tab.getBoundingClientRect();
    pill.style.width = rect.width + "px";
    pill.style.height = rect.height + "px";
    pill.style.transform = `translate(${rect.left - navRect.left - nav.clientLeft}px, ${
      rect.top - navRect.top - nav.clientTop
    }px)`;
    pill.style.opacity = "1";
  }

  function mark(id) {
    active = id;
    for (const [pid, panel] of panels) panel.classList.toggle("is-active", pid === id);
    for (const [tid, tab] of tabs) {
      if (tid === id) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    }
    panels.get(id)?._onShow?.();
    movePill();
  }

  function activate(id, animate = true) {
    if (!panels.has(id) || id === active) return;

    if (!animate || reduce.matches) {
      clearTimeout(timer);
      card.classList.remove("is-switching");
      card.style.height = "";
      mark(id);
      return;
    }

    clearTimeout(timer);
    const startH = card.offsetHeight;
    card.classList.add("is-switching");
    card.style.height = startH + "px";

    mark(id);
    card.style.height = "auto";
    const endH = card.offsetHeight;

    card.style.height = startH + "px";
    void card.offsetHeight;
    card.style.height = endH + "px";

    timer = setTimeout(() => {
      card.classList.remove("is-switching");
      card.style.height = "";
    }, 500);
  }

  function hashId() {
    return (location.hash || "").replace(/^#/, "");
  }

  function pushHash(id) {
    const hash = "#" + id;
    if (location.hash === hash) return;
    try {
      history.pushState(null, "", hash);
    } catch {
      location.hash = id;
    }
  }

  function syncFromHash() {
    const id = hashId();
    activate(panels.has(id) ? id : items[0].id, true);
  }

  mark(panels.has("start") ? "start" : items[0].id);
  if (hashId() && hashId() !== active && panels.has(hashId())) mark(hashId());

  addEventListener("hashchange", syncFromHash);
  addEventListener("popstate", syncFromHash);
  addEventListener("resize", movePill);
  if (document.fonts?.ready) document.fonts.ready.then(movePill).catch(() => {});
}

function buildPages(panels) {
  const pages = PROFILE.pages || {};
  buildProjects(panels.get("projects"), pages.projects);
  buildAbout(panels.get("about"), pages.about);
  buildLinks(panels.get("links"), pages.links);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function addHead(panel, cfg) {
  const head = el("div", "panel-head");
  if (cfg.kicker) head.appendChild(el("p", "panel-kicker", cfg.kicker));
  if (cfg.title) head.appendChild(el("h2", "panel-title", cfg.title));
  panel.appendChild(head);
  if (cfg.intro) panel.appendChild(el("p", "panel-intro", cfg.intro));
}

function arrow() {
  const span = el("span", "row-arrow");
  span.innerHTML = ARROW;
  return span;
}

/* ---------- fetch helpers ---------- */

const jobs = new Map();

function cachedJob(key, job) {
  if (jobs.has(key)) return jobs.get(key);
  const p = job();
  jobs.set(key, p);
  p.catch(() => jobs.delete(key));
  return p;
}

async function fetchJSON(url, headers) {
  const options = { headers: headers || {} };
  if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
    options.signal = AbortSignal.timeout(10000);
  }
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fetchText(url, headers) {
  const options = { headers: headers || {} };
  if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
    options.signal = AbortSignal.timeout(10000);
  }
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/* ---------- projects ---------- */

function parseRepo(url) {
  if (!url) return null;
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean).map((p) => decodeURIComponent(p));
  if (host === "github.com" && parts.length >= 2) {
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/, "");
    return { provider: "github", path: `${owner}/${repo}` };
  }
  if (host === "gitlab.com" && parts.length >= 2) {
    return { provider: "gitlab", path: parts.join("/").replace(/\.git$/, "") };
  }
  return null;
}

function previewUrl(project, repo) {
  if (project.image) return project.image;
  if (repo?.provider === "github") return `https://opengraph.githubassets.com/1/${repo.path}`;
  return "";
}

function repoInfo(repo) {
  return cachedJob(`info:${repo.provider}:${repo.path}`, async () => {
    if (repo.provider === "github") {
      const info = await fetchJSON(`https://api.github.com/repos/${repo.path}`, {
        Accept: "application/vnd.github+json",
      });
      return {
        ...repo,
        branch: info.default_branch,
        description: info.description,
        web: info.html_url,
      };
    }
    const info = await fetchJSON(
      `https://gitlab.com/api/v4/projects/${encodeURIComponent(repo.path)}`
    );
    return {
      ...repo,
      branch: info.default_branch,
      description: info.description,
      web: info.web_url,
      id: info.id,
    };
  });
}

function repoReadme(repo) {
  return cachedJob(`readme:${repo.provider}:${repo.path}`, async () => {
    const info = await repoInfo(repo);
    if (repo.provider === "github") {
      const markdown = await fetchText(`https://api.github.com/repos/${repo.path}/readme`, {
        Accept: "application/vnd.github.raw+json",
      });
      return {
        markdown,
        base: {
          raw: `https://raw.githubusercontent.com/${repo.path}/${info.branch}/`,
          web: `https://github.com/${repo.path}/blob/${info.branch}/`,
        },
      };
    }
    for (const name of ["README.md", "readme.md", "README"]) {
      try {
        const markdown = await fetchText(
          `https://gitlab.com/api/v4/projects/${info.id}/repository/files/${encodeURIComponent(
            name
          )}/raw?ref=${encodeURIComponent(info.branch)}`
        );
        return {
          markdown,
          base: {
            raw: `https://gitlab.com/${repo.path}/-/raw/${info.branch}/`,
            web: `https://gitlab.com/${repo.path}/-/blob/${info.branch}/`,
          },
        };
      } catch {
        /* try the next filename */
      }
    }
    throw new Error("no readme");
  });
}

function buildProjects(panel, cfg) {
  if (!panel || !cfg) return;
  addHead(panel, cfg);
  const list = el("div", "projects");
  const projects = cfg.projects || [];

  projects.forEach((project, i) => {
    const repo = parseRepo(project.url);
    const item = el("article", "project");
    if (repo) item.dataset.provider = repo.provider;

    const head = document.createElement(project.url ? "a" : "div");
    head.className = "project-head";
    if (project.url) {
      head.href = project.url;
      head.target = "_blank";
      head.rel = "noopener noreferrer nofollow";
    }
    head.appendChild(el("span", "project-idx", String(i + 1).padStart(2, "0")));

    const body = el("span", "project-body");
    body.appendChild(el("span", "project-title", project.title || repo?.path || "untitled"));
    if (project.desc) body.appendChild(el("span", "project-desc", project.desc));
    head.appendChild(body);

    const chevron = el("span", "project-chevron");
    chevron.innerHTML = CHEVRON;
    head.appendChild(chevron);
    item.appendChild(head);

    const details = el("div", "project-details");
    const inner = el("div", "project-details-inner");

    const src = previewUrl(project, repo);
    if (src) {
      const preview = el("div", "project-preview");
      const img = document.createElement("img");
      img.src = src;
      img.alt = `${project.title || "project"} preview`;
      img.loading = "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", () => preview.remove(), { once: true });
      preview.appendChild(img);
      inner.appendChild(preview);
    }

    const readme = el("div", "readme");
    readme.hidden = true;
    inner.appendChild(readme);

    if (project.url) {
      const foot = el("div", "project-foot");
      foot.appendChild(el("span", "project-link", repo ? `open on ${repo.provider}` : "open project"));
      foot.appendChild(arrow());
      inner.appendChild(foot);
    }

    details.appendChild(inner);
    item.appendChild(details);
    list.appendChild(item);

    if (repo) {
      let started = false;
      const start = () => {
        if (started) return;
        started = true;
        mountReadme(readme, repo);
      };
      item.addEventListener("mouseenter", start, { once: true });
      item.addEventListener("focusin", start, { once: true });
    }
  });

  if (!projects.length) list.appendChild(el("p", "panel-empty", "nothing here yet."));
  panel.appendChild(list);
}

function mountReadme(box, repo) {
  box.hidden = false;
  box.replaceChildren();

  const head = el("div", "readme-head");
  head.appendChild(el("span", "readme-label", "readme"));
  box.appendChild(head);

  const body = el("div", "readme-body");
  const content = el("div", "readme-content");
  const loading = el("div", "readme-loading");
  loading.append(el("span", "spinner"), el("span", null, "loading readme…"));
  content.appendChild(loading);
  body.appendChild(content);
  box.appendChild(body);

  repoReadme(repo)
    .then(({ markdown, base }) => {
      content.innerHTML = renderMarkdown(markdown, base);
    })
    .catch(() => {
      content.replaceChildren(el("p", "readme-error", "readme unavailable"));
    });
}

/* ---------- markdown ---------- */

const ALLOWED_TAGS = new Set([
  "a", "img", "p", "div", "span", "br", "hr",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "strong", "b", "em", "i", "del", "s", "code", "pre", "blockquote",
  "ul", "ol", "li", "table", "thead", "tbody", "tr", "th", "td",
  "details", "summary", "sub", "sup",
]);

const DROP_TAGS = new Set(["script", "style", "iframe", "object", "embed", "link", "meta", "form", "input", "button", "svg", "video", "audio", "canvas", "template"]);

function escapeHTML(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolveURL(value, base) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^(https?:|mailto:|#)/i.test(raw)) return raw;
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return "";
  try {
    return new URL(raw, base).href;
  } catch {
    return "";
  }
}

function inline(text, base) {
  const codes = [];
  let out = String(text).replace(/`([^`]+)`/g, (m, code) => {
    codes.push(escapeHTML(code));
    return `\u0000C${codes.length - 1}\u0000`;
  });

  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (m, alt, url) => {
    const src = resolveURL(url, base.raw);
    return src ? `<img src="${escapeHTML(src)}" alt="${escapeHTML(alt)}" loading="lazy">` : escapeHTML(alt);
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (m, label, url) => {
    const href = resolveURL(url, base.web);
    return href ? `<a href="${escapeHTML(href)}">${label}</a>` : label;
  });

  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  out = out.replace(/(^|[^_])_([^_\n]+)_/g, "$1<em>$2</em>");
  out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  out = out.replace(/&lt;(https?:\/\/[^&\s]+)&gt;/g, '<a href="$1">$1</a>');

  return out.replace(/\u0000C(\d+)\u0000/g, (m, n) => `<code>${codes[n]}</code>`);
}

function isBlockStart(line) {
  return /^\s*(#{1,6}\s|>|[-*+]\s|\d+\.\s|```|~~~|\||([-*_])(\s*\2){2,}\s*$)/.test(line) ||
    /^\s*<(address|article|aside|blockquote|details|dialog|div|dl|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|main|nav|ol|p|pre|section|table|ul|script|style)\b/i.test(line);
}

function splitRow(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

function renderMarkdown(md, base) {
  const lines = String(md || "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    const fence = line.match(/^\s*(```|~~~)\s*([\w+-]*)/);
    if (fence) {
      const code = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) {
        code.push(lines[i]);
        i++;
      }
      i++;
      out.push(`<pre><code>${escapeHTML(code.join("\n"))}</code></pre>`);
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    if (/^\s*<(address|article|aside|blockquote|details|dialog|div|dl|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|main|nav|ol|p|pre|section|table|ul|script|style)\b/i.test(line)) {
      const block = [];
      while (i < lines.length && lines[i].trim()) {
        block.push(lines[i]);
        i++;
      }
      out.push(block.join("\n"));
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2], base)}</h${level}>`);
      i++;
      continue;
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push("<hr>");
      i++;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${renderMarkdown(quote.join("\n"), base)}</blockquote>`);
      continue;
    }

    if (
      /^\s*\|/.test(line) &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(lines[i + 1])
    ) {
      const header = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map((c) => {
        const left = c.startsWith(":");
        const right = c.endsWith(":");
        return left && right ? "center" : right ? "right" : left ? "left" : "";
      });
      i += 2;
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      const th = header
        .map((c, n) => `<th${aligns[n] ? ` align="${aligns[n]}"` : ""}>${inline(c, base)}</th>`)
        .join("");
      const tb = rows
        .map(
          (row) =>
            `<tr>${row
              .map((c, n) => `<td${aligns[n] ? ` align="${aligns[n]}"` : ""}>${inline(c, base)}</td>`)
              .join("")}</tr>`
        )
        .join("");
      out.push(`<table><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table>`);
      continue;
    }

    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*+]|\d+\.)\s+/, ""));
        i++;
        while (
          i < lines.length &&
          /^\s{2,}\S/.test(lines[i]) &&
          !/^\s*([-*+]|\d+\.)\s+/.test(lines[i])
        ) {
          items[items.length - 1] += ` ${lines[i].trim()}`;
          i++;
        }
      }
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t, base)}</li>`).join("")}</${tag}>`);
      continue;
    }

    const para = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    if (para.length) out.push(`<p>${inline(para.join("\n"), base)}</p>`);
    else i++;
  }

  return sanitizeHTML(out.join("\n"), base);
}

function sanitizeHTML(html, base) {
  const doc = new DOMParser().parseFromString(`<div id="md-root">${html}</div>`, "text/html");
  const root = doc.getElementById("md-root");
  if (!root) return "";

  const walk = (node) => {
    for (const child of [...node.children]) {
      const tag = child.tagName.toLowerCase();

      if (DROP_TAGS.has(tag)) {
        child.remove();
        continue;
      }

      if (!ALLOWED_TAGS.has(tag)) {
        const kids = [...child.childNodes];
        child.replaceWith(...kids);
        for (const kid of kids) if (kid.nodeType === 1) walk(kid.parentNode || node);
        continue;
      }

      for (const attr of [...child.attributes]) {
        const name = attr.name.toLowerCase();
        const keep =
          (tag === "a" && (name === "href" || name === "title")) ||
          (tag === "img" && ["src", "alt", "title", "width", "height"].includes(name)) ||
          ["width", "height", "align", "colspan", "rowspan"].includes(name);
        if (!keep) child.removeAttribute(attr.name);
      }

      if (tag === "a") {
        const href = resolveURL(child.getAttribute("href"), base.web);
        if (!href) child.removeAttribute("href");
        else child.setAttribute("href", href);
        child.setAttribute("target", "_blank");
        child.setAttribute("rel", "noopener noreferrer nofollow");
      }

      if (tag === "img") {
        const src = resolveURL(child.getAttribute("src"), base.raw);
        if (!src) {
          child.remove();
          continue;
        }
        child.setAttribute("src", src);
        child.setAttribute("loading", "lazy");
        child.setAttribute("referrerpolicy", "no-referrer");
      }

      walk(child);
    }
  };

  walk(root);
  return root.innerHTML;
}

/* ---------- about ---------- */

const LANGS_CACHE = "bio:languages:v1";
const LANGS_TTL = 6 * 60 * 60 * 1000;

function buildAbout(panel, cfg) {
  if (!panel || !cfg) return;
  addHead(panel, cfg);
  const text = el("div", "about-text");
  for (const paragraph of cfg.text || []) text.appendChild(el("p", null, paragraph));
  if (text.children.length) panel.appendChild(text);

  if (cfg.languages) {
    const box = el("div", "about-langs");
    panel.appendChild(box);
    let started = false;
    panel._onShow = () => {
      if (started) return;
      started = true;
      loadLanguages(box, cfg.languages);
    };
    // already visible on first load (e.g. #about in the URL)
    if (panel.classList.contains("is-active")) panel._onShow();
  }

  if (cfg.facts?.length) {
    const facts = el("div", "facts");
    for (const fact of cfg.facts) {
      const box = el("div", "fact");
      box.appendChild(el("p", "fact-label", fact.label));
      box.appendChild(el("p", "fact-value", fact.value));
      facts.appendChild(box);
    }
    panel.appendChild(facts);
  }
}

async function loadLanguages(box, sources) {
  box.replaceChildren();
  const label = el("p", "langs-label", "languages");
  const loading = el("div", "langs-loading");
  loading.append(el("span", "spinner"), el("span", null, "collecting from github + gitlab…"));
  box.append(label, loading);

  try {
    const totals = await aggregateLanguages(sources);
    box.replaceChildren();
    box.appendChild(el("p", "langs-label", "languages"));
    renderLanguageBar(box, totals);
    box.appendChild(el("p", "langs-note", "combined from github + gitlab"));
  } catch {
    box.remove();
  }
}

async function aggregateLanguages(sources) {
  try {
    const cached = JSON.parse(localStorage.getItem(LANGS_CACHE) || "null");
    if (cached && Date.now() - cached.time < LANGS_TTL && cached.totals) return cached.totals;
  } catch {
    /* ignore a broken cache */
  }

  const totals = {};
  const add = (langs) => {
    for (const [name, bytes] of Object.entries(langs || {})) {
      if (bytes > 0) totals[name] = (totals[name] || 0) + bytes;
    }
  };

  const jobs = [];
  if (sources.github) {
    jobs.push(
      githubLanguages(sources.github).then((list) => list.forEach(add))
    );
  }
  if (sources.gitlab) {
    jobs.push(
      gitlabLanguages(sources.gitlab).then((list) => list.forEach(add))
    );
  }
  await Promise.allSettled(jobs);

  if (!Object.keys(totals).length) throw new Error("no languages");
  try {
    localStorage.setItem(LANGS_CACHE, JSON.stringify({ time: Date.now(), totals }));
  } catch {
    /* storage may be full or blocked */
  }
  return totals;
}

async function githubLanguages(user) {
  const repos = await fetchJSON(
    `https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=100&sort=pushed`,
    { Accept: "application/vnd.github+json" }
  );
  const own = repos.filter((r) => !r.fork && !r.archived).slice(0, 15);
  const results = await Promise.allSettled(own.map((r) => fetchJSON(r.languages_url)));
  return results.filter((r) => r.status === "fulfilled").map((r) => r.value);
}

async function gitlabLanguages(user) {
  const projects = await fetchJSON(
    `https://gitlab.com/api/v4/users/${encodeURIComponent(user)}/projects?per_page=100`
  );
  const own = projects.slice(0, 10);
  const results = await Promise.allSettled(
    own.map((p) => fetchJSON(`https://gitlab.com/api/v4/projects/${p.id}/languages`))
  );
  return results.filter((r) => r.status === "fulfilled").map((r) => r.value);
}

function renderLanguageBar(box, totals) {
  const entries = Object.entries(totals)
    .filter(([, bytes]) => bytes > 0)
    .sort((a, b) => b[1] - a[1]);
  const sum = entries.reduce((s, [, bytes]) => s + bytes, 0);
  if (!sum) return;

  const top = entries.slice(0, 7);
  const rest = entries.slice(7).reduce((s, [, bytes]) => s + bytes, 0);
  const shown = rest > 0 ? [...top, ["other", rest]] : top;

  const bar = el("div", "lang-bar");
  const legend = el("div", "lang-legend");
  for (const [name, bytes] of shown) {
    const pct = (bytes / sum) * 100;
    const pctText = pct >= 10 ? Math.round(pct) : pct.toFixed(1).replace(/\.0$/, "");
    const color = LANG_COLORS[name] || "#8b949e";

    const seg = el("span", "lang-seg");
    seg.style.width = `${pct}%`;
    seg.style.background = color;
    seg.title = `${name} ${pctText}%`;
    bar.appendChild(seg);

    const row = el("span", "lang-item");
    const dot = el("span", "lang-dot");
    dot.style.background = color;
    row.append(dot, el("span", "lang-name", name), el("span", "lang-pct", `${pctText}%`));
    legend.appendChild(row);
  }
  box.append(bar, legend);
}

/* ---------- links ---------- */

function buildLinks(panel, cfg) {
  if (!panel) return;
  addHead(panel, cfg || { title: "links" });
  const list = el("div", "link-list");
  for (const social of PROFILE.socials || []) {
    const row = document.createElement("a");
    row.className = "link-row";
    row.href = social.url;
    row.target = "_blank";
    row.rel = "noopener noreferrer nofollow";

    const icon = el("span", "link-icon");
    if (isImageUrl(social.icon)) {
      const img = document.createElement("img");
      img.src = social.icon;
      img.alt = "";
      img.loading = "lazy";
      icon.appendChild(img);
    } else {
      icon.innerHTML = iconSVG(social.icon);
    }

    const meta = el("span", "link-meta");
    meta.appendChild(el("span", "link-name", social.label || social.icon || "link"));
    meta.appendChild(el("span", "link-host", prettyUrl(social.url)));

    row.append(icon, meta, arrow());
    list.appendChild(row);
  }
  if (!list.children.length) list.appendChild(el("p", "panel-empty", "no links yet."));
  panel.appendChild(list);
  if (cfg?.note) panel.appendChild(el("p", "panel-note", cfg.note));
}

function prettyUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url || "";
  }
}
