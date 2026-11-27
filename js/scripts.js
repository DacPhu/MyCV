/*
 * Section index: marks the section being read and slides the marker to it.
 * Section rules: each title's rule draws across the first time it scrolls into view.
 */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const index = document.querySelector(".index");
  const list = index.querySelector(".index-list");
  const marker = index.querySelector(".index-marker");
  const links = [...list.querySelectorAll("a")];
  const sections = links.map((link) => document.getElementById(link.hash.slice(1)));

  // Rules under section titles
  if (reduceMotion || !("IntersectionObserver" in window)) {
    sections.forEach((section) => section.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -15% 0px" }
    );
    sections.forEach((section) => observer.observe(section));
  }

  // The section being read: the last one whose top has passed 30% of the
  // viewport, or the final one once the page is scrolled to the bottom.
  const currentSection = () => {
    const line = window.innerHeight * 0.3;
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= line) current = section;
    }
    const pageHeight = document.documentElement.scrollHeight;
    const scrollable = pageHeight > window.innerHeight + 2;
    const atBottom = scrollable && window.innerHeight + window.scrollY >= pageHeight - 2;
    return atBottom ? sections[sections.length - 1] : current;
  };

  const moveMarker = (link) => {
    if (getComputedStyle(marker).display === "none") return;
    const y =
      link.getBoundingClientRect().top -
      index.getBoundingClientRect().top +
      (link.offsetHeight - marker.offsetHeight) / 2;
    marker.style.transform = `translateY(${y}px)`;
    if (!index.classList.contains("is-tracking")) {
      requestAnimationFrame(() => index.classList.add("is-tracking"));
    }
  };

  // On small screens the index scrolls sideways; keep the current entry in view.
  const keepInView = (link) => {
    if (list.scrollWidth <= list.clientWidth) return;
    const left =
      link.getBoundingClientRect().left -
      list.getBoundingClientRect().left +
      list.scrollLeft -
      (list.clientWidth - link.offsetWidth) / 2;
    list.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" });
  };

  let activeId = null;
  const setActive = (id) => {
    if (id === activeId) return;
    activeId = id;
    for (const link of links) {
      if (link.hash === `#${id}`) {
        link.setAttribute("aria-current", "true");
        moveMarker(link);
        keepInView(link);
      } else {
        link.removeAttribute("aria-current");
      }
    }
  };

  // After a click in the index, keep the clicked entry marked while the page
  // scrolls there; short sections at the bottom can't reach the 30% line.
  let lockedTo = null;
  let unlockTimer;
  const unlock = () => {
    lockedTo = null;
  };
  list.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) return;
    lockedTo = link.hash.slice(1);
    setActive(lockedTo);
    clearTimeout(unlockTimer);
    unlockTimer = setTimeout(unlock, 1200);
  });
  window.addEventListener("scrollend", unlock);

  let queued = false;
  const update = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!lockedTo) setActive(currentSection().id);
    });
  };
  const refresh = () => {
    const id = activeId;
    activeId = null;
    setActive(id || currentSection().id);
  };

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", refresh);
  document.fonts?.ready.then(refresh);
  setActive(currentSection().id);
})();
