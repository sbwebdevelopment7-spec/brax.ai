
/* =========================================
   BAGHI AI - AUTHENTICATION SYSTEM
   Supabase Login / Signup / Logout
========================================= */

(function () {
    "use strict";

    // HTML Elements
    const authModal = document.getElementById("authModal");
    const authOpenBtn = document.getElementById("authOpenBtn");
    const authCloseBtn = document.getElementById("authCloseBtn");
    const authOverlay = document.getElementById("authOverlay");

    const authForm = document.getElementById("authForm");
    const authTitle = document.getElementById("authTitle");
    const authSubtitle = document.getElementById("authSubtitle");

    const authName = document.getElementById("authName");
    const nameField = document.getElementById("nameField");

    const authEmail = document.getElementById("authEmail");
    const authPassword = document.getElementById("authPassword");

    const authMessage = document.getElementById("authMessage");
    const authSubmitBtn = document.getElementById("authSubmitBtn");

    const authSwitchText = document.getElementById("authSwitchText");
    const authSwitchBtn = document.getElementById("authSwitchBtn");

    const topbarAvatar = document.getElementById("topbarAvatar");

    // Check Supabase
    if (typeof supabaseClient === "undefined") {
        console.error("Supabase client not found!");
        return;
    }

    // Authentication State
    let isSignup = false;
    let currentUser = null;

    // Show Message
    function showMessage(message, type = "error") {
        authMessage.textContent = message;
        authMessage.style.color =
            type === "success" ? "#4ade80" : "#ff7777";
    }

    // Clear Message
    function clearMessage() {
        authMessage.textContent = "";
    }

    // Open Modal
    function openModal() {
        authModal.classList.remove("hidden");
        clearMessage();
    }

    // Close Modal
    function closeModal() {
        authModal.classList.add("hidden");
        authForm.reset();
        clearMessage();
    }

    // Switch Login / Signup
    function updateAuthMode() {
        clearMessage();

        if (isSignup) {
            authTitle.textContent = "Create Account";
            authSubtitle.textContent =
                "Create your Baghi AI account to save your conversations.";

            authSubmitBtn.textContent = "Create Account";

            nameField.classList.remove("hidden");
            authName.required = true;

            authPassword.autocomplete = "new-password";

            authSwitchText.textContent = "Already have an account?";
            authSwitchBtn.textContent = "Login";
        } else {
            authTitle.textContent = "Welcome Back";
            authSubtitle.textContent =
                "Login to continue your conversations.";

            authSubmitBtn.textContent = "Login";

            nameField.classList.add("hidden");
            authName.required = false;

            authPassword.autocomplete = "current-password";

            authSwitchText.textContent = "Don't have an account?";
            authSwitchBtn.textContent = "Create Account";
        }
    }

    // Update User Interface
    function updateUserUI(user) {
        currentUser = user;

        if (user) {
            const fullName =
                user.user_metadata?.full_name ||
                user.email?.split("@")[0] ||
                "User";

            authOpenBtn.textContent = "Logout";

            topbarAvatar.textContent =
                fullName.charAt(0).toUpperCase();

            topbarAvatar.title =
                fullName + " - Click to logout";

        } else {
            authOpenBtn.textContent = "Login / Signup";
            topbarAvatar.textContent = "B";
            topbarAvatar.title = "Baghi AI";
        }
    }

    // Login / Signup Button
    authOpenBtn.addEventListener("click", async function () {
        if (currentUser) {
            const confirmLogout = confirm(
                "Are you sure you want to logout?"
            );

            if (!confirmLogout) return;

            const { error } = await supabaseClient.auth.signOut();

            if (error) {
                alert(error.message);
            } else {
                alert("You have logged out successfully.");
            }

        } else {
            isSignup = false;
            updateAuthMode();
            openModal();
        }
    });

    // Close Modal
    authCloseBtn.addEventListener("click", closeModal);
    authOverlay.addEventListener("click", closeModal);

    // Switch Mode
    authSwitchBtn.addEventListener("click", function () {
        isSignup = !isSignup;
        authForm.reset();
        updateAuthMode();
    });

    // Form Submit
    authForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        clearMessage();

        const email = authEmail.value.trim();
        const password = authPassword.value;
        const fullName = authName.value.trim();

        authSubmitBtn.disabled = true;
        authSubmitBtn.textContent = "Please wait...";

        try {

            if (isSignup) {

                if (!fullName) {
                    throw new Error("Please enter your full name.");
                }

                const { data, error } =
                    await supabaseClient.auth.signUp({
                        email: email,
                        password: password,
                        options: {
                            data: {
                                full_name: fullName
                            }
                        }
                    });

                if (error) throw error;

                if (data.session) {
                    showMessage(
                        "Account created successfully!",
                        "success"
                    );

                    updateUserUI(data.user);

                    setTimeout(closeModal, 1000);

                } else {
                    showMessage(
                        "Account created! Please check your email to verify your account.",
                        "success"
                    );
                }

            } else {

                const { data, error } =
                    await supabaseClient.auth.signInWithPassword({
                        email: email,
                        password: password
                    });

                if (error) throw error;

                showMessage("Login successful!", "success");

                updateUserUI(data.user);

                setTimeout(closeModal, 800);
            }

        } catch (error) {

            console.error("Authentication error:", error);

            showMessage(
                error.message || "Something went wrong."
            );

        } finally {

            authSubmitBtn.disabled = false;

            authSubmitBtn.textContent =
                isSignup ? "Create Account" : "Login";
        }
    });

    // Check Existing Login Session
    async function checkSession() {
        const { data, error } =
            await supabaseClient.auth.getSession();

        if (error) {
            console.error("Session error:", error.message);
            return;
        }

        updateUserUI(data.session?.user || null);
    }

    // Listen for Login / Logout Changes
    supabaseClient.auth.onAuthStateChange(
        function (event, session) {
            updateUserUI(session?.user || null);
        }
    );

    // Initialize
    updateAuthMode();
    checkSession();

    console.log("Baghi AI Authentication System Ready!");

})();

async function testSupabaseAuth() {
    console.log("Testing Supabase Auth...");

    const { data, error } =
        await supabaseClient.auth.getSession();

    if (error) {
        console.error("AUTH TEST FAILED:", error);
    } else {
        console.log("AUTH TEST SUCCESS:", data);
    }
}

testSupabaseAuth();
