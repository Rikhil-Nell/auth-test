/**
 * auth.js — Auth state management.
 * Checks /auth/me on page load and handles 401 → refresh → retry.
 */

async function authFetch(url, options = {}) {
    let res = await fetch(url, { ...options, credentials: 'same-origin' });

    // If 401, try refreshing the token
    if (res.status === 401) {
        const refreshRes = await fetch('/auth/refresh', {
            method: 'POST',
            credentials: 'same-origin',
        });

        if (refreshRes.ok) {
            // Retry the original request with the new token
            res = await fetch(url, { ...options, credentials: 'same-origin' });
        } else {
            // Refresh failed — redirect to login
            window.location.href = '/';
            return null;
        }
    }

    return res;
}

async function checkAuth() {
    const res = await authFetch('/auth/me');
    if (!res || !res.ok) {
        window.location.href = '/';
        return null;
    }
    return await res.json();
}

async function logout() {
    await fetch('/auth/logout', { method: 'POST', credentials: 'same-origin' });
    window.location.href = '/';
}
