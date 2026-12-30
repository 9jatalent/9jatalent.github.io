
// 9jaTalent Supabase Authentication

let supabaseClient = null;

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");

const signupMessage = document.getElementById("signupMessage");
const loginMessage = document.getElementById("loginMessage");

// Registration
signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabaseClient) {
    signupMessage.textContent = "Connection unavailable. Please refresh and try again.";
    return;
  }

  signupMessage.textContent = "Creating your account...";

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
});

// Login
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!supabaseClient) {
    loginMessage.textContent = "Connection unavailable. Please refresh and try again.";
    return;
  }

  loginMessage.textContent = "Signing in...";

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  loginMessage.textContent = error
    ? error.message
    : "Welcome back! You are now signed in.";
});

// Connect to Supabase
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

    signupMessage.textContent = "Connection ready.";
  } catch (error) {
    console.error("Supabase connection failed:", error);

    signupMessage.textContent =
      "Unable to connect. Check your internet connection and refresh the page.";

    loginMessage.textContent =
      "Unable to connect. Please refresh the page.";
  }
})();
