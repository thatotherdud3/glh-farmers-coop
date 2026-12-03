/* GLH editorial experience: presentation only, no changes to checkout or API requests. */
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
  const page = pageName(location);
  const intro = root.classList.contains("glh-intro");
  const arriving = root.classList.contains("glh-arriving");
  let busy = false, navigationTimer, recoveryTimer, warmImage;
  const reset = () => {
    clearTimeout(navigationTimer);
    clearTimeout(recoveryTimer);
    busy = false;
    root.classList.remove("glh-arriving","glh-intro","glh-leaving");
    try { sessionStorage.removeItem(key); } catch {}
  };
  veil?.addEventListener("animationend", event => {
    if (event.target === veil && ["glhArrival","glhIntro"].includes(event.animationName))
      root.classList.remove("glh-arriving","glh-intro");
  });
  addEventListener("pageshow", event => { if (event.persisted) reset(); });
  addEventListener("pagehide", () => {
    clearTimeout(navigationTimer);
    clearTimeout(recoveryTimer);
  });
  motion.addEventListener?.("change", event => {
    if(event.matches && !busy) reset();
  });
  const prefetch = (url,name) => {
    if (!publicPages.has(name) || url.search || navigator.connection?.saveData ||
        /^(slow-2g|2g)$/.test(navigator.connection?.effectiveType || "")) return;
    const clean = new URL(url.href);
    clean.hash = "";
    try {
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.href = clean.href;
      if (link.relList?.supports("prefetch")) document.head.append(link);
      else fetch(clean.href,{credentials:"same-origin",cache:"default"}).then(r=>r.text()).catch(()=>{});
      if (name === "index.html") {
        warmImage = new Image();
        warmImage.src = new URL("assets/home.jpg",clean).href;
      }
    } catch {}
  };
  if (veil && caption) document.addEventListener("click", event => {
    const a = event.target.closest?.("a[href]");
    if (!a || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey || a.hasAttribute("download") ||
        (a.target && a.target !== "_self") || motion.matches) return;
    const url = new URL(a.href,location.href);
    const name = pageName(url);
    if (url.origin !== location.origin || !Object.prototype.hasOwnProperty.call(routes,name) ||
        new URL("./",url).pathname !== new URL("./",location.href).pathname ||
        (url.pathname === location.pathname && url.search === location.search)) return;
    if (busy) { event.preventDefault(); return; }
    try { sessionStorage.setItem(key,JSON.stringify({path:url.pathname,search:url.search,at:Date.now()})); }
    catch { return; }
    event.preventDefault();
    busy = true;
    caption.textContent = routes[name];
    root.classList.remove("glh-arriving","glh-intro");
    root.classList.add("glh-leaving");
    prefetch(url,name);
    navigationTimer = setTimeout(() => {
      try {
        sessionStorage.setItem(key,JSON.stringify({path:url.pathname,search:url.search,at:Date.now()}));
        location.assign(url.href);
      } catch {
        reset();
        try { location.assign(url.href); } catch {}
      }
    },1450);
    recoveryTimer = setTimeout(reset,6000);
  });
  if (motion.matches) return;

  // Staggered type varies by page and retains the original heading text/line breaks.
  const headingModes = {"index.html":"rise","products.html":"split","farmers.html":"spread",
    "kitchen-hub.html":"soft","plant-knowledge.html":"rise","drop-nodes.html":"drop"};
  // Start content motion during the latter part of the veil fade.
  const afterEntry = fn => {
    if (!intro && !arriving) return requestAnimationFrame(fn);
    let fired=false, timer;
    const release=()=>{
      if(fired) return;
      fired=true;clearTimeout(timer);
      veil?.removeEventListener("animationend",ended);
      if(!busy) requestAnimationFrame(fn);
    };
    const ended=event=>{if(event.target===veil && ["glhArrival","glhIntro"].includes(event.animationName)) release();};
    veil?.addEventListener("animationend",ended);
    timer=setTimeout(release,intro?1900:950);
  };
  const prepareHeading = (heading,mode) => {
    if ([...heading.children].some(el=>el.tagName!=="BR")) return;
    if (mode==="footer") {
      const lines=[];
      let current="";
      const flush=()=>{
        const value=current.trim();
        if(value){
          const line=document.createElement("span");
          line.className="glh-type-line";
          line.style.setProperty("--glh-delay",lines.length*460+"ms");
          line.textContent=value;
          lines.push(line);
        }
        current="";
      };
      for(const node of [...heading.childNodes]){
        if(node.nodeName==="BR") flush();
        else current+=node.textContent||"";
      }
      flush();
      heading.replaceChildren(...lines);
      heading.dataset.glhType=mode;
      return;
    }
    let order = 0;
    for (const node of [...heading.childNodes]) {
      if (node.nodeType!==3) continue;
      const fragment = document.createDocumentFragment();
      for (const part of node.textContent.split(/(\\s+)/)) {
        if (!part) continue;
        if (/^\\s+$/.test(part)) { fragment.append(document.createTextNode(part)); continue; }
        const word = document.createElement("span");
        word.className="glh-type-word";
        word.style.setProperty("--glh-delay",Math.min(order++,6)*165+"ms");
        word.textContent=part;
        fragment.append(word);
      }
      node.replaceWith(fragment);
    }
    heading.dataset.glhType=mode;
  };
  const visible = el => {
    const r=el.getBoundingClientRect();
    return r.width>0 && r.height>0 && r.bottom>0 && r.top<innerHeight;
  };
  const onceInView = (elements, play) => {
    const seen = new WeakSet();
    const run = el => {
      if (seen.has(el) || motion.matches || !el.isConnected) return;
      seen.add(el);
      observer?.unobserve(el);
      play(el);
    };
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries=>{
      entries.forEach(entry=>{if(entry.isIntersecting) run(entry.target);});
    },{threshold:0,rootMargin:"0px 0px -6% 0px"}) : null;
    elements.forEach(el=>{if(observer) observer.observe(el); else if(visible(el)) run(el);});
  };
  document.querySelectorAll("h1:not([id]), .footer-content h2").forEach(heading=>{
    const footer=Boolean(heading.closest("footer"));
    prepareHeading(heading,footer?"footer":headingModes[page]||"soft");
    if (footer) afterEntry(()=>onceInView([heading],el=>el.classList.add("glh-type-in")));
    else afterEntry(()=>{if(!motion.matches) heading.classList.add("glh-type-in");});
  });

  // Editorial sections use a modest one-shot entrance. No persistent hidden state.
  const sections=[...document.querySelectorAll(".intro-section, .portal-grid .grid-box, .farmer-info, .plant-copy, .drop-node-card")];
  afterEntry(()=>onceInView(sections,el=>{
    const index=sections.indexOf(el);
    el.style.setProperty("--glh-scroll-delay",(index%3)*85+"ms");
    el.classList.add("glh-scroll-in");
  }));

  // Load-aware photography: animate only successful images already in view.
  // The final/default state is always visible; loading errors never conceal content.
  const imageSelector=page==="kitchen-hub.html" ? ".hero-image-container, .recipe-photo" : ".glh-image-transition-disabled";
  const tracked=new WeakSet(),played=new WeakSet();
  let ready=false, photoIndex=0;
  const playPhoto = img => {
    if (!ready || motion.matches || played.has(img) || !img.isConnected ||
        !img.complete || !img.naturalWidth || !visible(img)) return;
    played.add(img);
    imageObserver?.unobserve(img);
    const kind = img.matches(".hero-image-container") ? "hero" :
      img.matches(".farmer-photo") ? (photoIndex++%2?"right":"left") :
      img.matches(".recipe-photo") ? "soft" :
      img.matches(".plant-photo") ? (photoIndex++%2?"up":"left") : "up";
    img.dataset.glhPhoto=kind;
    img.classList.add("glh-photo-in");
    const clear=()=>img.classList.remove("glh-photo-in");
    img.addEventListener("animationend",clear,{once:true});
    setTimeout(clear,1800);
  };
  const imageObserver="IntersectionObserver" in window ? new IntersectionObserver(entries=>{
    entries.forEach(entry=>{if(entry.isIntersecting) playPhoto(entry.target);});
  },{threshold:0,rootMargin:"0px"}) : null;
  const trackImage=img=>{
    if (tracked.has(img)) return;
    tracked.add(img);
    img.addEventListener("load",()=>playPhoto(img));
    img.addEventListener("error",()=>{img.classList.remove("glh-photo-in");});
    imageObserver?.observe(img);
    playPhoto(img);
  };
  document.querySelectorAll(imageSelector).forEach(trackImage);
  afterEntry(()=>{
    ready=true;
    document.querySelectorAll(imageSelector).forEach(trackImage);
    document.querySelectorAll(imageSelector).forEach(playPhoto);
  });
  document.addEventListener("focusin",event=>{
    const section=event.target.closest?.(".glh-scroll-in");
    section?.classList.remove("glh-scroll-in");
  });

  // Small magnetic motion on selected standalone CTAs; never move checkout,
  // quantity controls, consent controls, or transactional submit buttons.
  const pointer=matchMedia("(hover: hover) and (pointer: fine)");
  document.querySelectorAll("a.system-btn, .receipt-action, .receipt-secondary-action, .trace-search-btn").forEach(btn=>{
    if(btn.closest(".intercept-overlay")) return;
    let frame=0, x=0,y=0;
    const resetButton=()=>{
      cancelAnimationFrame(frame);frame=0;
      btn.style.removeProperty("--glh-mx");btn.style.removeProperty("--glh-my");
    };
    btn.classList.add("glh-magnetic");
    btn.addEventListener("pointermove",event=>{
      if(!pointer.matches || motion.matches || btn.disabled || event.pointerType==="touch") return;
      const r=btn.getBoundingClientRect();
      const clamp=v=>Math.max(-5,Math.min(5,v));
      x=clamp((event.clientX-r.left-r.width/2)*.1);
      y=clamp((event.clientY-r.top-r.height/2)*.1);
      if(!frame) frame=requestAnimationFrame(()=>{
        frame=0;btn.style.setProperty("--glh-mx",x.toFixed(1)+"px");
        btn.style.setProperty("--glh-my",y.toFixed(1)+"px");
      });
    });
    ["pointerleave","pointercancel","blur","pointerdown"].forEach(name=>btn.addEventListener(name,resetButton));
    pointer.addEventListener?.("change",resetButton);
    motion.addEventListener?.("change",resetButton);
  });
  // Adaptive sticky header: use directional hysteresis, always show on keyboard
  // focus, near the top, or while the existing menu is open.
  const nav=document.querySelector(".global-nav"), menu=document.getElementById("menu-toggle");
  if(nav){
    let last=Math.max(0,scrollY),direction=0,distance=0,ticking=false;
    const show=()=>nav.classList.remove("glh-nav-hidden");
    const update=()=>{
      ticking=false;
      const y=Math.max(0,scrollY),delta=y-last;
      last=y;
      if(y<100 || menu?.checked || nav.contains(document.activeElement) || motion.matches){
        show();distance=0;direction=0;return;
      }
      if(!delta) return;
      const next=Math.sign(delta);
      if(next!==direction){direction=next;distance=0;}
      distance+=Math.abs(delta);
      if(direction>0 && distance>=48 && y>nav.offsetHeight+60) nav.classList.add("glh-nav-hidden");
      else if(direction<0 && distance>=18) show();
    };
    addEventListener("scroll",()=>{if(!ticking){ticking=true;requestAnimationFrame(update);}},{passive:true});
    menu?.addEventListener("change",()=>{show();distance=0;});
    nav.addEventListener("focusin",show);
    addEventListener("pageshow",show);
    motion.addEventListener?.("change",show);
  }
})();
