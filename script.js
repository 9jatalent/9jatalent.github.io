
// ==========================================
// 9jaTalent — COMPLETE WEBSITE SCRIPT
// ==========================================


// 1. MOBILE NAVIGATION
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');

if (menuToggle && mainNav) {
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
}


// 2. LIGHT AND DARK THEME
const themeToggle = document.getElementById('themeToggle');

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark');

    themeToggle.textContent =
      document.body.classList.contains('dark') ? '☀' : '◐';
  });
}


// 3. TALENT SEARCH
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('talentSearch');
const talentCards = [
  ...document.querySelectorAll('.talent-card')
];
const feedback = document.getElementById('searchFeedback');

function filterTalents(term) {
  const query = term.trim().toLowerCase();
  let visible = 0;

  talentCards.forEach(card => {
    const searchText = (
      (card.dataset.search || '') + ' ' + card.textContent
    ).toLowerCase();

    const matches = !query || searchText.includes(query);

    card.hidden = !matches;

    if (matches) visible++;
  });

  if (feedback) {
    feedback.textContent = query
      ? (
          visible
            ? `Showing ${visible} sample profile${visible === 1 ? '' : 's'} matching "${term}".`
            : 'No sample profiles match that search yet. Try sports, chef or designer.'
        )
      : '';
  }

  const discover = document.getElementById('discover');

  if (discover) {
    discover.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }
}

if (searchForm && searchInput) {
  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    filterTalents(searchInput.value);
  });
}


// 4. CATEGORY FILTERING
document.querySelectorAll('.category-card').forEach(card => {
  card.addEventListener('click', () => {
    if (!searchInput) return;

    const category = card.dataset.category || '';

    searchInput.value = category;
    filterTalents(category);
  });
});


