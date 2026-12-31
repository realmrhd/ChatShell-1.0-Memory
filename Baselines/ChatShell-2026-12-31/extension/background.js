// ==========================================
// ChatShell Extension - Background Bridge
// Version 1.0.0 - Project Summary Memory
// ==========================================

"use strict";
const CHAT_SHELL_URL = "http://127.0.0.1:8765";
const ALLOWED_PATHS = new Set([
    "/run",
    "/status",
    "/output",
    "/history",
    "/cancel",
    "/memory",
    "/memory/full", "/memory/report",
    "/memory/save",
    "/memory/knowledge/add",
    "/memory/knowledge/read",
    "/memory/knowledge/backups",
    "/memory/knowledge/backup",
    "/memory/knowledge/restore",
    "/memory/knowledge/clear",
    "/memory/event",
    "/memory/search",
    "/archive/list",
    "/archive/get",
    "/uivision/start",
    "/archive/save"
]);

const ALLOWED_METHODS = new Set(["GET", "POST"]);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.type !== "CHAT_SHELL_API") {
        return false;
    }

    (async () => {
        try {
            const token = String(message.token || "").trim();

            if (!token) {
                throw new Error("ChatShell token is missing.");
            }

            const path = String(message.path || "");

            if (!ALLOWED_PATHS.has(path)) {
                throw new Error("Unsupported ChatShell endpoint.");
            }

            const method = String(message.method || "GET").toUpperCase();

            if (!ALLOWED_METHODS.has(method)) {
                throw new Error("Unsupported HTTP method.");
            }

            const options = {
                method,
                headers: {
                    "X-ChatShell-Token": token,
                    "Content-Type": "application/json"
                },
                cache: "no-store"
            };

            if (method === "POST") {
                options.body = JSON.stringify(message.body || {});
            }

            const response = await fetch(
                CHAT_SHELL_URL + path,
                options
            );

            let data;

            try {
                data = await response.json();
            } catch (_) {
                data = {
                    error: "Invalid response from ChatShell."
                };
            }

            if (!response.ok) {
                throw new Error(
                    data.error || ("ChatShell HTTP error: " + response.status)
                );
            }

            sendResponse({
                ok: true,
                data
            });

        } catch (error) {
            sendResponse({
                ok: false,
                error: String(error.message || error)
            });
        }
    })();

    return true;
});

