const publications = document.querySelector(".publications");
const controls = document.querySelector(".publication-controls");
const slides = [...publications.children];
const [previous, next] = controls.querySelectorAll("button");
const knots = [...controls.querySelectorAll(".publication-index img")];
const announcement = controls.querySelector("[role='status']");
const mobile = matchMedia("(max-width: 700px)");

function syncControls() {
  if (!mobile.matches) return;

  const left = publications.getBoundingClientRect().left;
  const index = slides.findIndex((slide) => Math.abs(slide.getBoundingClientRect().left - left) < slide.clientWidth / 2);
  if (index < 0) return;

  previous.disabled = index === 0;
  next.disabled = index === slides.length - 1;
  knots.forEach((knot, position) => {
    knot.src = position === index ? "Assets/controls/knot-active.png" : "Assets/controls/knot-inactive.png";
  });

  const status = "Publication " + (index + 1) + " of " + slides.length;
  if (announcement.textContent !== status) announcement.textContent = status;
}

controls.hidden = false;
controls.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) publications.scrollBy({ left: Number(button.dataset.direction) * publications.clientWidth });
});
publications.addEventListener("scroll", syncControls, { passive: true });
mobile.addEventListener("change", syncControls);
syncControls();
