document.addEventListener("DOMContentLoaded", function () {
    function encodeMailAddress(email) {
        const contactEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
            ? email
            : "info@peacefaithtabernacle.org";
        return encodeURIComponent(contactEmail).replace(/%40/gi, "@");
    }

    function openEmailDraft(subject, fields, status, confirmation) {
        const body = fields.map(function ([label, value]) {
            return `${label}: ${value || "Not provided"}`;
        }).join("\n\n");
        const emailElement = document.querySelector('[data-site-content="contact.email"]');
        const savedEmail = emailElement ? emailElement.textContent.trim() : "";

        if (status) {
            status.textContent = confirmation;
        }

        const encodedEmail = encodeMailAddress(savedEmail);
        window.location.href = `mailto:${encodedEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    function createIcon(shapes) {
        const namespace = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(namespace, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        shapes.forEach(function (shape) {
            const element = document.createElementNS(namespace, shape.tag);
            Object.entries(shape.attributes).forEach(function ([name, value]) {
                element.setAttribute(name, value);
            });
            svg.append(element);
        });
        return svg;
    }

    function createEventCard(event) {
        const article = document.createElement("article");
        article.className = "event-card";

        const [year, month, day] = event.date.split("-").map(Number);
        const localDate = new Date(year, month - 1, day);
        const dateBlock = document.createElement("div");
        dateBlock.className = "event-date";
        const monthLabel = document.createElement("span");
        monthLabel.className = "event-month";
        monthLabel.textContent = new Intl.DateTimeFormat("en", { month: "short" }).format(localDate);
        const dayLabel = document.createElement("span");
        dayLabel.className = "event-day";
        dayLabel.textContent = String(day).padStart(2, "0");
        dateBlock.append(monthLabel, dayLabel);

        const details = document.createElement("div");
        details.className = "event-details";
        const category = document.createElement("p");
        category.className = "event-category";
        category.textContent = event.category;
        const title = document.createElement("h3");
        title.textContent = event.title;
        const description = document.createElement("p");
        description.textContent = event.description;

        const metadata = document.createElement("div");
        metadata.className = "event-info";
        const time = document.createElement("span");
        time.append(createIcon([
            { tag: "circle", attributes: { cx: "12", cy: "12", r: "9" } },
            { tag: "path", attributes: { d: "M12 7v5l3 2" } }
        ]), document.createTextNode(event.time));
        const location = document.createElement("span");
        location.append(createIcon([
            { tag: "path", attributes: { d: "M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z" } },
            { tag: "circle", attributes: { cx: "12", cy: "10", r: "2" } }
        ]), document.createTextNode(event.location));
        metadata.append(time, location);
        details.append(category, title, description, metadata);
        article.append(dateBlock, details);
        return article;
    }

    async function loadSiteContent() {
        try {
            const response = await fetch("/api/content");
            if (!response.ok) {
                throw new Error(`Content request failed (${response.status})`);
            }
            const data = await response.json();
            if (!data.content || typeof data.content !== "object") {
                throw new Error("The content response was invalid.");
            }

            document.querySelectorAll("[data-site-content]").forEach(function (element) {
                const key = element.dataset.siteContent;
                if (Object.prototype.hasOwnProperty.call(data.content, key)) {
                    element.textContent = data.content[key];
                }
            });
            const encodedEmail = encodeMailAddress(data.content["contact.email"]);
            document.querySelectorAll("[data-site-email-link]").forEach(function (link) {
                link.href = `mailto:${encodedEmail}`;
            });
        } catch (error) {
            console.warn("Website content updates are unavailable; showing the saved page content.", error);
        }
    }

    async function loadPublicEvents() {
        const containers = Array.from(document.querySelectorAll("[data-events-feed]"));
        if (!containers.length) {
            return;
        }

        try {
            const response = await fetch("/api/events");
            if (!response.ok) {
                throw new Error(`Events request failed (${response.status})`);
            }
            const data = await response.json();
            containers.forEach(function (container) {
                container.replaceChildren();
                if (!Array.isArray(data.events) || !data.events.length) {
                    const empty = document.createElement("p");
                    empty.className = "empty-state";
                    empty.textContent = "No upcoming events are scheduled right now. Please check back soon.";
                    container.append(empty);
                    return;
                }
                const limit = Number.parseInt(container.dataset.eventLimit || "50", 10);
                container.append(...data.events.slice(0, Math.max(1, limit)).map(createEventCard));
            });
        } catch (error) {
            containers.forEach(function (container) {
                const message = document.createElement("p");
                message.className = "empty-state";
                message.textContent = "Event updates are temporarily unavailable. Please check back soon.";
                container.replaceChildren(message);
            });
            console.warn("Event updates are unavailable; showing the saved page content.", error);
        }
    }

    function createVideoCard(video) {
        const article = document.createElement("article");
        article.className = "sermon-card";
        const frame = document.createElement("div");
        frame.className = "sermon-video-container";
        const iframe = document.createElement("iframe");
        iframe.src = video.embedUrl;
        iframe.title = video.title;
        iframe.loading = "lazy";
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.allowFullscreen = true;
        frame.append(iframe);

        const content = document.createElement("div");
        content.className = "sermon-content";
        const category = document.createElement("p");
        category.className = "sermon-category";
        category.textContent = "LATEST VIDEO";
        const title = document.createElement("h3");
        title.textContent = video.title;
        const published = document.createElement("p");
        published.textContent = video.publishedAt
            ? `Published ${new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(video.publishedAt))}`
            : "Published on YouTube";
        const watchLink = document.createElement("a");
        watchLink.className = "btn btn-muted";
        watchLink.href = video.url;
        watchLink.target = "_blank";
        watchLink.rel = "noopener noreferrer";
        watchLink.textContent = "Watch on YouTube";
        content.append(category, title, published, watchLink);
        article.append(frame, content);
        return article;
    }

    async function loadYoutubeVideos() {
        const containers = Array.from(document.querySelectorAll("[data-youtube-feed]"));
        if (!containers.length) {
            return;
        }

        try {
            const requestedLimit = Math.min(25, Math.max(12, ...containers.map(function (container) {
                return Number.parseInt(container.dataset.videoLimit || "12", 10);
            })));
            const response = await fetch(`/api/youtube/videos?limit=${requestedLimit}`);
            if (!response.ok) {
                throw new Error(`Video request failed (${response.status})`);
            }
            const data = await response.json();
            containers.forEach(function (container) {
                if (!Array.isArray(data.videos) || !data.videos.length) {
                    if (container.querySelector(".sermon-card")) {
                        return;
                    }
                    container.replaceChildren();
                    const empty = document.createElement("p");
                    empty.className = "empty-state";
                    empty.textContent = "No public videos are available right now.";
                    container.append(empty);
                    return;
                }
                container.replaceChildren();
                const limit = Number.parseInt(container.dataset.videoLimit || "12", 10);
                container.append(...data.videos.slice(0, Math.max(1, limit)).map(createVideoCard));
            });
        } catch (error) {
            containers.forEach(function (container) {
                if (container.querySelector(".sermon-card")) {
                    return;
                }
                const message = document.createElement("p");
                message.className = "empty-state";
                message.textContent = "Video updates are temporarily unavailable. Please visit our YouTube channel.";
                container.replaceChildren(message);
            });
            console.warn("YouTube updates are unavailable; showing the saved page content.", error);
        }
    }

    const menuButton = document.getElementById("menuButton");
    const navbar = document.getElementById("navbar");

    if (menuButton && navbar) {
        menuButton.addEventListener("click", function () {
            const isOpen = navbar.classList.toggle("active");
            menuButton.setAttribute("aria-expanded", String(isOpen));
        });

        navbar.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                navbar.classList.remove("active");
                menuButton.setAttribute("aria-expanded", "false");
            });
        });

        document.addEventListener("click", function (event) {
            if (!navbar.contains(event.target) && !menuButton.contains(event.target)) {
                navbar.classList.remove("active");
                menuButton.setAttribute("aria-expanded", "false");
            }
        });
    }

    const backToTop = document.getElementById("backToTop");

    if (backToTop) {
        window.addEventListener("scroll", function () {
            backToTop.classList.toggle("show", window.scrollY > 450);
        });

        backToTop.addEventListener("click", function () {
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        });
    }

    const contactForm = document.getElementById("contactForm");

    if (contactForm) {
        const contactStatus = document.getElementById("contactMessageStatus");

        contactForm.addEventListener("submit", function (event) {
            event.preventDefault();
            const formData = new FormData(contactForm);

            openEmailDraft("Church website contact message", [
                ["Name", formData.get("name")],
                ["Email", formData.get("email")],
                ["Phone", formData.get("phone")],
                ["Message", formData.get("message")]
            ], contactStatus, "Your email app should open with this message. Review and send it to contact the church; nothing has been sent yet.");
        });
    }

    loadSiteContent();
    loadPublicEvents();
    loadYoutubeVideos();
    if (document.querySelector("[data-youtube-feed]")) {
        window.setInterval(loadYoutubeVideos, 5 * 60 * 1000);
    }

});
