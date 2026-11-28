
/* ==========================================
   BAGHI AI - MAIN JAVASCRIPT
   Gemini + Supabase Chat Integration
========================================== */

// ==========================================
// 1. HTML ELEMENTS
// ==========================================

const messageInput = document.getElementById("messageInput");
const chatForm = document.getElementById("chatForm");
const sendBtn = document.getElementById("sendBtn");

const welcomeScreen = document.getElementById("welcomeScreen");
const chatScreen = document.getElementById("chatScreen");
const messagesContainer = document.getElementById("messages");

const energyOrb = document.getElementById("energyOrb");
const chatHistory = document.getElementById("chatHistory");

const newChatBtn = document.getElementById("newChatBtn");
const menuBtn = document.getElementById("menuBtn");
const closeSidebar = document.getElementById("closeSidebar");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");


// ==========================================
// 2. APPLICATION STATE
// ==========================================

let conversations = [];
let activeConversationId = null;
let isThinking = false;
let currentUserId = null;


// ==========================================
// 3. GET CURRENT USER
// ==========================================

async function getCurrentUser() {

    const { data, error } =
        await supabaseClient.auth.getUser();

    if (error) {
        console.error("User Error:", error);
        return null;
    }

    return data.user;
}


// ==========================================
// 4. CREATE NEW CHAT
// ==========================================

function createNewChat() {

    const conversation = {
        id: "local-" + Date.now(),
        dbId: null,
        title: "New conversation",
        messages: []
    };

    conversations.unshift(conversation);

    activeConversationId = conversation.id;

    renderHistory();
    showWelcomeScreen();

    if (messagesContainer) {
        messagesContainer.innerHTML = "";
    }

    if (messageInput) {
        messageInput.value = "";
        messageInput.focus();
    }

    closeMobileSidebar();
}


// ==========================================
// 5. GET ACTIVE CONVERSATION
// ==========================================

function getActiveConversation() {

    return conversations.find(
        conversation =>
            conversation.id === activeConversationId
    );
}


// ==========================================
// 6. SHOW WELCOME SCREEN
// ==========================================

function showWelcomeScreen() {

    if (welcomeScreen) {
        welcomeScreen.classList.remove("hidden");
    }

    if (chatScreen) {
        chatScreen.classList.add("hidden");
    }
}


// ==========================================
// 7. SHOW CHAT SCREEN
// ==========================================

function showChatScreen() {

    if (welcomeScreen) {
        welcomeScreen.classList.add("hidden");
    }

    if (chatScreen) {
        chatScreen.classList.remove("hidden");
    }
}


// ==========================================
// 8. CREATE CONVERSATION IN SUPABASE
// ==========================================

async function ensureDatabaseConversation(conversation) {

    if (conversation.dbId) {
        return conversation.dbId;
    }

    const user = await getCurrentUser();

    if (!user) {
        throw new Error("Please login to save your chats.");
    }

    const { data, error } = await supabaseClient
        .from("conversations")
        .insert({
            user_id: user.id,
            title: conversation.title
        })
        .select("id")
        .single();

    if (error) {
        console.error("Conversation Save Error:", error);
        throw error;
    }

    conversation.dbId = data.id;

    console.log("Conversation Created:", data.id);

    return data.id;
}


// ==========================================
// 9. SAVE MESSAGE TO SUPABASE
// ==========================================

async function saveMessageToDatabase(conversation, message) {

    try {

        const conversationId =
            await ensureDatabaseConversation(conversation);

        const user = await getCurrentUser();

        if (!user) {
            throw new Error("User is not logged in.");
        }

        const { error } = await supabaseClient
            .from("messages")
            .insert({
                conversation_id: conversationId,
                user_id: user.id,
                role: message.sender === "assistant"
                    ? "model"
                    : "user",
                content: message.text
            });

        if (error) {
            throw error;
        }

        console.log("Message Saved Successfully!");

        // Update conversation activity time
        await supabaseClient
            .from("conversations")
            .update({
                updated_at: new Date().toISOString()
            })
            .eq("id", conversationId)
            .eq("user_id", user.id);

    } catch (error) {

        console.error("Message Save Error:", error);

    }
}


// ==========================================
// 10. ADD MESSAGE
// ==========================================

async function addMessage(text, sender) {

    const conversation = getActiveConversation();

    if (!conversation) return;

    const message = {
        text: text,
        sender: sender,
        time: new Date()
    };

    conversation.messages.push(message);

    if (sender === "user" && conversation.messages.length === 1) {

        conversation.title = text.length > 28
            ? text.substring(0, 28) + "..."
            : text;
    }

    renderMessages();
    renderHistory();

    // Automatically save in Supabase
    await saveMessageToDatabase(conversation, message);
}


