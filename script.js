
// 9jaTalent Supabase Authentication

let supabaseClient = null;

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");

const signupMessage = document.getElementById("signupMessage");
const loginMessage = document.getElementById("loginMessage");

const accountSection = document.getElementById("account");
const authContainer = accountSection.querySelector(".auth-container");
const mainNav = document.getElementById("mainNav");

const loginLink = document.querySelector(".login-link");
const joinLink = document.querySelector('a.button.button-small[href="#account"]');

// Create the welcome screen
const welcomeBox = document.createElement("div");
welcomeBox.id = "accountWelcome";
welcomeBox.style.cssText = `
  display: none;
  padding: 28px;
  margin: 20px 0;
  border-radius: 14px;
  background: #e5f5ef;
  color: #145b45;
`;

const welcomeHeading = document.createElement("h2");
const welcomeMessage = document.createElement("p");
const signOutButton = document.createElement("button");

signOutButton.type = "button";
signOutButton.textContent = "Sign out";
signOutButton.className = "button button-small";

welcomeBox.append(welcomeHeading, welcomeMessage, signOutButton);
accountSection.insertBefore(welcomeBox, authContainer);

// Create a header sign-out button
const headerSignOut = document.createElement("button");
headerSignOut.type = "button";
headerSignOut.textContent = "Sign out";
headerSignOut.className = "button button-small";
headerSignOut.style.display = "none";
mainNav.appendChild(headerSignOut);

// Display the correct interface
function updateAccountUI(user) {
  if (user) {
    const name = user.user_metadata?.full_name || "there";

    welcomeHeading.textContent = `Welcome to 9jaTalent, ${name}!`;
    welcomeMessage.textContent =
      "Your email is verified and you are signed in. Your journey starts here.";

    welcomeBox.style.display = "block";
    authContainer.style.display = "none";

    if (loginLink) {
      loginLink.style.display = "none";
    }

    if (joinLink) {
      joinLink.style.display = "none";
    }

    headerSignOut.style.display = "inline-block";

  } else {
    welcomeBox.style.display = "none";
    authContainer.style.display = "";

    if (loginLink) {
      loginLink.style.display = "";
      loginLink.textContent = "Log in";
    }

    if (joinLink) {
      joinLink.style.display = "";
    }

    headerSignOut.style.display = "none";
  }
}

// Sign out
async function signOutUser() {
  if (!supabaseClient) return;

  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert(error.message);
  }
}

signOutButton.addEventListener("click", signOutUser);
headerSignOut.addEventListener("click", signOutUser);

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

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      loginMessage.textContent = error.message;
      return;
    }

    updateAccountUI(data.user);
    loginMessage.textContent = "";

  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

// Connect to Supabase and restore existing sessions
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

    const { data, error } = await supabaseClient.auth.getSession();

    if (error) throw error;

    updateAccountUI(data.session?.user || null);

    supabaseClient.auth.onAuthStateChange((event, session) => {
      updateAccountUI(session?.user || null);
    });

    signupMessage.textContent = "Connection ready.";

  } catch (error) {
    console.error("Supabase authentication error:", error);

    signupMessage.textContent =
      "Unable to connect. Check your internet connection and refresh.";

    loginMessage.textContent =
      "Unable to connect. Please refresh the page.";
  }
})();
