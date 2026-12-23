// Main pages and the governance article. Loaded in <head> so the "js" class is set before first paint:
// without JavaScript the menu links simply stay visible.
document.documentElement.classList.add("js");

// Old case study links that should keep working
var SLUG_ALIASES = { "biosec-check": "shared-air-check", "biosecurity-reality-check": "shared-air-check" };
// Case studies that used to be on Experience and now live on Projects
var MOVED_TO_PROJECTS = ["airtable-hiring-workflow-tutorial", "ai-video-production-upskilling", "media-library"];

document.addEventListener("DOMContentLoaded", function () {
  // ---- Phone menu ----
  var header = document.querySelector(".site-header");
  var button = header && header.querySelector(".menu-btn");
  function setOpen(open) {
    header.classList.toggle("open", open);
    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.querySelector("span").textContent = open ? "Close" : "Menu";
  }
  if (button) {
    button.addEventListener("click", function () { setOpen(!header.classList.contains("open")); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("open")) { setOpen(false); button.focus(); }
    });
    window.matchMedia("(min-width: 901px)").addEventListener("change", function (e) { if (e.matches) setOpen(false); });
  }

  // ---- Filters (Experience and Writing) ----
  // Items carry data-tags. A [data-group] is hidden when none of its items match.
  var chips = document.querySelectorAll(".chip");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = chip.dataset.filter;
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      document.querySelectorAll("[data-tags]").forEach(function (item) {
        item.hidden = f !== "all" && item.dataset.tags.split(" ").indexOf(f) === -1;
      });
      document.querySelectorAll("[data-group]").forEach(function (group) {
        group.hidden = !group.querySelector("[data-tags]:not([hidden])");
      });
    });
  });

  // ---- Case study links, e.g. projects.html#shared-air-check ----
  function openFromHash() {
    var raw = location.hash.slice(1);
    if (MOVED_TO_PROJECTS.indexOf(raw) !== -1 && !document.getElementById(raw)) {
      location.replace("projects.html#" + raw);
      return;
    }
    var item = raw && document.getElementById(SLUG_ALIASES[raw] || raw);
    var details = item && item.querySelector("details[data-case]");
    if (!details) return;
    details.open = true;
    item.scrollIntoView();
  }
  // Opening a case study puts its link in the address bar, so it can be copied
  document.querySelectorAll("details[data-case] > summary").forEach(function (summary) {
    summary.addEventListener("click", function () {
      var opening = !summary.parentNode.open;
      var slug = summary.closest("[id]").id;
      if (opening) history.replaceState(null, "", "#" + slug);
      else if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    });
  });
  window.addEventListener("hashchange", openFromHash);
  openFromHash();
});
