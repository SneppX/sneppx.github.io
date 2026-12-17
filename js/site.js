(() => {
  "use strict";

  const root = document.documentElement;
  const themeButton = document.querySelector(".theme-toggle");
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#primary-nav");
  const themeOptions = ["system", "dark", "light"];

  function setTheme(theme) {
    if (!themeOptions.includes(theme)) return;
    root.dataset.theme = theme;
    if (themeButton) {
      const label = theme[0].toUpperCase() + theme.slice(1);
      themeButton.textContent = "Theme: " + label;
      themeButton.setAttribute("aria-label", "Color theme: " + label + ". Activate to change.");
    }
    try {
      localStorage.setItem("sneppx-theme", theme);
    } catch {
      // Theme selection remains functional for this page when storage is unavailable.
    }
  }

  let initialTheme = "system";
  try {
    const savedTheme = localStorage.getItem("sneppx-theme");
    if (themeOptions.includes(savedTheme)) initialTheme = savedTheme;
  } catch {
    // Use the operating-system preference when storage is unavailable.
  }
  setTheme(initialTheme);

  if (themeButton) {
    themeButton.addEventListener("click", () => {
      const current = themeOptions.indexOf(root.dataset.theme);
      setTheme(themeOptions[(current + 1) % themeOptions.length]);
    });
  }

  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
      navigation.classList.toggle("is-open", !isOpen);
    });

    navigation.addEventListener("click", (event) => {
      if (event.target instanceof HTMLAnchorElement) {
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation menu");
        navigation.classList.remove("is-open");
      }
    });
  }

  const year = document.querySelector("#year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
