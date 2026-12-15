function showMessage(id, message, success = false) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = message;
        element.style.color = success ? "green" : "red";
    }
}

function setupSignup() {
    const form = document.getElementById("signupForm");

    if (!form) return;

    form.addEventListener("submit", handleSignup);
}

async function handleSignup(event) {
    event.preventDefault();

    const user = {
        name: document.getElementById("signupName").value.trim(),
        email: document.getElementById("signupEmail").value.trim(),
        password: document.getElementById("signupPassword").value,
        phone: document.getElementById("signupPhone").value.trim()
    };

    try {
        const data = await apiRequest("/auth/signup", {
            method: "POST",
            body: JSON.stringify(user)
        });

        showMessage("signupMessage", data.message, true);

        alert("Account created successfully!");

        window.location.href = "login.html";

    } catch (error) {
        showMessage("signupMessage", error.message);
    }
}

function setupLogin() {
    const form = document.getElementById("loginForm");

    if (!form) return;

    form.addEventListener("submit", handleLogin);
}

async function handleLogin(event) {
    event.preventDefault();

    const user = {
        email: document.getElementById("loginEmail").value.trim(),
        password: document.getElementById("loginPassword").value
    };

    try {
        const data = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify(user)
        });

        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.role);
        localStorage.setItem("name", data.name);

        showMessage("loginMessage", "Login successful", true);

        if (data.role === "admin") {
            window.location.href = "dashboard.html";
        } else {
            window.location.href = "pets.html";
        }

    } catch (error) {
        showMessage("loginMessage", error.message);
    }
}

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("name");

    window.location.href = "login.html";
}

function addChatMessage(message, className) {
    const chat = document.getElementById("chatMessages");

    if (!chat) return;

    const div = document.createElement("div");

    div.className = className;
    div.textContent = message;

    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
}

async function sendChatMessage(event) {
    event.preventDefault();

    const input = document.getElementById("chatInput");
    const button = document.getElementById("chatSend");
    const message = input.value.trim();

    if (!message) return;

    addChatMessage(message, "user-message");

    input.value = "";
    button.disabled = true;
    button.textContent = "Thinking...";

    try {
        const data = await apiRequest("/ai/match", {
            method: "POST",
            body: JSON.stringify({ message })
        });

        addChatMessage(data.reply, "ai-message");

    } catch (error) {
        addChatMessage(error.message, "ai-message");

    } finally {
        button.disabled = false;
        button.textContent = "Send";
    }
}

function setupChatbot() {
    const form = document.getElementById("chatForm");

    if (form) {
        form.addEventListener("submit", sendChatMessage);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    setupSignup();
    setupLogin();
    setupChatbot();
});
function setDashboardValue(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value ?? 0;
    }
}

async function loadDashboard() {
    if (!document.getElementById("totalPets")) return;

    try {
        const report = await apiRequest("/reports");
        const applications = await apiRequest("/adoptions");

        setDashboardValue("totalPets", report.totalPets);
        setDashboardValue("totalApplications", report.totalApplications);
        setDashboardValue("totalAdoptions", report.totalAdoptions);

        renderCategoryReport(report.categories || []);
        renderAdminApplications(applications);

    } catch (error) {
        console.error("Dashboard Error:", error);
        alert("Dashboard Error: " + error.message);
    }
}

function renderCategoryReport(categories) {
    const container = document.getElementById("categoryReport");

    if (!container) return;

    container.replaceChildren();

    categories.forEach(category => {
        const row = document.createElement("div");

        row.style.padding = "15px";
        row.style.margin = "10px 0";
        row.style.background = "#e5eee3";
        row.style.borderRadius = "10px";

        row.textContent =
            `${category._id}: ${category.total} pets`;

        container.appendChild(row);
    });
}

function renderAdminApplications(applications) {
    const container = document.getElementById("adminApplications");

    if (!container) return;

    container.replaceChildren();

    applications.forEach(application => {
        const card = document.createElement("div");
        card.className = "card";

        const title = document.createElement("h3");
        title.textContent = `Pet ID: ${application.petId}`;

        const reason = document.createElement("p");
        reason.textContent = `Reason: ${application.reason}`;

        const status = document.createElement("p");
        status.textContent = `Status: ${application.status}`;

        card.append(title, reason, status);

        if (application.status === "Pending") {
            card.append(
                adoptionButton("Approve", application._id, "approve"),
                adoptionButton("Reject", application._id, "reject"),
                adoptionButton("Test Rollback", application._id, "approve", true)
            );
        }

        container.appendChild(card);
    });
}

function adoptionButton(label, id, action, rollback = false) {
    const button = document.createElement("button");

    button.className = "btn";
    button.textContent = label;
    button.style.margin = "5px";

    button.onclick = () => updateApplication(id, action, rollback);

    return button;
}

async function updateApplication(id, action, rollback = false) {
    try {
        const data = await apiRequest(
            `/adoptions/${id}/${action}`,
            {
                method: "PATCH",
                body: JSON.stringify({
                    testRollback: rollback
                })
            }
        );

        alert(data.message || "Application updated");

    } catch (error) {
        alert(error.message);
    }

    await loadDashboard();
}

document.addEventListener("DOMContentLoaded", loadDashboard);

async function testConcurrency() {
    const petId = Number(
        document.getElementById("testPetId").value
    );

    const output = document.getElementById("concurrencyResult");

    try {
        const applications = await apiRequest("/adoptions");

        const pending = applications.filter(
            a => a.petId === petId && a.status === "Pending"
        );

        if (pending.length < 2) {
            output.textContent = "Two pending applications required";
            return;
        }

        const results = await Promise.allSettled(
            pending.slice(0, 2).map(a =>
                apiRequest(`/adoptions/${a._id}/approve`, {
                    method: "PATCH",
                    body: JSON.stringify({})
                })
            )
        );

        const success = results.filter(
            r => r.status === "fulfilled"
        ).length;

        output.textContent =
            `Successful: ${success} | Failed: ${2 - success}`;

        await loadDashboard();

    } catch (error) {
        output.textContent = error.message;
    }
}

