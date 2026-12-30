"use strict";
const $ = (query, scope = document) => scope.querySelector(query);
const all = (query, scope = document) => Array.from(scope.querySelectorAll(query));
const originalTitle = document.title;
const nav = $("#nav"), menu = $(".menu");
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
document.addEventListener("click", e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener("focusin", e => {
  if (!e.target.closest(".navrow")) setMenu(false);
});
const sections = all("nav a").map(link => ({link, section: $(link.hash)}));
function navPosition() {
  const position = sections.filter(({section}) => section.getBoundingClientRect().top < innerHeight * .35).pop();
  for (const {link} of sections) {
    if (link === position?.link) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
addEventListener("scroll", navPosition, { passive: true });
addEventListener("resize", navPosition);
navPosition();

// The visible contacts in each illustration line up with the component labels.
const hardware = $(".hardware"), toggle = $(".explode");
toggle.addEventListener("click", () => {
  const on = hardware.classList.toggle("is-open");
  toggle.setAttribute("aria-pressed", String(on));
  $(".assembled.board",hardware).alt = on ? "Exploded illustration of the GardenWatch radio board." : "Illustration of the four-layer GardenWatch radio PCB with the antenna at the upper right.";
  $("span", toggle).textContent = on ? "Reassemble" : "Explode view";
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (nav.classList.contains("open")) {
    setMenu(false);
    menu.focus({preventScroll:true});
  }
});
const cards = all(".project"), filters = all("[data-filter]");
function filterProjects(value) {
  for (const button of filters) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === value));
  }
  let count = 0;
  for (const card of cards) {
    card.hidden = value !== "all" && !card.dataset.tags.split(" ").includes(value);
    if (!card.hidden) count++;
  }
  $("#result").textContent = count + (count === 1 ? " project shown" : " projects shown");
}
filters.forEach(button => button.addEventListener("click", () => filterProjects(button.dataset.filter)));

// Story fragments match the links used by the previous GitHub Pages site.
// No routing service or fetch calls are needed, including when opened from disk.
const reader = $("#reader"), content = $("#content"), closeButton = $("#close");
const stories = new Map(all(".stories article").map(story => [story.id,story]));
const originLinks = all('a[href^="#"]').filter(link => stories.has(link.hash.slice(1)));
let active = null, sourceLink = null;
function route() {
  const key = location.hash.slice(1);
  const story = stories.get(key);
  if (!story) {
    if (reader.open) {
      reader.close();
      content.replaceChildren();
      document.title = originalTitle;
      if (sourceLink?.isConnected) sourceLink.focus({preventScroll:true});
      sourceLink = null;
      active = null;
    }
    return;
  }
  if (active === key && reader.open) return;
  active = key;
  const view = story.cloneNode(true);
  view.removeAttribute("id");
  const heading = $("h2", view);
  heading.id = "story-title";
  document.title = heading.textContent + " · Unesco Basnet";
  content.replaceChildren(view);
  $(".notice", reader).replaceChildren();
  if (!reader.open) reader.showModal();
  reader.scrollTop = 0;
  closeButton.focus({preventScroll:true});
}
for (const link of originLinks) {
  link.addEventListener("click", e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    sourceLink = link;
    history.pushState({project:true}, "", link.hash);
    route();
  });
}
function closeStory() {
  if (!active) return;
  if (history.state?.project && sourceLink) {
    history.back();
    return;
  }
  const section = "#projects";
  const destination = originLinks.find(a => a.hash === location.hash && a.closest(section));
  if (destination?.hidden) filterProjects("all");
  history.replaceState(null, "", section);
  route();
  (destination || $(section)).scrollIntoView({block:"center", behavior:"instant"});
  destination?.focus({preventScroll:true});
}
closeButton.addEventListener("click", closeStory);
reader.addEventListener("cancel", e => { e.preventDefault(); closeStory(); });
reader.addEventListener("click", e => {
  if (e.target !== reader) return;
  const bounds = reader.getBoundingClientRect();
  if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) closeStory();
});
let messageTimer;
for (const button of all("[data-copy]")) button.addEventListener("click", async () => {
  const page = button.dataset.copy === "page";
  const url = (location.protocol === "file:" ? "https://unescob.github.io/" : location.origin + location.pathname) + location.hash;
  const value = page ? url : button.dataset.copy;
  const notice = page ? $(".notice",reader) : $("body > .notice");
  clearTimeout(messageTimer);
  all(".notice").forEach(n => n.replaceChildren());
  try {
    await navigator.clipboard.writeText(value);
    notice.textContent = page ? "Project link copied" : "Email copied";
    messageTimer = setTimeout(() => notice.replaceChildren(), 2200);
  } catch {
    notice.textContent = "Select and copy";
    const field = document.createElement("input");
    field.readOnly = true;
    field.setAttribute("aria-label", "Copy this text");
    field.value = value;
    notice.append(field);
    field.select();
    field.addEventListener("blur", () => notice.replaceChildren(), {once:true});
  }
});
// Keep only the active project in the document while its dialog is open.
$(".stories").remove();
window.addEventListener("popstate",route);
window.addEventListener("hashchange",route);
route();