// ==========================================
// 11. RENDER MESSAGES
// ==========================================

function renderMessages() {

    const conversation = getActiveConversation();

    if (!conversation || !messagesContainer) return;

    messagesContainer.innerHTML = "";

    conversation.messages.forEach(message => {

        const messageElement = document.createElement("div");

        messageElement.className =
            `message ${message.sender}`;

        const avatar = document.createElement("div");

        avatar.className = "message-avatar";

        avatar.textContent =
            message.sender === "user" ? "Y" : "B";

        const content = document.createElement("div");

        content.className = "message-content";

        const text = document.createElement("div");

        text.textContent = message.text;

        const time = document.createElement("span");

        time.className = "message-time";

        time.textContent = message.time.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });

        content.appendChild(text);
        content.appendChild(time);

        if (message.sender === "assistant") {

            messageElement.appendChild(avatar);
            messageElement.appendChild(content);

        } else {

            messageElement.appendChild(content);
            messageElement.appendChild(avatar);
        }

        messagesContainer.appendChild(messageElement);

    });
    scrollToBottom();

    messagesContainer.scrollTop =
        messagesContainer.scrollHeight;
}


// ==========================================
// 12. RENDER CHAT HISTORY
// ==========================================




function renderHistory() {

    if (!chatHistory) return;

    chatHistory.innerHTML = "";

    if (conversations.length === 0) {

        const empty = document.createElement("p");
        empty.className = "empty-history";
        empty.textContent = "Your chats will appear here.";

        chatHistory.appendChild(empty);
        return;
    }

    conversations.forEach(conversation => {

        const item = document.createElement("div");
        item.className = "history-item";

        if (conversation.id === activeConversationId) {
            item.classList.add("active");
        }

        const chatButton = document.createElement("button");
        chatButton.className = "history-chat-button";

        const symbol = document.createElement("span");
        symbol.className = "history-symbol";
        symbol.textContent = "✧";

        const title = document.createElement("span");
        title.className = "history-title";
        title.textContent = conversation.title;

        chatButton.appendChild(symbol);
        chatButton.appendChild(title);

        chatButton.addEventListener("click", async () => {
            await openConversation(conversation.id);
        });

        // ACTIONS CONTAINER
        const actions = document.createElement("div");
        actions.className = "history-actions";

        // RENAME BUTTON
        const renameButton = document.createElement("button");
        renameButton.className = "history-rename";
        renameButton.textContent = "✏️";
        renameButton.title = "Rename chat";

        renameButton.addEventListener("click", event => {
            event.stopPropagation();
            renameConversation(conversation.id);
        });

        // DELETE BUTTON
        const deleteButton = document.createElement("button");
        deleteButton.className = "history-delete";
        deleteButton.textContent = "🗑️";
        deleteButton.title = "Delete chat";

        deleteButton.addEventListener("click", event => {
            event.stopPropagation();
            deleteConversation(conversation.id);
        });

        actions.appendChild(renameButton);
        actions.appendChild(deleteButton);

        item.appendChild(chatButton);
        item.appendChild(actions);

        chatHistory.appendChild(item);

    });
}

async function deleteConversation(conversationId) {

    const conversation = conversations.find(
        chat => chat.id === conversationId
    );

    if (!conversation) return;

    const confirmDelete = confirm(
        `Are you sure you want to delete "${conversation.title}"? This action cannot be undone.`
    );

    if (!confirmDelete) return;

    const { error } = await supabaseClient
        .from("conversations")
        .delete()
        .eq("id", conversationId);

    if (error) {
        console.error("Delete error:", error);
        alert("Could not delete chat. Please try again.");
        return;
    }

    conversations = conversations.filter(
        chat => chat.id !== conversationId
    );

    // If the deleted chat was currently open
    if (activeConversationId === conversationId) {
        activeConversationId = null;

        messagesContainer.innerHTML = "";

        showWelcomeScreen();
    }

    renderHistory();

    console.log("Conversation deleted successfully.");

}


async function renameConversation(conversationId) {

    const conversation = conversations.find(
        chat => chat.id === conversationId
    );

    if (!conversation) return;

    const newTitle = prompt(
        "Enter new chat name:",
        conversation.title
    );

    if (newTitle === null) return;

    const cleanTitle = newTitle.trim();

    if (!cleanTitle) {
        alert("Chat name cannot be empty.");
        return;
    }

    if (cleanTitle === conversation.title) return;

    const { error } = await supabaseClient
        .from("conversations")
        .update({
            title: cleanTitle,
            updated_at: new Date().toISOString()
        })
        .eq("id", conversationId);

    if (error) {
        console.error("Rename error:", error);
        alert("Could not rename chat. Please try again.");
        return;
    }

    conversation.title = cleanTitle;

    renderHistory();

}

