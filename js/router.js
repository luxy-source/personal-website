/* Router — Smooth hash SPA navigation with spring droplet nav indicator & optical page dissolve */
(function (global) {
  "use strict";

  const VALID = ["home", "about", "music", "social", "admin"];
  let current = "home";
  let isTransitioning = false;
  let onRouteChange = null;

  function updateDroplet(route, animate) {
    const navTabs = document.getElementById("nav-tabs");
    const droplet = document.getElementById("nav-droplet");
    if (!navTabs || !droplet) return;

    const target = navTabs.querySelector(`.nav-link[data-route="${route}"]`);
    if (!target) {
      droplet.style.opacity = "0";
      return;
    }

    droplet.style.opacity = "1";
    const tabsRect = navTabs.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const x = targetRect.left - tabsRect.left - 4;
    const w = targetRect.width;

    if (!animate) {
      droplet.style.transition = "none";
      droplet.style.width = `${w}px`;
      droplet.style.transform = `translate3d(${x}px, 0, 0) scaleX(1)`;
      droplet.getBoundingClientRect();
      droplet.style.transition = "";
      return;
    }

    /* Liquid stretch-and-settle overshoot along travel vector */
    droplet.style.width = `${w}px`;
    droplet.style.transform = `translate3d(${x}px, 0, 0) scaleX(1.16) scaleY(0.92)`;
    setTimeout(() => {
      droplet.style.transform = `translate3d(${x}px, 0, 0) scaleX(1) scaleY(1)`;
    }, 150);
  }

  function setNavActive(route, animate) {
    const links = document.querySelectorAll(".nav-link");
    links.forEach((lnk) => {
      if (lnk.dataset.route === route) {
        lnk.setAttribute("aria-current", "page");
      } else {
        lnk.removeAttribute("aria-current");
      }
    });
    updateDroplet(route, animate);
  }

  function navigate(route, opts) {
    const target = VALID.includes(route) ? route : "home";
    const options = opts || {};

    if (target === "admin" && global.SiteStore && !global.SiteStore.isSessionValid()) {
      if (global.AdminPanel) global.AdminPanel.openLogin();
      return;
    }

    if (target === current && !options.force) {
      if (location.hash !== `#${target}`) history.replaceState(null, "", `#${target}`);
      return;
    }

    if (isTransitioning && !options.force) return;
    isTransitioning = true;

    const oldView = document.querySelector(`.route-view[data-view="${current}"]`);
    const newView = document.querySelector(`.route-view[data-view="${target}"]`);

    setNavActive(target, true);

    const finalize = () => {
      if (oldView) {
        oldView.classList.remove("is-active", "is-leaving");
      }
      if (newView) {
        newView.classList.add("is-active");
      }
      current = target;
      if (location.hash !== `#${target}`) {
        history.pushState(null, "", `#${target}`);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (onRouteChange) onRouteChange(target);
      isTransitioning = false;
    };

    if (oldView && oldView !== newView && !options.instant) {
      oldView.classList.add("is-leaving");
      setTimeout(finalize, 190);
    } else {
      finalize();
    }
  }

  function init(callback) {
    onRouteChange = callback;
    const initial = (location.hash || "#home").replace("#", "").toLowerCase();
    const startRoute = VALID.includes(initial)
      ? (initial === "admin" && !global.SiteStore.isSessionValid() ? "home" : initial)
      : "home";

    document.querySelectorAll(".route-view").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.view === startRoute);
    });
    current = startRoute;

    requestAnimationFrame(() => setNavActive(startRoute, false));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => updateDroplet(current, false));
    }
    window.addEventListener("resize", () => updateDroplet(current, false));
    window.addEventListener("hashchange", () => {
      const next = (location.hash || "#home").replace("#", "").toLowerCase();
      navigate(next);
    });

    if (initial === "admin" && !global.SiteStore.isSessionValid()) {
      setTimeout(() => global.AdminPanel && global.AdminPanel.openLogin(), 220);
    }
    if (onRouteChange) onRouteChange(startRoute);
  }

  function getCurrent() { return current; }

  global.Router = { init, navigate, getCurrent, updateDroplet };
})(window);