let petPage = 1;
let selectedPetType = "";
let petTotalPages = 1;

function getPetImage(pet) {
    const counts = {
        Cat: 6,
        Dog: 7,
        Rabbit: 6,
        Bird: 8
    };

    const count = counts[pet.type] || 1;
    const index = Math.floor((pet.petId - 1) / 4) % count + 1;

    return `images/${pet.type.toLowerCase()}${index}.jpg`;
}

async function loadPets() {
    const container =
        document.getElementById("petsGrid") ||
        document.getElementById("petGrid") ||
        document.getElementById("petsContainer") ||
        document.querySelector(".pets-grid") ||
        document.querySelector(".pet-grid");

    if (!container) return;

    try {
        const data = await fetchPets(
            petPage, selectedPetType, 9
        );

        petTotalPages = data.totalPages || 1;

        container.replaceChildren();

        data.pets.forEach(pet => {
            container.appendChild(createPetCard(pet));
        });

        const pageInfo = document.getElementById("pageInfo");

        if (pageInfo) {
            pageInfo.textContent = `Page ${petPage}`;
        }

    } catch (error) {
        container.textContent = error.message;
    }
}

function createPetCard(pet) {
    const card = document.createElement("div");
    card.className = "pet-card";

    const image = document.createElement("img");
    image.src = getPetImage(pet);
    image.alt = pet.name;

    const title = document.createElement("h3");
    title.textContent = pet.name;

    const details = document.createElement("p");
    details.textContent =
        `${pet.breed} | ${pet.age} years old`;

    const status = document.createElement("p");
    status.textContent = pet.availability;

    const link = document.createElement("a");
    link.className = "btn";
    link.textContent = "Meet " + pet.name;
    link.href = `pet-details.html?id=${pet.petId}`;

    card.append(image, title, details, status, link);

    return card;
}

function filterPets(type) {
    selectedPetType = type === "All" ? "" : type;
    petPage = 1;
    loadPets();
}

function nextPage() {
    if (petPage < petTotalPages) {
        petPage++;
        loadPets();
    }
}

function previousPage() {
    if (petPage > 1) {
        petPage--;
        loadPets();
    }
}

function prevPage() {
    previousPage();
}

document.addEventListener("DOMContentLoaded", () => {
    if (window.location.pathname.endsWith("pets.html")) {
        loadPets();
    }
});

async function loadPetDetails() {
    const container = document.getElementById("petDetails");

    if (!container) return;

    const id = new URLSearchParams(window.location.search).get("id");

    if (!id) {
        container.textContent = "Pet ID not found";
        return;
    }

    try {
        const pet = await fetchPetDetails(id);
        renderPetDetails(container, pet);

    } catch (error) {
        container.textContent = error.message;
    }
}

function renderPetDetails(container, pet) {
    container.replaceChildren();

    const image = document.createElement("img");
    image.src = getPetImage(pet);
    image.alt = pet.name;
    image.className = "detail-photo";

    const content = document.createElement("div");
    content.className = "detail-content";

    const heading = document.createElement("h1");
    heading.textContent = `Meet ${pet.name} ♡`;

    content.appendChild(heading);

    const fields = {
        "Pet ID": pet.petId,
        "Category": pet.type,
        "Breed": pet.breed,
        "Age": `${pet.age} years`,
        "Location": pet.location || "Not specified",
        "Status": pet.availability
    };

    Object.entries(fields).forEach(([label, value]) => {
        const p = document.createElement("p");
        p.textContent = `${label}: ${value}`;
        content.appendChild(p);
    });

    const button = document.createElement("a");
    button.className = "btn";

    if (pet.availability === "Available") {
        button.textContent = "Apply for Adoption ♡";
        button.href = `adoption.html?id=${pet.petId}`;
    } else {
        button.textContent = "Already Adopted";
        button.style.opacity = "0.6";
    }

    content.appendChild(button);

    const card = document.createElement("div");
    card.className = "restored-pet-detail";

    card.append(image, content);
    container.appendChild(card);
}

document.addEventListener("DOMContentLoaded", loadPetDetails);

function setupAdoption() {
    const form = document.getElementById("adoptionForm");

    if (!form) return;

    const petId = new URLSearchParams(location.search).get("id");

    const petInput =
        form.querySelector('input[type="number"]');

    if (petId && petInput) {
        petInput.value = petId;
    }

    form.addEventListener("submit", submitAdoption);
}

async function submitAdoption(event) {
    event.preventDefault();

    if (!localStorage.getItem("token")) {
        alert("Please login first");
        window.location.href = "login.html";
        return;
    }

    const form = event.currentTarget;

    const petInput = form.querySelector('input[type="number"]');
    const reasonInput = form.querySelector("textarea");

    const petId = Number(petInput?.value);
    const reason = reasonInput?.value.trim();

    if (!Number.isInteger(petId) || petId < 1 || !reason) {
        alert("Please enter Pet ID and adoption reason");
        return;
    }

    try {
        const data = await apiRequest("/adoptions", {
            method: "POST",
            body: JSON.stringify({ petId, reason })
        });

        alert(data.message || "Application submitted successfully!");

        window.location.href = "applications.html";

    } catch (error) {
        alert(error.message);
    }
}

document.addEventListener("DOMContentLoaded", setupAdoption);