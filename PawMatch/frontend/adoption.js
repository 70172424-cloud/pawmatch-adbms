document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("adoptionForm");

    const params = new URLSearchParams(location.search);

    document.getElementById("adoptionPetId").value =
        params.get("id") || params.get("petId") || "";

    document.getElementById("adoptionName").value =
        localStorage.getItem("name") || "";

    form.addEventListener("submit", submitApplication);
});

async function submitApplication(event) {
    event.preventDefault();

    const output = document.getElementById("adoptionMessage");
    const button = document.getElementById("adoptionSubmit");

    if (!localStorage.getItem("token")) {
        output.textContent = "Please login first.";
        output.style.color = "red";
        return;
    }

    const petId = Number(
        document.getElementById("adoptionPetId").value
    );

    const reason = document
        .getElementById("adoptionReason").value.trim();

    button.disabled = true;
    button.textContent = "Submitting...";

    try {
        const result = await apiRequest("/adoptions", {
            method: "POST",
            body: JSON.stringify({ petId, reason })
        });

        output.style.color = "green";
        output.textContent =
            result.message || "Application submitted successfully!";

        alert(output.textContent);

        window.location.href = "applications.html";

    } catch (error) {
        output.style.color = "red";
        output.textContent = error.message;

    } finally {
        button.disabled = false;
        button.textContent = "Submit Application";
    }
}