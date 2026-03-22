(() => {
  // Fallback HTML (so header/footer still render even if fetch is blocked
  // when opening pages via file:// or restricted previews).
  const embeddedHeader = `
<header
  class="site-header"
  style="background: linear-gradient(90deg, #0b4aa2 0%, #1f6fe0 70%, #29b0e8 82%, #37c77a 92%, #ff9a2f 100%); color: #ffffff;"
>
  <div class="container header-inner">
    <a class="brand" href="index.html" style="color: inherit;">
      <div class="brand-text">
        <div class="brand-title">Multimodal AI Research Group</div>
        <div class="brand-subtitle">Gachon University</div>
      </div>
    </a>
    <nav class="nav" aria-label="Primary">
      <a class="nav-link" href="index.html" style="color: inherit;">Home</a>
      <a class="nav-link" href="members.html" style="color: inherit;">Members</a>
      <a class="nav-link" href="publications.html" style="color: inherit;">Publications</a>
      <a class="nav-link" href="joining-us.html" style="color: inherit;">Joining Us</a>
    </nav>
  </div>
</header>
`;

  const embeddedFooter = `
<footer
  class="site-footer"
  style="background: linear-gradient(90deg, #0b4aa2 0%, #1f6fe0 70%, #29b0e8 82%, #37c77a 92%, #ff9a2f 100%); color: #ffffff;"
>
  <div class="container footer-inner">
    <div class="footer-brand">
      <img class="footer-logo" src="assets/img/gachon-emblem.jpg" alt="Gachon University" />
      <div class="footer-brand-text">
        <div class="footer-title">Multimodal AI Research Group</div>
        <div class="footer-subtitle">College of Computing, Gachon University</div>
      </div>
    </div>
    <div class="footer-meta">
      <div class="footer-line">Global Campus: (13120) 1342 Seongnam-daero, Sujeong-gu, Seongnam-si, Gyeonggi-do, Korea</div>
      <div class="footer-line">TEL. +82-31-750-4754</div>
      <div class="footer-line">
        Contact: <a href="mailto:ilchaejung@gachon.ac.kr" style="color: inherit;">ilchaejung@gachon.ac.kr</a>
      </div>
    </div>
  </div>
</footer>
`;

  function getPath() {
    return (location.pathname.split("/").pop() || "index.html").toLowerCase();
  }

  function highlightActiveNav() {
    const path = getPath();
    const links = document.querySelectorAll(".nav-link");
    for (const a of links) {
      const href = (a.getAttribute("href") || "").toLowerCase();
      if (href && href === path) a.classList.add("active");
      else a.classList.remove("active");
    }
  }

  async function loadPartial(intoId, partialName) {
    const el = document.getElementById(intoId);
    if (!el) return;

    try {
      el.innerHTML = `<!-- loading ${partialName} -->`;
      const candidates = [
        `./partials/${partialName}`,
        `partials/${partialName}`,
        `/partials/${partialName}`,
      ];

      let last = null;
      for (const url of candidates) {
        try {
          const res = await fetch(url, { cache: "no-store" });
          if (res.ok) {
            el.innerHTML = await res.text();
            return;
          }
          last = { url, status: res.status };
        } catch (e) {
          last = { url, status: "fetch-failed" };
        }
      }

      // Fallback: embed header/footer so the site still works without fetch.
      if (partialName === "header.html") {
        el.innerHTML = embeddedHeader;
        return;
      }
      if (partialName === "footer.html") {
        el.innerHTML = embeddedFooter;
        return;
      }

      el.innerHTML = `<div style="padding:16px;color:#fff;background:#111;border-radius:12px;line-height:1.4">
        Failed to load ${partialName}. Last tried: <code style="color:#ffd"> ${last ? last.url : "unknown"}</code> (${last ? last.status : "unknown"})
      </div>`;
    } catch (e) {
      // Keep page usable even if partial load fails.
      if (partialName === "header.html") {
        el.innerHTML = embeddedHeader;
        return;
      }
      if (partialName === "footer.html") {
        el.innerHTML = embeddedFooter;
        return;
      }
      el.innerHTML = `<div style="padding:16px;color:#fff;background:#111;border-radius:12px;">Failed to load ${partialName}</div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    // Inject shared header/footer to avoid duplication.
    await Promise.all([
      loadPartial("site-header", "header.html"),
      loadPartial("site-footer", "footer.html"),
    ]);
    highlightActiveNav();

    // Render Latest News.
    renderNewsFromData();
  });
})();

function renderNewsFromData() {
  const containers = document.querySelectorAll("#news-list");
  if (!containers || containers.length === 0) return;

  const data = window.NEWS_DATA;
  if (!Array.isArray(data) || data.length === 0) {
    for (const c of containers) {
      c.innerHTML =
        '<div style="padding:14px;color:#0b1020;">No news data.</div>';
    }
    return;
  }

  const sorted = [...data].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  for (const c of containers) {
    const mode = c.getAttribute("data-mode") || "index";
    const limitAttr = c.getAttribute("data-limit");
    const limit = limitAttr ? parseInt(limitAttr, 10) : null;
    const items = typeof limit === "number" && !Number.isNaN(limit) ? sorted.slice(0, limit) : sorted;

    c.innerHTML = items
      .map((item) => {
        const type = item.type || "News";
        const date = item.date || "";
        const title = item.title || "";
        const excerpt = item.excerpt || "";
        const body = item.body || "";

        const meta = `
          <div class="news-meta">
            <span class="pill">${escapeHtml(type)}</span>
            <time datetime="${escapeHtml(date)}">${escapeHtml(date)}</time>
          </div>
        `;
        const titleHtml = `<div class="news-title">${escapeHtml(title)}</div>`;

        let extra = "";
        if (mode === "index") {
          extra = excerpt ? `<div class="news-excerpt">${escapeHtml(excerpt)}</div>` : "";
        } else {
          if (body) extra = `<div class="news-body">${escapeHtml(body)}</div>`;
          else if (excerpt) extra = `<div class="news-body">${escapeHtml(excerpt)}</div>`;
        }

        return `<article class="news-item">${meta}${titleHtml}${extra}</article>`;
      })
      .join("");
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

