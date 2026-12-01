const viewport = document.querySelector(".atlas-viewport");
const markerLayer = document.querySelector(".atlas-markers");
const controls = document.querySelector(".atlas-controls");
const locationSelect = document.querySelector("#atlas-location");
const status = document.querySelector("#atlas-status");
const zoom = document.querySelector("[data-zoom]");
const reset = document.querySelector("[data-reset]");
const markers = [...markerLayer.querySelectorAll(".atlas-pin")];
const entries = [...document.querySelectorAll(".atlas-entry")];

function revealMarker(marker, center = false) {
  if (!marker || !viewport.classList.contains("is-zoomed")) return;
  const pin = marker.getBoundingClientRect();
  const view = viewport.getBoundingClientRect();
  if (center || pin.left < view.left || pin.right > view.right || pin.top < view.top || pin.bottom > view.bottom) {
    viewport.scrollBy({
      left: pin.left + pin.width / 2 - view.left - view.width / 2,
      top: pin.top + pin.height / 2 - view.top - view.height / 2
    });
  }
}

function selectLocation(id) {
  locationSelect.value = id;
  let selectedMarker;
  for (const marker of markers) {
    const selected = marker.dataset.location === id;
    marker.setAttribute("aria-pressed", String(selected));
    if (selected) selectedMarker = marker;
  }
  for (const entry of entries) {
    const selected = entry.dataset.entry === id;
    entry.hidden = !selected;
    entry.open = selected;
  }
  status.textContent = locationSelect.selectedOptions[0].textContent + " selected.";
  return selectedMarker;
}

function setZoom(expanded) {
  viewport.classList.toggle("is-zoomed", expanded);
  zoom.textContent = expanded ? "Zoom out" : "Zoom in";
  zoom.setAttribute("aria-pressed", String(expanded));
  reset.disabled = !expanded;
  if (expanded) revealMarker(markers.find(pin => pin.dataset.location === locationSelect.value), true);
  else viewport.scrollTo(0, 0);
}

markerLayer.addEventListener("click", event => {
  const marker = event.target.closest(".atlas-pin");
  if (marker) selectLocation(marker.dataset.location);
});
locationSelect.addEventListener("change", () => revealMarker(selectLocation(locationSelect.value)));
zoom.addEventListener("click", () => setZoom(!viewport.classList.contains("is-zoomed")));
reset.addEventListener("click", () => {
  setZoom(false);
  zoom.focus();
});
selectLocation(locationSelect.value);
setZoom(false);
markerLayer.hidden = false;
controls.hidden = false;
