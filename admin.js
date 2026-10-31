document.addEventListener("DOMContentLoaded", function () {
    let csrfToken = "";
    const loginPanel = document.getElementById("loginPanel");
    const dashboard = document.getElementById("dashboard");
    const loginForm = document.getElementById("loginForm");
    const loginStatus = document.getElementById("loginStatus");
    const adminPassword = document.getElementById("adminPassword");
    const toggleAdminPassword = document.getElementById("toggleAdminPassword");
    const logoutButton = document.getElementById("logoutButton");
    const eventForm = document.getElementById("eventForm");
    const eventStatus = document.getElementById("eventStatus");
    const eventList = document.getElementById("eventList");
    const eventCount = document.getElementById("eventCount");
    const eventTitle = document.getElementById("eventTitle");
    const youtubeVideoList = document.getElementById("youtubeVideoList");
    const videoStatus = document.getElementById("videoStatus");
    const refreshVideosButton = document.getElementById("refreshVideosButton");
    const contentForm = document.getElementById("contentForm");
    const contentFields = document.getElementById("contentFields");
    const contentStatus = document.getElementById("contentStatus");
    const saveContentButton = document.getElementById("saveContentButton");

    async function api(path, options) {
        const requestOptions = options || {};
        const headers = new Headers(requestOptions.headers || {});
        if (requestOptions.body) {
            headers.set("Content-Type", "application/json");
        }
        if (csrfToken && ["POST", "PUT", "PATCH", "DELETE"].includes((requestOptions.method || "GET").toUpperCase())) {
            headers.set("X-CSRF-Token", csrfToken);
        }

        const response = await fetch(path, {
            ...requestOptions,
            headers,
            credentials: "same-origin"
        });
        const data = await response.json().catch(function () { return {}; });
        if (!response.ok) {
            throw new Error(data.error || `Request failed (${response.status})`);
        }
        return data;
    }

    function showDashboard(isAuthenticated) {
        loginPanel.hidden = isAuthenticated;
        dashboard.hidden = !isAuthenticated;
        logoutButton.hidden = !isAuthenticated;
        if (isAuthenticated) {
            refreshDashboard();
        }
    }

    function createText(tagName, className, text) {
        const element = document.createElement(tagName);
        if (className) {
            element.className = className;
        }
        element.textContent = text;
        return element;
    }

    function clearEventForm() {
        eventForm.reset();
        document.getElementById("eventId").value = "";
        document.getElementById("eventEditorTitle").textContent = "Add an event";
        document.getElementById("saveEventButton").textContent = "Publish event";
        eventStatus.textContent = "";
    }

    function beginEdit(event) {
        document.getElementById("eventId").value = event.id;
        document.getElementById("eventTitle").value = event.title;
        document.getElementById("eventCategory").value = event.category;
        document.getElementById("eventDate").value = event.date;
        document.getElementById("eventTime").value = event.time;
        document.getElementById("eventLocation").value = event.location;
        document.getElementById("eventDescription").value = event.description;
        document.getElementById("eventEditorTitle").textContent = "Edit event";
        document.getElementById("saveEventButton").textContent = "Save changes";
        eventStatus.textContent = "Editing this event";
        eventTitle.focus();
    }

    async function deleteEvent(event) {
        if (!window.confirm(`Delete “${event.title}”?`)) {
            return;
        }
        try {
            await api(`/api/admin/events/${encodeURIComponent(event.id)}`, { method: "DELETE" });
            eventStatus.textContent = "Event deleted.";
            await loadEvents();
        } catch (error) {
            eventStatus.textContent = error.message;
        }
    }

    async function loadEvents() {
        const data = await api("/api/admin/events");
        eventList.replaceChildren();
        eventCount.textContent = String(data.events.length);

        if (!data.events.length) {
            eventList.append(createText("p", "admin-empty", "No events yet. Add your first event using the form."));
            return;
        }

        data.events.forEach(function (event) {
            const item = document.createElement("article");
            item.className = "admin-list-item";
            const copy = document.createElement("div");
            copy.append(createText("p", "admin-list-meta", `${event.category} · ${event.date} · ${event.time}`));
            copy.append(createText("h3", "", event.title));
            copy.append(createText("p", "admin-list-description", event.description));
            copy.append(createText("p", "admin-list-meta", event.location));

            const actions = document.createElement("div");
            actions.className = "admin-item-actions";
            const editButton = createText("button", "admin-text-button", "Edit");
            editButton.type = "button";
            editButton.addEventListener("click", function () { beginEdit(event); });
            const deleteButton = createText("button", "admin-text-button admin-danger", "Delete");
            deleteButton.type = "button";
            deleteButton.addEventListener("click", function () { deleteEvent(event); });
            actions.append(editButton, deleteButton);
            item.append(copy, actions);
            eventList.append(item);
        });
    }

    async function loadContent() {
        const data = await api("/api/admin/content");
        contentFields.replaceChildren();
        let currentGroup = "";

        data.fields.forEach(function (field) {
            if (field.group !== currentGroup) {
                currentGroup = field.group;
                contentFields.append(createText("h3", "admin-content-group", currentGroup));
            }
            const formGroup = document.createElement("div");
            formGroup.className = "form-group";
            const fieldId = `siteContent-${field.key}`;
            const label = createText("label", "", field.label);
            label.htmlFor = fieldId;
            const textarea = document.createElement("textarea");
            textarea.id = fieldId;
            textarea.name = field.key;
            textarea.rows = 3;
            textarea.maxLength = 5000;
            textarea.value = field.value;
            formGroup.append(label, textarea);
            contentFields.append(formGroup);
        });
    }

    async function loadVideos() {
        videoStatus.textContent = "Checking channel…";
        const data = await api("/api/youtube/videos?limit=6");
        youtubeVideoList.replaceChildren();
        data.videos.forEach(function (video) {
            const link = document.createElement("a");
            link.className = "admin-video-item";
            link.href = video.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.append(createText("span", "admin-video-play", "▶"));
            const details = document.createElement("span");
            details.append(createText("strong", "", video.title));
            details.append(createText("small", "", video.publishedAt ? new Date(video.publishedAt).toLocaleDateString() : "YouTube upload"));
            link.append(details);
            youtubeVideoList.append(link);
        });
        videoStatus.textContent = `${data.videos.length} recent videos · feed checks every 5 minutes`;
        if (!data.videos.length) {
            youtubeVideoList.append(createText("p", "admin-empty", "No public videos were returned by the channel feed."));
        }
    }

    async function refreshDashboard() {
        const results = await Promise.allSettled([loadEvents(), loadVideos(), loadContent()]);
        if (results[0].status === "rejected") {
            eventStatus.textContent = results[0].reason.message;
        }
        if (results[1].status === "rejected") {
            videoStatus.textContent = results[1].reason.message;
        }
        if (results[2].status === "rejected") {
            contentStatus.textContent = results[2].reason.message;
        }
    }

    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        loginStatus.textContent = "Signing in…";
        const formData = new FormData(loginForm);
        try {
            const data = await api("/api/admin/login", {
                method: "POST",
                body: JSON.stringify({
                    username: formData.get("username"),
                    password: formData.get("password")
                })
            });
            csrfToken = data.csrfToken || "";
            loginStatus.textContent = "";
            adminPassword.value = "";
            adminPassword.type = "password";
            toggleAdminPassword.textContent = "Show";
            toggleAdminPassword.setAttribute("aria-label", "Show password");
            toggleAdminPassword.setAttribute("aria-pressed", "false");
            showDashboard(true);
        } catch (error) {
            loginStatus.textContent = error.message;
        }
    });

    eventForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const formData = new FormData(eventForm);
        const payload = Object.fromEntries(formData.entries());
        const eventId = payload.id;
        delete payload.id;
        const path = eventId ? `/api/admin/events/${encodeURIComponent(eventId)}` : "/api/admin/events";

        try {
            await api(path, {
                method: eventId ? "PUT" : "POST",
                body: JSON.stringify(payload)
            });
            clearEventForm();
            eventStatus.textContent = eventId ? "Event updated." : "Event published.";
            await loadEvents();
        } catch (error) {
            eventStatus.textContent = error.message;
        }
    });

    contentForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        saveContentButton.disabled = true;
        contentStatus.textContent = "Saving website content…";
        const content = Object.fromEntries(new FormData(contentForm).entries());
        try {
            await api("/api/admin/content", {
                method: "PUT",
                body: JSON.stringify({ content })
            });
            contentStatus.textContent = "Website content saved.";
        } catch (error) {
            contentStatus.textContent = error.message;
        } finally {
            saveContentButton.disabled = false;
        }
    });

    document.getElementById("clearEventButton").addEventListener("click", clearEventForm);
    refreshVideosButton.addEventListener("click", async function () {
        refreshVideosButton.disabled = true;
        try {
            await api("/api/youtube/videos?refresh=1");
            await loadVideos();
        } catch (error) {
            videoStatus.textContent = error.message;
        } finally {
            refreshVideosButton.disabled = false;
        }
    });

    logoutButton.addEventListener("click", async function () {
        await api("/api/admin/logout", { method: "POST" }).catch(function () {});
        csrfToken = "";
        showDashboard(false);
    });

    toggleAdminPassword.addEventListener("click", function () {
        const isVisible = adminPassword.type === "text";
        adminPassword.type = isVisible ? "password" : "text";
        toggleAdminPassword.textContent = isVisible ? "Show" : "Hide";
        toggleAdminPassword.setAttribute("aria-pressed", String(!isVisible));
        toggleAdminPassword.setAttribute("aria-label", isVisible ? "Show password" : "Hide password");
    });

    api("/api/admin/session")
        .then(function (data) {
            csrfToken = data.csrfToken || "";
            showDashboard(data.authenticated);
        })
        .catch(function () { showDashboard(false); });
});