// ==========================================
// 13. LOAD MESSAGES FROM SUPABASE
// ==========================================

async function loadConversationMessages(conversation) {

    if (!conversation.dbId) return;

    const user = await getCurrentUser();

    if (!user) return;

    const { data, error } = await supabaseClient
        .from("messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", conversation.dbId)
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

    if (error) {

        console.error("Load Messages Error:", error);

        return;
    }

    conversation.messages = data.map(message => ({

        text: message.content,

        sender: message.role === "model"
            ? "assistant"
            : "user",

        time: new Date(message.created_at)

    }));

    console.log("Messages Loaded:", data.length);
}


// ==========================================
// 14. OPEN EXISTING CONVERSATION
// ==========================================

async function openConversation(id) {

    const conversation = conversations.find(
        item => item.id === id
    );

    if (!conversation) return;

    activeConversationId = id;

    renderHistory();
    showChatScreen();

    if (messagesContainer) {
        messagesContainer.innerHTML = "";
    }

    await loadConversationMessages(conversation);

    renderMessages();

    closeMobileSidebar();
}


// ==========================================
// 15. LOAD ALL USER CONVERSATIONS
// ==========================================

async function loadChatHistory() {

    try {

        const user = await getCurrentUser();

        if (!user) {

            currentUserId = null;

            conversations = [];

            activeConversationId = null;

            renderHistory();

            showWelcomeScreen();

            return;
        }

        currentUserId = user.id;

        console.log("Loading Chat History for:", user.id);

        const { data, error } = await supabaseClient
            .from("conversations")
            .select("id, title, created_at, updated_at")
            .eq("user_id", user.id)
            .order("updated_at", { ascending: false });

        if (error) {
            throw error;
        }

        conversations = data.map(item => ({

            id: item.id,

            dbId: item.id,

            title: item.title,

            messages: []

        }));

        console.log("Chat History Loaded:", conversations.length);

        if (conversations.length > 0) {

            await openConversation(conversations[0].id);

        } else {

            activeConversationId = null;

            renderHistory();

            showWelcomeScreen();
        }

    } catch (error) {

        console.error("Chat History Error:", error);

    }
}


// ==========================================
// 16. THINKING ANIMATION
// ==========================================




function showThinking() {
console.log("THINKING FUNCTION STARTED");
    isThinking = true;

    if (energyOrb) {
        energyOrb.classList.add("thinking");
    }

    if (sendBtn) {
        sendBtn.disabled = true;
    }

    const typing = document.createElement("div");

    typing.className = "message assistant";
    typing.id = "typingIndicator";

    const avatar = document.createElement("div");

    avatar.className = "message-avatar";
    avatar.textContent = "B";

    const content = document.createElement("div");

    content.className = "message-content";

    const status = document.createElement("div");

    status.className = "thinking-status";
    status.textContent = "BRAX AI is thinking";

    const dots = document.createElement("div");

    dots.className = "typing-dots";

    for (let i = 0; i < 3; i++) {

        const dot = document.createElement("span");

        dots.appendChild(dot);

    }

    const info = document.createElement("div");

    info.className = "thinking-info";
    info.textContent = "Preparing your response...";

    content.appendChild(status);
    content.appendChild(dots);
    content.appendChild(info);

    typing.appendChild(avatar);
    typing.appendChild(content);

    messagesContainer.appendChild(typing);
    scrollToBottom();
    console.log("ANIMATION ADDED:", typing);

    messagesContainer.scrollTop =
        messagesContainer.scrollHeight;
}


// ==========================================
// 17. HIDE THINKING ANIMATION
// ==========================================

function hideThinking() {

    isThinking = false;

    if (energyOrb) {
        energyOrb.classList.remove("thinking");
    }

    if (sendBtn) {
        sendBtn.disabled = false;
    }

    const typing = document.getElementById("typingIndicator");

    if (typing) {
        typing.remove();
    }
}


// ==========================================
// 18. SEND MESSAGE TO GEMINI
// ==========================================

