/* GLH editorial motion: never intercept forms or application API calls. */
(() => {
  const root = document.documentElement;
  const veil = document.querySelector(".glh-page-transition");
  const caption = veil?.querySelector(".glh-transition-label");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const key = "glh_editorial_transition";
  const routes = {
  "index.html": "Collective Sourcing",
  "products.html": "Shop Produce",
  "farmers.html": "Our Farmers",
  "batch-trace.html": "Batch Trace",
  "plant-knowledge.html": "Plant Knowledge",
  "kitchen-hub.html": "Kitchen Hub",
  "drop-nodes.html": "Delivery / Collection",
  "cart.html": "Active Cart",
  "customer-login.html": "Customer Login",
  "customer-registration.html": "Member Registration",
  "producer-login.html": "Producer Login",
  "producer-registration.html": "Producer Access",
  "customer-portal.html": "Customer Portal",
  "producer-portal.html": "Producer Portal",
  "order-confirmation.html": "Order Confirmation"
};
  const publicPages = new Set(["index.html","products.html","farmers.html","batch-trace.html","plant-knowledge.html","kitchen-hub.html","drop-nodes.html"]);
  const pageName = url => url.pathname.split("/").pop() || "index.html";
  let busy = false, navigationTimer, recoveryTimer;
  const reset = () => {
    clearTimeout(navigationTimer);
    clearTimeout(recoveryTimer);
    busy = false;
    root.classList.remove("glh-arriving", "glh-leaving");
    try { sessionStorage.removeItem(key); } catch {}
  };
  const arriving = root.classList.contains("glh-arriving");
  if (arriving) setTimeout(() => root.classList.remove("glh-arriving"), 1250);
  addEventListener("pageshow", event => { if (event.persisted) reset(); });
  addEventListener("pagehide", () => {
    clearTimeout(navigationTimer);
    clearTimeout(recoveryTimer);
  });
  const prefetch = (url, name) => {
    if (!publicPages.has(name) || url.search || navigator.connection?.saveData ||
        /^(slow-2g|2g)$/.test(navigator.connection?.effectiveType || "")) return;
    const clean = new URL(url.href);
    clean.hash = "";
    try {
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.href = clean.href;
      if (link.relList?.supports("prefetch")) document.head.append(link);
      else fetch(clean.href, {credentials:"same-origin",cache:"default"}).then(r => r.text()).catch(() => {});
      if (name === "index.html") {
        const image = new Image();
        image.src = new URL("assets/home.jpg", clean).href;
      }
    } catch {}
  };
  if (veil && caption) document.addEventListener("click", event => {
    const a = event.target.closest?.("a[href]");
    if (!a || event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
        event.metaKey || event.altKey || event.shiftKey || a.hasAttribute("download") ||
        (a.target && a.target !== "_self") || motion.matches) return;
    const url = new URL(a.href, location.href);
    const name = pageName(url);
    if (url.origin !== location.origin || !Object.prototype.hasOwnProperty.call(routes,name) ||
        new URL("./",url).pathname !== new URL("./",location.href).pathname ||
        (url.pathname === location.pathname && url.search === location.search)) return;
    if (busy) { event.preventDefault(); return; }
    // If storage is blocked, allow ordinary navigation instead of a double splash.
    try {
      sessionStorage.setItem(key, JSON.stringify({path:url.pathname,at:Date.now()}));
    } catch { return; }
    event.preventDefault();
    busy = true;
    caption.textContent = routes[name];
    root.classList.remove("glh-arriving");
    root.classList.add("glh-leaving");
    prefetch(url,name);
    navigationTimer = setTimeout(() => {
      try { location.assign(url.href); } catch { reset(); }
    }, 1000);
    recoveryTimer = setTimeout(reset, 4500);
  });
  // Split only plain, static display headings, preserving whitespace and line breaks.
  if (motion.matches) return;
  document.querySelectorAll("h1:not([id]), .footer-content h2").forEach(heading => {
    if ([...heading.children].some(el => el.tagName !== "BR")) return;
    let order = 0;
    for (const node of [...heading.childNodes]) {
      if (node.nodeType !== 3) continue;
      const fragment = document.createDocumentFragment();
      for (const part of node.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { fragment.append(document.createTextNode(part)); continue; }
        const word = document.createElement("span");
        word.className = "glh-type-word";
        word.style.setProperty("--glh-type-delay", String(Math.min(order++,5)*110)+"ms");
        word.textContent = part;
        fragment.append(word);
      }
      node.replaceWith(fragment);
    }
    const play = () => heading.classList.add("glh-type-in");
    if (heading.closest("footer") && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { play(); observer.disconnect(); }
      }, {threshold:0});
      observer.observe(heading);
    } else if (arriving) setTimeout(play, 430);
    else requestAnimationFrame(play);
  });
})();
