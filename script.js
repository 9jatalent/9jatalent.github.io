const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');
const themeToggle = document.getElementById('themeToggle');

menuToggle.addEventListener('click', () => {
  const isOpen = mainNav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.textContent = isOpen ? '×' : '☰';
});

mainNav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.textContent = '☰';
  });
});

themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  themeToggle.textContent = document.body.classList.contains('dark') ? '☀' : '◐';
});

const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('talentSearch');
const talentCards = [...document.querySelectorAll('.talent-card')];
const feedback = document.getElementById('searchFeedback');

function filterTalents(term) {
  const query = term.trim().toLowerCase();
  let visible = 0;
  talentCards.forEach(card => {
    const matches = !query || card.dataset.search.includes(query) || card.textContent.toLowerCase().includes(query);
    card.hidden = !matches;
    if (matches) visible++;
  });
  feedback.textContent = query
    ? (visible ? `Showing ${visible} sample profile${visible === 1 ? '' : 's'} matching “${term}”.` : 'No sample profiles match that search yet. Try sports, chef or designer.')
    : '';
  document.getElementById('discover').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

searchForm.addEventListener('submit', event => {
  event.preventDefault();
  filterTalents(searchInput.value);
});

document.querySelectorAll('.category-card').forEach(card => {
  card.addEventListener('click', () => {
    searchInput.value = card.dataset.category;
    filterTalents(card.dataset.category);
  });
});
