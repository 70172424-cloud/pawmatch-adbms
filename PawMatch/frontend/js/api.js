async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem("token");

    let response;

    try {
        response = await fetch("/api" + endpoint, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(token ? {
                    Authorization: "Bearer " + token
                } : {}),
                ...options.headers
            }
        });

    } catch (error) {
        throw new Error(
            "Backend connection failed. Check Node.js server."
        );
    }

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
        throw new Error(
            "Invalid server response. Check API route and port."
        );
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}

function fetchPets(page = 1, type = "", limit = 9) {
    const params = new URLSearchParams({ page, limit });

    if (type) {
        params.set("type", type);
    }

    return apiRequest("/pets?" + params);
}

function fetchPetDetails(id) {
    return apiRequest("/pets/" + encodeURIComponent(id));
}

async function loadMyApplications() {
    const container =
        document.getElementById("myApplications") ||
        document.getElementById("applicationsList");

    if (!container) return;

    try {
        const applications = await apiRequest("/adoptions/mine");

        container.replaceChildren();

        if (!applications.length) {
            container.textContent = "No applications yet.";
            return;
        }

        applications.forEach(application => {
            const card = document.createElement("div");

            card.className = "card";
            card.style.padding = "25px";
            card.style.marginBottom = "20px";

            const title = document.createElement("h3");
            title.textContent = `Pet ID: ${application.petId}`;

            const reason = document.createElement("p");
            reason.textContent = `Reason: ${application.reason}`;

            const status = document.createElement("p");
            status.textContent = `Status: ${application.status}`;

            card.append(title, reason, status);
            container.appendChild(card);
        });

    } catch (error) {
        container.textContent = error.message;
    }
}

document.addEventListener("DOMContentLoaded", loadMyApplications);