// 5. SUPABASE AUTHENTICATION
(async function initialiseAuthentication() {

  const SUPABASE_URL =
    'https://ocjswjkxybvcuawfohou.supabase.co';

  const SUPABASE_KEY =
    'sb_publishable_Rgwk9qw3sJC_e_L02tVHFQ_QZ3guQCw';

  const accountSection = document.getElementById('account');

  const signupForm = document.getElementById('signupForm');
  const loginForm = document.getElementById('loginForm');

  const signupMessage = document.getElementById('signupMessage');
  const loginMessage = document.getElementById('loginMessage');

  const navActions = document.querySelector('.nav-actions');

  const loginLink = document.querySelector(
    '.nav-actions a.login-link'
  );

  const joinLink = document.querySelector(
    '.nav-actions a.button[href="#account"]'
  );

  if (!accountSection || !navActions) {
    console.error('9jaTalent: Required account or navigation HTML is missing.');
    return;
  }

  let supabase;

  try {
    const { createClient } = await import(
      'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
    );

    supabase = createClient(
      SUPABASE_URL,
      SUPABASE_KEY
    );

  } catch (error) {
    console.error('Supabase could not load:', error);
    return;
  }


  // 6. CREATE HEADER ACCOUNT CONTROLS
  const headerAccount = document.createElement('div');

  headerAccount.className = 'header-account';
  headerAccount.style.display = 'none';

  const headerWelcome = document.createElement('span');

  headerWelcome.className = 'header-welcome';

  const signOutButton = document.createElement('button');

  signOutButton.className = 'header-signout';
  signOutButton.type = 'button';
  signOutButton.textContent = 'Sign out';

  headerAccount.appendChild(headerWelcome);
  headerAccount.appendChild(signOutButton);

  navActions.appendChild(headerAccount);


  // 7. HEADER STYLING
  const accountStyles = document.createElement('style');

  accountStyles.textContent = `
    .header-account {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .header-welcome {
      color: var(--text, inherit);
      font-size: 13px;
      font-weight: 600;
    }

    .header-signout {
      background: var(--teal, #168a78);
      color: white;
      border: none;
      border-radius: 30px;
      padding: 10px 16px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .header-signout:hover {
      opacity: 0.85;
    }

    .site-header.account-signed-in {
      height: auto;
      min-height: 67px;
    }

    .site-header.account-signed-in .nav-wrap {
      height: auto;
      min-height: 67px;
      flex-wrap: wrap;
      padding-top: 8px;
      padding-bottom: 8px;
    }

    @media screen and (max-width: 650px) {
      .site-header.account-signed-in .nav-actions {
        width: 100%;
        justify-content: space-between;
        padding: 5px 0;
      }

      .site-header.account-signed-in .header-account {
        flex: 1;
        justify-content: flex-end;
        gap: 9px;
      }

      .site-header.account-signed-in .header-welcome {
        font-size: 10px;
        text-align: right;
      }

      .site-header.account-signed-in .header-signout {
        padding: 8px 11px;
        font-size: 11px;
      }
    }
  `;

  document.head.appendChild(accountStyles);


  // 8. UPDATE THE WEBSITE WHEN LOGIN STATE CHANGES
  function updateAccountUI(user) {

    const siteHeader = document.querySelector('.site-header');

    if (user) {

      const name =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'there';

      headerWelcome.textContent =
        `Welcome, ${name}, to 9jaTalent`;

      headerAccount.style.display = 'flex';

      if (loginLink) {
        loginLink.style.display = 'none';
      }

      if (joinLink) {
        joinLink.style.display = 'none';
      }

      accountSection.style.display = 'none';

      if (siteHeader) {
        siteHeader.classList.add('account-signed-in');
      }

    } else {

      headerAccount.style.display = 'none';

      if (loginLink) {
        loginLink.style.display = '';
      }

      if (joinLink) {
        joinLink.style.display = '';
      }

      accountSection.style.display = '';

      if (siteHeader) {
        siteHeader.classList.remove('account-signed-in');
      }
    }
  }


  // 9. SIGN UP
  if (signupForm) {

    signupForm.addEventListener('submit', async event => {

      event.preventDefault();

      const name =
        document.getElementById('signupName')?.value.trim();

      const email =
        document.getElementById('signupEmail')?.value.trim();

      const password =
        document.getElementById('signupPassword')?.value;

      const role =
        document.getElementById('signupRole')?.value;

      if (signupMessage) {
        signupMessage.textContent = 'Creating your account...';
      }

      try {

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              role: role
            }
          }
        });

        if (error) throw error;

        if (data.user && !data.session) {

          if (signupMessage) {
            signupMessage.textContent =
              'Account created! Please check your email and confirm your account before logging in.';
          }

        } else {

          if (signupMessage) {
            signupMessage.textContent =
              'Your account has been created successfully!';
          }
        }

        signupForm.reset();

      } catch (error) {

        if (signupMessage) {
          signupMessage.textContent = error.message;
        }

        console.error('Signup error:', error);
      }
    });
  }


  // 10. LOG IN
  if (loginForm) {

    loginForm.addEventListener('submit', async event => {

      event.preventDefault();

      const email =
        document.getElementById('loginEmail')?.value.trim();

      const password =
        document.getElementById('loginPassword')?.value;

      if (loginMessage) {
        loginMessage.textContent = 'Signing you in...';
      }

      try {

        const { error } =
          await supabase.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;

        if (loginMessage) {
          loginMessage.textContent =
            'Welcome back! You are now signed in.';
        }

        loginForm.reset();

      } catch (error) {

        if (loginMessage) {
          loginMessage.textContent = error.message;
        }

        console.error('Login error:', error);
      }
    });
  }


  // 11. SIGN OUT
  signOutButton.addEventListener('click', async () => {

    signOutButton.disabled = true;
    signOutButton.textContent = 'Signing out...';

    try {

      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      if (loginMessage) {
        loginMessage.textContent = '';
      }

      if (signupMessage) {
        signupMessage.textContent = '';
      }

    } catch (error) {

      console.error('Sign out error:', error);
      alert('Unable to sign out. Please try again.');

    } finally {

      signOutButton.disabled = false;
      signOutButton.textContent = 'Sign out';
    }
  });


  // 12. CHECK EXISTING LOGIN SESSION
  supabase.auth.onAuthStateChange((_event, session) => {
    updateAccountUI(session?.user || null);
  });

  try {

    const { data, error } = await supabase.auth.getSession();

    if (error) throw error;

    updateAccountUI(data.session?.user || null);

  } catch (error) {

    console.error('Could not check login session:', error);
  }

})();
