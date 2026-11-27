(() => {
  document.documentElement.classList.remove("no-js");

  const header = document.querySelector("[data-site-header]");
  const nav = document.querySelector("#site-navigation");
  const toggle = document.querySelector(".nav-toggle");

  const updateHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 16);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const closeNavigation = () => {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", "false");
    nav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
  };

  toggle?.addEventListener("click", () => {
    const opening = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(opening));
    nav?.classList.toggle("is-open", opening);
    document.body.classList.toggle("nav-open", opening);
  });

  nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeNavigation));
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNavigation();
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) closeNavigation();
  });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((element) => element.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8%", threshold: 0.08 }
    );
    reveals.forEach((element) => observer.observe(element));
  }

  const story = document.querySelector(".project-story");
  const mapFrame = story?.querySelector(".project-story-map");
  const mapElement = story?.querySelector("#research-map");
  if (!mapElement || !window.L) return;

  const steps = [...story.querySelectorAll(".project-step")];
  const projectsHeading = document.querySelector(".projects-heading");
  const compactLayout = window.matchMedia("(max-width: 700px)");
  const map = window.L.map(mapElement, {
    zoomControl: false,
    attributionControl: false,
    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    boxZoom: false,
    touchZoom: false,
    keyboard: false,
    zoomSnap: 0.25
  });
  window.L.control.attribution({ prefix: false }).addTo(map);
  window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    noWrap: true,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).addTo(map);

  const marker = window.L.marker([0, 0], { keyboard: false, interactive: false, alt: "" });
  const world = [[-60, -180], [80, 180]];
  let activeStep;
  let frameId;

  function updateMap(resized = false) {
    const mapBox = mapFrame.getBoundingClientRect();
    const readingLine = compactLayout.matches
      ? mapBox.bottom + Math.max(0, window.innerHeight - mapBox.bottom) * 0.3
      : mapBox.top + mapBox.height * 0.45;
    const step = steps.findLast((card) => card.getBoundingClientRect().top <= readingLine) || steps[0];
    if (step === activeStep && !resized) return;

    activeStep = step;
    if (resized) map.invalidateSize({ pan: false });
    const coveredWidth = compactLayout.matches ? 0
      : Math.max(0, step.getBoundingClientRect().right - mapBox.left);
    const coordinates = JSON.parse(step.dataset.coordinates || "null");
    const animate = !reduceMotion && !resized;

    map.stop();
    if (!coordinates || !coordinates.every(Number.isFinite)) {
      marker.remove();
      map.fitBounds(world, {
        paddingTopLeft: [coveredWidth + 8, 8],
        paddingBottomRight: [8, 20],
        maxZoom: 2,
        animate: false
      });
      return;
    }

    const zoom = Number(step.dataset.zoom);
    const center = map.unproject(map.project(coordinates, zoom).subtract([coveredWidth / 2, 0]), zoom);
    marker.setLatLng(coordinates).addTo(map);
    if (animate) map.flyTo(center, zoom, { duration: 0.85 });
    else map.setView(center, zoom, { animate: false });
  }

  story.classList.add("has-story-map");
  mapFrame.hidden = false;

  function resizeMap() {
    const headingHeight = projectsHeading.getBoundingClientRect().height;
    story.style.setProperty("--projects-heading-height", `${headingHeight}px`);
    updateMap(true);
  }

  resizeMap();
  new ResizeObserver(resizeMap).observe(projectsHeading);

  window.addEventListener("scroll", () => {
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(() => updateMap());
  }, { passive: true });
  window.addEventListener("resize", resizeMap);
  story.addEventListener("load", () => updateMap(), true);
})();
