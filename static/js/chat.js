/**
 * chat.js — Chat app logic.
 * Manages conversations and messages using authFetch from auth.js.
 */

let currentConversationId = null;

// ── DOM refs ─────────────────────────────────────────────────
const conversationList = document.getElementById('conversation-list');
const messagesContainer = document.getElementById('messages');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const newChatBtn = document.getElementById('new-chat-btn');
const logoutBtn = document.getElementById('logout-btn');
const userEmail = document.getElementById('user-email');
const emptyState = document.getElementById('empty-state');
const chatArea = document.getElementById('chat-area');

// ── Init ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    const user = await checkAuth();
    if (!user) return;

    userEmail.textContent = user.email;

    await loadConversations();

    newChatBtn.addEventListener('click', createConversation);
    logoutBtn.addEventListener('click', logout);
    sendBtn.addEventListener('click', sendMessage);

    messageInput.addEventListener('input', () => {
        sendBtn.disabled = !messageInput.value.trim();
        // Auto-resize textarea
        messageInput.style.height = 'auto';
        messageInput.style.height = Math.min(messageInput.scrollHeight, 160) + 'px';
    });

    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (messageInput.value.trim()) sendMessage();
        }
    });
});

// ── Conversations ────────────────────────────────────────────
async function loadConversations() {
    const res = await authFetch('/api/conversations');
    if (!res || !res.ok) return;

    const conversations = await res.json();
    renderConversationList(conversations);
}

function renderConversationList(conversations) {
    conversationList.innerHTML = '';
    conversations.forEach((conv) => {
        const item = document.createElement('div');
        item.className = 'conversation-item' +
            (conv.id === currentConversationId ? ' active' : '');
        item.innerHTML = `
            <span class="conversation-title">${escapeHtml(conv.title)}</span>
            <button class="conversation-delete" title="Delete">✕</button>
        `;
        item.querySelector('.conversation-title').addEventListener('click', () => {
            selectConversation(conv.id);
        });
        item.querySelector('.conversation-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteConversation(conv.id);
        });
        conversationList.appendChild(item);
    });
}

async function createConversation() {
    const res = await authFetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New Chat' }),
    });
    if (!res || !res.ok) return;

    const conv = await res.json();
    currentConversationId = conv.id;
    await loadConversations();
    showChatArea();
    messagesContainer.innerHTML = '';
    messageInput.focus();
}

async function selectConversation(id) {
    currentConversationId = id;
    showChatArea();
    await loadConversations(); // re-render active state
    await loadMessages(id);
    messageInput.focus();
}

async function deleteConversation(id) {
    const res = await authFetch(`/api/conversations/${id}`, { method: 'DELETE' });
    if (!res) return;

    if (currentConversationId === id) {
        currentConversationId = null;
        showEmptyState();
    }
    await loadConversations();
}

// ── Messages ─────────────────────────────────────────────────
async function loadMessages(conversationId) {
    const res = await authFetch(`/api/conversations/${conversationId}/messages`);
    if (!res || !res.ok) return;

    const messages = await res.json();
    renderMessages(messages);
}

function renderMessages(messages) {
    messagesContainer.innerHTML = '';
    messages.forEach((msg) => appendMessage(msg.role, msg.content));
    scrollToBottom();
}

function appendMessage(role, content) {
    const div = document.createElement('div');
    div.className = `message ${role}`;
    div.innerHTML = `
        <div class="message-role">${role === 'user' ? 'You' : 'Assistant'}</div>
        <div class="message-content">${escapeHtml(content)}</div>
    `;
    messagesContainer.appendChild(div);
    scrollToBottom();
}

function showTypingIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator';
    indicator.id = 'typing-indicator';
    indicator.innerHTML = '<span></span><span></span><span></span>';
    messagesContainer.appendChild(indicator);
    scrollToBottom();
}

function removeTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) indicator.remove();
}

async function sendMessage() {
    const content = messageInput.value.trim();
    if (!content || !currentConversationId) return;

    // Clear input
    messageInput.value = '';
    messageInput.style.height = 'auto';
    sendBtn.disabled = true;

    // Show user message immediately
    appendMessage('user', content);
    showTypingIndicator();

    const res = await authFetch(`/api/conversations/${currentConversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
    });

    removeTypingIndicator();

    if (!res || !res.ok) {
        appendMessage('assistant', '⚠️ Failed to get response. Please try again.');
        return;
    }

    const assistantMsg = await res.json();
    appendMessage('assistant', assistantMsg.content);

    // Refresh conversation list (title may have updated)
    await loadConversations();
}

// ── UI Helpers ───────────────────────────────────────────────
function showChatArea() {
    emptyState.style.display = 'none';
    chatArea.style.display = 'flex';
}

function showEmptyState() {
    emptyState.style.display = 'flex';
    chatArea.style.display = 'none';
}

function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
