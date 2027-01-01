document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities", { cache: "no-store" });
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;
        const participantsList = details.participants.length
          ? `<ul class="participants-list"></ul>`
          : `<p class="no-participants">No participants yet</p>`;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants-section">
            <h5>Participants</h5>
            ${participantsList}
          </div>
        `;

        if (details.participants.length) {
          const participantsElement = activityCard.querySelector(".participants-list");
          details.participants.forEach((participant) => {
            const participantItem = document.createElement("li");
            participantItem.className = "participant-item";

            const participantName = document.createElement("span");
            participantName.textContent = participant;

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-participant";
            deleteButton.dataset.activity = name;
            deleteButton.dataset.participant = participant;
            deleteButton.title = `Unregister ${participant}`;
            deleteButton.setAttribute("aria-label", `Unregister ${participant}`);
            deleteButton.textContent = "🗑";

            participantItem.append(participantName, deleteButton);
            participantsElement.appendChild(participantItem);
          });
        }

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  function addParticipantToCard(activityName, participant) {
    const activityCard = [...activitiesList.querySelectorAll(".activity-card")]
      .find((card) => card.querySelector("h4")?.textContent === activityName);
    if (!activityCard) return;

    let participantsElement = activityCard.querySelector(".participants-list");
    if (!participantsElement) {
      const noParticipants = activityCard.querySelector(".no-participants");
      noParticipants?.remove();

      participantsElement = document.createElement("ul");
      participantsElement.className = "participants-list";
      activityCard.querySelector(".participants-section").appendChild(participantsElement);
    }

    const participantItem = document.createElement("li");
    participantItem.className = "participant-item";

    const participantName = document.createElement("span");
    participantName.textContent = participant;

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-participant";
    deleteButton.dataset.activity = activityName;
    deleteButton.dataset.participant = participant;
    deleteButton.title = `Unregister ${participant}`;
    deleteButton.setAttribute("aria-label", `Unregister ${participant}`);
    deleteButton.textContent = "🗑";

    participantItem.append(participantName, deleteButton);
    participantsElement.appendChild(participantItem);

    const availability = [...activityCard.querySelectorAll("p")]
      .find((paragraph) => paragraph.textContent.startsWith("Availability:"));
    if (availability) {
      const match = availability.textContent.match(/(\d+) spots left/);
      if (match) {
        availability.innerHTML = `<strong>Availability:</strong> ${Math.max(0, Number(match[1]) - 1)} spots left`;
      }
    }
  }

  // Handle participant removal
  activitiesList.addEventListener("click", async (event) => {
    const deleteButton = event.target.closest(".delete-participant");
    if (!deleteButton) return;

    const { activity, participant } = deleteButton.dataset;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(participant)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "Failed to unregister participant";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister participant.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering participant:", error);
    }
  });

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        addParticipantToCard(activity, email);
        signupForm.reset();
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
