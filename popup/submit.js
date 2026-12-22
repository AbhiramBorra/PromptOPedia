const $ = id => document.getElementById(id);

const form = $("promptForm");

const fields = {
    title: $("promptTitle"),
    category: $("category"),
    description: $("description"),
    promptText: $("promptText"),
    tags: $("tags"),
    agreement: $("agreement")
};

const limits = {
    title: 80,
    description: 160,
    promptText: 4000
};

const DRAFT_KEY = "promptopedia_submit_draft";

function updateCounters() {
    $("titleCount").textContent =
    `${fields.title.value.length}/${limits.title}`;

    $("descCount").textContent =
    `${fields.description.value.length}/${limits.description}`;

    $("promptCount").textContent =
    `${fields.promptText.value.length}/${limits.promptText}`;
}

function getTags() {
    return fields.tags.value
    .split(",")
    .map(tag => tag.trim())
    .filter(Boolean);
}

function getData() {
    return {
    title: fields.title.value.trim(),
    category: fields.category.value,
    description: fields.description.value.trim(),
    promptText: fields.promptText.value.trim(),
    tags: getTags(),
    rightsConfirmed: fields.agreement.checked
    };
}

function saveDraft() {
    const draft = {
    ...getData(),
    tagsInput: fields.tags.value
    };

    try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch (error) {
    console.warn("Draft could not be saved:", error);
    }
}

function loadDraft() {
    try {
    const saved = localStorage.getItem(DRAFT_KEY);
    if (!saved) return;

    const draft = JSON.parse(saved);

    fields.title.value = draft.title || "";
    fields.category.value = draft.category || "";
    fields.description.value = draft.description || "";
    fields.promptText.value = draft.promptText || "";
    fields.tags.value = draft.tagsInput || "";
    fields.agreement.checked = !!draft.rightsConfirmed;

    updateCounters();
    } catch (error) {
    console.warn("Draft could not be restored:", error);
    }
}

function showError(field, message) {
    const errorMap = {
    title: "titleError",
    category: "categoryError",
    description: "descriptionError",
    promptText: "promptError",
    tags: "tagsError",
    agreement: "agreementError"
    };

    $(errorMap[field]).textContent = message;

    const input = fields[field];

    if (field !== "agreement") {
    input.classList.toggle("invalid", !!message);
    }

    input.setAttribute("aria-invalid", String(!!message));
}

function validate() {
    const data = getData();
    let valid = true;
    let firstInvalid = null;

    function check(field, message) {
    showError(field, message);

    if (message) {
        valid = false;
        if (!firstInvalid) firstInvalid = fields[field];
    }
    }

    check(
    "title",
    data.title.length < 8 || data.title.length > 80
        ? "Title must contain 8–80 characters."
        : ""
    );

    check(
    "category",
    !data.category ? "Please select a category." : ""
    );

    check(
    "description",
    data.description.length < 15 ||
    data.description.length > 160
        ? "Description must contain 15–160 characters."
        : ""
    );

    check(
    "promptText",
    data.promptText.length < 40 ||
    data.promptText.length > 4000
        ? "Prompt must contain 40–4,000 characters."
        : ""
    );

    const uniqueTags = new Set(
    data.tags.map(tag => tag.toLowerCase())
    );

    let tagsError = "";

    if (data.tags.length > 5) {
    tagsError = "You can add up to 5 tags.";
    } else if (data.tags.some(tag => tag.length > 24)) {
    tagsError = "Each tag must be 24 characters or fewer.";
    } else if (uniqueTags.size !== data.tags.length) {
    tagsError = "Please remove duplicate tags.";
    }

    check("tags", tagsError);

    check(
    "agreement",
    !data.rightsConfirmed
        ? "Please confirm that you can share this prompt."
        : ""
    );

    if (!valid && firstInvalid) {
    firstInvalid.focus();
    }

    return valid;
}

function showStep(id) {
    ["formStep", "previewStep", "successStep"].forEach(step => {
    $(step).classList.toggle("hidden", step !== id);
    });

    window.scrollTo(0, 0);
}

function showPreview() {
    const data = getData();

    // textContent ensures submitted text is not executed as HTML.
    $("previewTitle").textContent = data.title;
    $("previewCategory").textContent = data.category;
    $("previewDescription").textContent = data.description;
    $("previewPrompt").textContent = data.promptText;

    const tagsContainer = $("previewTags");
    tagsContainer.replaceChildren();

    data.tags.forEach(tag => {
    const element = document.createElement("span");
    element.className = "tag";
    element.textContent = "#" + tag;
    tagsContainer.appendChild(element);
    });

    showStep("previewStep");
}

form.addEventListener("submit", event => {
    event.preventDefault();

    if (validate()) {
    saveDraft();
    showPreview();
    }
});

Object.values(fields).forEach(input => {
    const eventName =
    input.type === "checkbox" || input.tagName === "SELECT"
        ? "change"
        : "input";

    input.addEventListener(eventName, () => {
    updateCounters();
    saveDraft();
    });
});

$("editBtn").addEventListener("click", () => {
    showStep("formStep");
});

$("submitBtn").addEventListener("click", () => {
    // DEMO ONLY.
    // Replace this with a real authenticated API request.
    //
    // Example:
    // const response = await fetch("/api/prompts", {
    //   method: "POST",
    //   headers: { "Content-Type": "application/json" },
    //   body: JSON.stringify(getData())
    // });
    //
    // Only show a real pending status after the server
    // successfully stores the submission.

    showStep("successStep");
});

$("newPromptBtn").addEventListener("click", () => {
    form.reset();

    try {
    localStorage.removeItem(DRAFT_KEY);
    } catch (error) {
    console.warn("Could not clear draft:", error);
    }

    document.querySelectorAll(".error").forEach(element => {
    element.textContent = "";
    });

    document.querySelectorAll(".invalid").forEach(element => {
    element.classList.remove("invalid");
    });

    Object.values(fields).forEach(input => {
    input.removeAttribute("aria-invalid");
    });

    updateCounters();
    showStep("formStep");
});

loadDraft();
updateCounters();
