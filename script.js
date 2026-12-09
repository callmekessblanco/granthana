const publications = document.querySelector(".publications-carousel");
const controls = document.querySelector(".publication-controls");
const slides = [...publications.children];
const [previous, next] = controls.querySelectorAll("button");
const knots = [...controls.querySelectorAll(".publication-index img")];
const announcement = controls.querySelector("[role='status']");

function pageOffsets() {
  const last = publications.scrollWidth - publications.clientWidth;
  const start = slides[0].getBoundingClientRect().left;
  return [...new Set(slides.map(slide => Math.min(last, Math.round(slide.getBoundingClientRect().left - start))))];
}

function activePage(offsets) {
  const left = publications.scrollLeft;
  return offsets.reduce((nearest, offset, index) =>
    Math.abs(offset - left) < Math.abs(offsets[nearest] - left) ? index : nearest, 0);
}

function syncControls() {
  const offsets = pageOffsets();
  const index = activePage(offsets);
  controls.hidden = offsets.length < 2;
  previous.disabled = index === 0;
  next.disabled = index === offsets.length - 1;
  knots.forEach((knot, position) => {
    knot.hidden = position >= offsets.length;
    if (!knot.hidden) knot.src = position === index ? "Assets/controls/knot-active.png" : "Assets/controls/knot-inactive.png";
  });

  const status = "Carousel position " + (index + 1) + " of " + offsets.length;
  if (announcement.textContent !== status) announcement.textContent = status;
}

controls.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const offsets = pageOffsets();
  const destination = activePage(offsets) + Number(button.dataset.direction);
  if (offsets[destination] !== undefined) publications.scrollTo({ left: offsets[destination] });
});
publications.addEventListener("scroll", syncControls, { passive: true });
new ResizeObserver(syncControls).observe(publications);
syncControls();
