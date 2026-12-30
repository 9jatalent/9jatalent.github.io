
// 9jaTalent Supabase Authentication

let supabaseClient = null;

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");

const signupMessage = document.getElementById("signupMessage");
const loginMessage = document.getElementById("loginMessage");

const accountSection = document.getElementById("account");
const authContainer = accountSection.querySelector(".auth-container");

// Create welcome area
const welcomeBox = document.createElement("div");
welcomeBox.id = "accountWelcome";
welcomeBox.hidden = true;
welcomeBox.style.cssText =
  "padding:24px;margin:20px 0;border-radius:12px;background:#e5f5ef;color:#145b45;";

accountSection.insertBefore(welcomeBox, authContainer);

// Update the website when a user signs in or out
function updateAccountUI(user) {
  const loginLink = document.querySelector(".login-link");
  const joinLink = document.querySelector('a.button.button-small[href="#account"]');

  if (user) {
    const name = user.user_metadata?.full_name || "there";

    welcomeBox.replaceChildren();

    const heading = document.createElement("h2");
    heading.textContent = `Welcome to 9jaTalent, ${name}!`;

    const message = document.createElement("p");
    message.textContent =
      "Your email has been verified and you're signed in. Your journey starts here.";

    const logoutButton = document.createElement("button");
    logoutButton.textContent = "Log out";
    logoutButton.type = "button";

    logoutButton.addEventListener("click", async () => {
      const { error } = await supabaseClient.auth.signOut();

      if (error) {
        message.textContent = error.message;
      }
    });

    welcomeBox.append(heading, message, logoutButton);
    welcomeBox.hidden = false;
    authContainer.hidden = true;

    if (loginLink) {
      loginLink.textContent = "My account";
      loginLink.href = "#account";
    }

    if (joinLink) {
      joinLink.hidden = true;
    }
  } else {
    welcomeBox.hidden = true;
    authContainer.hidden = false;

    if (loginLink) {
      loginLink.textContent = "Log in";
      loginLink.href = "#account";
    }

    if (joinLink) {
      joinLink.hidden = false;
    }
  }
}

// Registration
signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabaseClient) {
    signupMessage.textContent = "Connection unavailable. Please refresh.";
    return;
  }

  signupMessage.textContent = "Creating your account...";

  try {
    const fullName = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const role = document.getElementById("signupRole").value;

    const { error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: role
        }
      }
    });

    signupMessage.textContent = error
      ? error.message
      : "Registration successful! Check your email to confirm your account.";
  } catch (error) {
    signupMessage.textContent = error.message;
  }
});

// Login
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabaseClient) {
    loginMessage.textContent = "Connection unavailable. Please refresh.";
    return;
  }

  loginMessage.textContent = "Signing in...";

  try {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const { error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    loginMessage.textContent = error
      ? error.message
      : "Welcome back!";
  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

// Connect to Supabase and restore the user's session
(async () => {
  try {
    const { createClient } = await import(
      "https://esm.sh/@supabase/supabase-js@2"
    );

    const SUPABASE_URL =
      "https://ocjswjkxybvcuawfohou.supabase.co";

    const SUPABASE_PUBLISHABLE_KEY =
      "sb_publishable_Rgwk9qw3sJC_e_L02tVHFQ_QZ3guQCw";

    supabaseClient = createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY
    );

    supabaseClient.auth.onAuthStateChange((event, session) => {
      updateAccountUI(session?.user || null);
    });

    const { data, error } = await supabaseClient.auth.getSession();

    if (error) throw error;

    updateAccountUI(data.session?.user || null);

    signupMessage.textContent = "Connection ready.";

  } catch (error) {
    console.error("Supabase connection failed:", error);

    signupMessage.textContent =
      "Unable to connect. Check your internet connection and refresh.";

    loginMessage.textContent =
      "Unable to connect. Please refresh the page.";
  }
})();
