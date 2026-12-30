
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

// 9jaTalent Supabase Authentication

(async () => {
  const { createClient } = await import(
    "https://esm.sh/@supabase/supabase-js@2"
  );

  const SUPABASE_URL =
    "https://ocjswjkxybvcuawfohou.supabase.co";

  const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_Rgwk9qw3sJC_e_L02tVHFQ_QZ3guQCw";

  const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );

  // Registration
  document.getElementById("signupForm")
    .addEventListener("submit", async (event) => {
      event.preventDefault();

      const message = document.getElementById("signupMessage");
      message.textContent = "Creating your account...";

      const fullName = document.getElementById("signupName").value.trim();
      const email = document.getElementById("signupEmail").value.trim();
      const password = document.getElementById("signupPassword").value;
      const role = document.getElementById("signupRole").value;

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: role
          }
        }
      });

      message.textContent = error
        ? error.message
        : "Registration successful! Check your email to confirm your account.";
    });

  // Login
  document.getElementById("loginForm")
    .addEventListener("submit", async (event) => {
      event.preventDefault();

      const message = document.getElementById("loginMessage");
      message.textContent = "Signing in...";

      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      message.textContent = error
        ? error.message
        : "Welcome back! You are now signed in.";
    });

})();