async function sendMessage(text) {

    const cleanText = text.trim();

    if (!cleanText || isThinking) return;

    if (!activeConversationId) {
        createNewChat();
    }

    showChatScreen();

    const conversation = getActiveConversation();

    if (!conversation) return;

    // Prepare previous conversation history
    const history = conversation.messages.map(message => ({

        role: message.sender === "assistant"
            ? "model"
            : "user",

        text: message.text

    }));

    if (messageInput) {
        messageInput.value = "";
        messageInput.style.height = "auto";
    }

    showThinking();

   try {

    // Save and render user message first
    const saveUserMessage = addMessage(cleanText, "user");

    // Show thinking animation after rendering
    showThinking();

    // Wait for Supabase saving
    await saveUserMessage;

    // Send request to Gemini backend
        const response = await fetch(
            "http://localhost:3000/api/chat",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: cleanText,
                    history: history
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Something went wrong.");
        }

        if (!data.reply) {
            throw new Error("Gemini returned an empty response.");
        }

        // Save Gemini response
        await addMessage(data.reply, "assistant");

    } catch (error) {

        console.error("Chat Error:", error);

        await addMessage(
            "Sorry, I couldn't connect to BRAX AI right now. " +
            error.message +
            " Please try again.",
            "assistant"
        );

    } finally {

        hideThinking();

    }
}


// ==========================================
// 19. CHAT FORM SUBMISSION
// ==========================================

if (chatForm) {

    chatForm.addEventListener("submit", function(event) {

        event.preventDefault();

        sendMessage(messageInput.value);

    });
}


// ==========================================
// 20. ENTER KEY
// ==========================================

if (messageInput) {

    messageInput.addEventListener("keydown", function(event) {

        if (event.key === "Enter" && !event.shiftKey) {

            event.preventDefault();

            chatForm.requestSubmit();

        }

    });


    // Auto resize textarea
    messageInput.addEventListener("input", function() {

        this.style.height = "auto";

        this.style.height =
            Math.min(this.scrollHeight, 130) + "px";

    });
}
// ==========================================
// AUTO SCROLL TO LATEST MESSAGE
// ==========================================

function scrollToBottom() {
    const chatScreen = document.getElementById("chatScreen");

    chatScreen.scrollTo({
        top: chatScreen.scrollHeight,
        behavior: "smooth"
    });
}

// ==========================================
// 21. SUGGESTION CARDS
// ==========================================

document.querySelectorAll(".suggestion-card").forEach(card => {

    card.addEventListener("click", function() {

        const prompt = this.dataset.prompt;

        sendMessage(prompt);

    });

});


// ==========================================
// 22. NEW CHAT BUTTON
// ==========================================

if (newChatBtn) {

    newChatBtn.addEventListener("click", createNewChat);

}


// ==========================================
// 23. MOBILE SIDEBAR
// ==========================================

function openMobileSidebar() {

    if (sidebar) sidebar.classList.add("open");

    if (sidebarOverlay) sidebarOverlay.classList.add("show");

}

function closeMobileSidebar() {

    if (sidebar) sidebar.classList.remove("open");

    if (sidebarOverlay) sidebarOverlay.classList.remove("show");

}

if (menuBtn) {

    menuBtn.addEventListener("click", openMobileSidebar);

}

if (closeSidebar) {

    closeSidebar.addEventListener("click", closeMobileSidebar);

}

if (sidebarOverlay) {

    sidebarOverlay.addEventListener("click", closeMobileSidebar);

}


// ==========================================
// 24. SUPABASE AUTH STATE LISTENER
// ==========================================

supabaseClient.auth.onAuthStateChange((event, session) => {

    const newUserId = session?.user?.id || null;

    if (newUserId !== currentUserId) {

        currentUserId = newUserId;

        // Load the new user's own chat history
        setTimeout(() => {
            loadChatHistory();
        }, 0);

    }

});


// ==========================================
// 25. INITIAL APPLICATION SETUP
// ==========================================

async function initializeBaghiAI() {

    console.log("BRAX AI Chat System Starting...");

    await loadChatHistory();

    if (conversations.length === 0) {
        createNewChat();
    }

    console.log("BRAX AI Chat System Ready!");

}

initializeBaghiAI();

/* =================================
   VOICE CALL COMING SOON
================================= */

const voiceCallBtn = document.getElementById("voiceCallBtn");
const voiceModal = document.getElementById("voiceModal");
const voiceOverlay = document.getElementById("voiceOverlay");
const voiceCloseBtn = document.getElementById("voiceCloseBtn");

// Open Popup
if (voiceCallBtn && voiceModal) {
    voiceCallBtn.addEventListener("click", () => {
        voiceModal.classList.remove("hidden");
    });
}

// Close Popup Button
if (voiceCloseBtn && voiceModal) {
    voiceCloseBtn.addEventListener("click", () => {
        voiceModal.classList.add("hidden");
    });
}

// Close Popup by clicking outside
if (voiceOverlay && voiceModal) {
    voiceOverlay.addEventListener("click", () => {
        voiceModal.classList.add("hidden");
    });
}

// Close Popup with Escape key
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && voiceModal) {
        voiceModal.classList.add("hidden");
    }
});
