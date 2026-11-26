/* Portfolio interactions — GSAP + ScrollTrigger + Lenis.
   Everything is progressive: if a CDN script fails, the page still reads fine. */
(() => {
  const GH_USER = "satyajeetrai007";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  $("#year").textContent = new Date().getFullYear();

  /* ---------------- Terminal typing ---------------- */
  const termLines = [
    ["p", "$ "], ["", "whoami\n"],
    ["k", "satyajeet"], ["", " — software & ML engineer\n"],
    ["p", "$ "], ["", "cat focus.txt\n"],
    ["", "mlops · llm-agents · backend apis\n"],
    ["p", "$ "], ["", "ls ./shipped\n"],
    ["", "podcast-predictor  yt-sentiment\nhybrid-recsys  langgraph-agent\n"],
    ["p", "$ "],
  ];
  const term = $("#term");
  function renderTerm(upto) {
    let left = upto, html = "";
    for (const [cls, txt] of termLines) {
      if (left <= 0) break;
      const t = txt.slice(0, left);
      left -= txt.length;
      const esc = t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      html += cls ? `<span class="${cls}">${esc}</span>` : esc;
    }
    term.innerHTML = html + '<span class="cursor">&nbsp;</span>';
  }
  const fullText = termLines.map(([, t]) => t).join("");
  const total = fullText.length;
  if (reduced) renderTerm(total);
  else {
    let i = 0;
    renderTerm(0);
    setTimeout(function tick() {
      i++;
      renderTerm(i);
      if (i < total) setTimeout(tick, fullText[i - 1] === "\n" ? 220 : 26 + Math.random() * 40);
    }, 1100);
  }

  /* ---------------- Live GitHub repos ---------------- */
  const FEATURED = new Set([
    "podcast-listening-time", "youtube-comment-sentiment-analysis", "chrome-plugin-frontend",
    "hybrid-recommender-system", "chatbot-using-langchain-and-langgraph",
    "whatsapp-chat-analyzer-multiformat", GH_USER.toLowerCase(), "ci-mlops",
  ]);
  const grid = $("#repo-grid");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ago = (d) => {
    const days = Math.floor((Date.now() - new Date(d)) / 864e5);
    if (days < 1) return "today";
    if (days < 30) return `${days}d ago`;
    if (days < 365) return `${Math.floor(days / 30)}mo ago`;
    return `${Math.floor(days / 365)}y ago`;
  };
  fetch(`https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=pushed`)
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((repos) => {
      const list = repos
        .filter((r) => !r.fork && !r.archived && !FEATURED.has(r.name.toLowerCase()))
        .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
        .slice(0, 6);
      if (!list.length) throw new Error("empty");
      grid.innerHTML = list.map((r) => `
        <a class="repo" href="${esc(r.html_url)}" target="_blank" rel="noopener">
          <h4>${esc(r.name)}</h4>
          <p>${r.description ? esc(r.description) : ""}</p>
          <div class="meta"><span>${esc(r.language || "—")}</span><span>★ ${r.stargazers_count}</span><span>${ago(r.pushed_at)}</span></div>
        </a>`).join("");
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    })
    .catch(() => {
      grid.innerHTML = `<a class="repo" href="https://github.com/${GH_USER}?tab=repositories" target="_blank" rel="noopener">
        <h4>github.com/${GH_USER}</h4><p>Browse all repositories on GitHub.</p><div class="meta"><span>Open ↗</span></div></a>`;
    });

  fetch(`https://api.github.com/users/${GH_USER}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((u) => {
      if (!u || !u.public_repos) return;
      const el = $("#repo-count");
      el.dataset.count = u.public_repos;
      if (el.dataset.done) el.textContent = u.public_repos;
    })
    .catch(() => {});

  /* ---------------- Motion ---------------- */
  if (!window.gsap || !window.ScrollTrigger) {
    $$("[data-count]").forEach((el) => (el.textContent = el.dataset.count));
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  const setCounts = () => $$("[data-count]").forEach((el) => {
    el.textContent = Number(el.dataset.count).toFixed(+el.dataset.decimals || 0);
    el.dataset.done = 1;
  });

  if (reduced) { setCounts(); return; }

  // Smooth scrolling
  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id === "#top" ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -90, duration: 1.4 });
    }));
  }

  // Scroll progress bar
  gsap.to(".progress span", {
    scaleX: 1, ease: "none",
    scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
  });

  // Hero: split name into characters
  $$(".hero-name .split").forEach((el) => {
    el.innerHTML = [...el.textContent].map((c) => `<span class="char">${c}</span>`).join("");
  });

  const intro = gsap.timeline({ defaults: { ease: "expo.out" } });
  intro
    .from(".nav", { yPercent: -160, duration: 1 })
    .from(".hero-name .char", { yPercent: 115, rotate: 8, duration: 1.1, stagger: 0.045 }, 0.1)
    .from(".hero-tag", { y: 30, opacity: 0, duration: 0.8 }, 0.5)
    .from(".hero-sticker", { scale: 0, rotate: -40, duration: 0.9, ease: "back.out(2.5)" }, 0.9)
    .from(".hero-lede, .terminal", { y: 50, opacity: 0, duration: 0.9, stagger: 0.12 }, 0.75)
    .from(".hero-actions .btn", { y: 30, opacity: 0, duration: 0.7, stagger: 0.08 }, 1)
    .from(".scroll-hint", { opacity: 0, duration: 0.6 }, 1.4);

  // Hero parallax on scroll — the two name lines slide apart
  const heroST = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
  gsap.to(".hero-name .line:nth-child(1)", { xPercent: -14, ease: "none", scrollTrigger: heroST });
  gsap.to(".hero-name .line:nth-child(2)", { xPercent: 12, ease: "none", scrollTrigger: heroST });
  gsap.to(".hero-grid, .hero-actions", { y: -60, ease: "none", scrollTrigger: heroST });

  // Marquees — infinite loop that flips direction with scroll direction
  const loops = $$(".marquee-inner").map((inner, i) => {
    inner.innerHTML += inner.innerHTML; // duplicate for seamless loop
    const dir = i % 2 ? 1 : -1;
    gsap.set(inner, { xPercent: dir === 1 ? -50 : 0 });
    return gsap.to(inner, { xPercent: dir === 1 ? 0 : -50, duration: 28, ease: "none", repeat: -1 });
  });
  ScrollTrigger.create({
    trigger: ".marquees", start: "top bottom", end: "bottom top",
    onUpdate(self) {
      const v = Math.min(Math.abs(self.getVelocity()) / 400, 5);
      loops.forEach((tl) => gsap.to(tl, { timeScale: self.direction * (1 + v), duration: 0.4, overwrite: true }));
    },
  });

  // Counters
  $$("[data-count]").forEach((el) => {
    ScrollTrigger.create({
      trigger: el, start: "top 88%", once: true,
      onEnter() {
        const dec = +el.dataset.decimals || 0;
        const obj = { v: 0 };
        gsap.to(obj, {
          v: +el.dataset.count, duration: 1.6, ease: "power3.out",
          onUpdate: () => (el.textContent = obj.v.toFixed(dec)),
          onComplete: () => { el.dataset.done = 1; el.textContent = Number(el.dataset.count).toFixed(dec); },
        });
      },
    });
  });
  gsap.from(".stat", {
    y: 80, rotate: (i) => (i % 2 ? 4 : -4), opacity: 0, duration: 0.9, stagger: 0.1, ease: "back.out(1.6)",
    scrollTrigger: { trigger: ".stats", start: "top 85%" },
  });

  // Section titles slam in
  $$(".sec-title").forEach((t) => {
    gsap.from(t, {
      xPercent: -12, opacity: 0, duration: 0.9, ease: "expo.out",
      scrollTrigger: { trigger: t, start: "top 88%" },
    });
  });

  // About — words light up as you scroll
  const bt = $(".reveal-words");
  bt.innerHTML = bt.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
  gsap.fromTo(".reveal-words .w", { opacity: 0.12 }, {
    opacity: 1, stagger: 0.05, ease: "none",
    scrollTrigger: { trigger: ".reveal-words", start: "top 80%", end: "bottom 45%", scrub: true },
  });
  gsap.from(".facts li", {
    x: 60, opacity: 0, stagger: 0.08, duration: 0.6, ease: "power3.out",
    scrollTrigger: { trigger: ".facts", start: "top 85%" },
  });

  // Work — pinned horizontal scroll on desktop, stacked reveal on mobile
  const mm = gsap.matchMedia();
  mm.add("(min-width: 900px)", () => {
    const track = $(".work-track");
    const dist = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(), ease: "none",
      scrollTrigger: {
        trigger: ".work-pin", start: "center center", end: () => "+=" + dist(),
        pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
      },
    });
    $$(".work-track .card").forEach((card) => {
      gsap.from(card, {
        rotate: 6, y: 80, ease: "none",
        scrollTrigger: { trigger: card, containerAnimation: tween, start: "left right", end: "left 80%", scrub: true },
      });
    });
  });
  mm.add("(max-width: 899px)", () => {
    $$(".work-track .card").forEach((card) => {
      gsap.from(card, { y: 70, rotate: -3, opacity: 0, duration: 0.8, ease: "back.out(1.4)", scrollTrigger: { trigger: card, start: "top 88%" } });
    });
  });

  // Experience — timeline line draws itself
  gsap.to(".timeline-line span", {
    scaleY: 1, ease: "none",
    scrollTrigger: { trigger: ".timeline", start: "top 70%", end: "bottom 70%", scrub: true },
  });
  $$(".job").forEach((job) => {
    gsap.from(job.querySelector(".job-box"), {
      x: 120, opacity: 0, duration: 0.8, ease: "expo.out",
      scrollTrigger: { trigger: job, start: "top 82%" },
    });
  });

  // Generic pop-in for grids
  const pop = (sel, trigger) => gsap.from(sel, {
    y: 60, rotate: () => gsap.utils.random(-5, 5), opacity: 0, duration: 0.75, ease: "back.out(1.5)",
    stagger: 0.07, scrollTrigger: { trigger, start: "top 82%" },
  });
  pop(".skill-box", ".skill-grid");
  pop(".win", ".win-list");

  // Contact — giant words rise with scroll
  gsap.from(".contact-big span", {
    yPercent: 60, opacity: 0, rotate: 4, stagger: 0.15, ease: "none",
    scrollTrigger: { trigger: ".contact", start: "top 85%", end: "top 25%", scrub: true },
  });
  gsap.from(".contact-links .btn", {
    y: 40, opacity: 0, stagger: 0.08, duration: 0.6, ease: "power3.out",
    scrollTrigger: { trigger: ".contact-links", start: "top 92%" },
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
