const episodes = ['the-staircase-incident.html'];
const current = episodes.indexOf(location.pathname.split('/').pop());
for (const offset of [-1, 1]) {
  const file = episodes[current + offset];
  if (current < 0 || !file) continue;
  const link = document.createElement('a');
  link.href = file;
  link.rel = offset < 0 ? 'prev' : 'next';
  link.textContent = offset < 0 ? '← Previous episode' : 'Next episode →';
  const nav = document.querySelector('#episodes');
  if (offset < 0) nav.prepend(link);
  else nav.append(link);
}
const archive = document.querySelector('.archive');
const entries = [...archive.querySelectorAll('.entry')];
const slider = archive.querySelector('input');
const play = archive.querySelector('#play');
const allButton = archive.querySelector('#all');
let timer;
let position = 0;
function stopReplay() {
  clearTimeout(timer);
  play.textContent = 'Play';
}
function displayExcerpt(index, showAll = false) {
  position = (index + entries.length) % entries.length;
  entries.forEach((entry, i) => entry.hidden = !showAll && i !== position);
  allButton.setAttribute('aria-pressed', String(showAll));
  slider.value = position + 1;
  archive.querySelector('output').textContent = (position + 1) + ' / ' + entries.length;
}
function selectExcerpt(index, showAll = false) {
  stopReplay();
  displayExcerpt(index, showAll);
}
function replay(index) {
  displayExcerpt(index);
  play.textContent = 'Pause';
  const duration = Math.max(3200, entries[position].innerText.length * 60);
  timer = setTimeout(() => {
    if (position === entries.length - 1) stopReplay();
    else replay(position + 1);
  }, duration);
}
play.onclick = () => {
  if (play.textContent === 'Pause') stopReplay();
  else replay(position === entries.length - 1 ? 0 : position);
};
archive.querySelector('#prev').onclick = () => selectExcerpt(position - 1);
archive.querySelector('#next').onclick = () => selectExcerpt(position + 1);
slider.oninput = () => selectExcerpt(Number(slider.value) - 1);
allButton.onclick = () => selectExcerpt(0, true);
archive.querySelector('#lang').onclick = function () {
  const original = this.getAttribute('aria-pressed') !== 'true';
  this.setAttribute('aria-pressed', String(original));
  this.textContent = original ? 'English translation' : 'Original RU';
  entries.forEach(entry => {
    entry.querySelector('span').hidden = original;
    entry.querySelector('[lang=ru]').hidden = !original;
  });
};
