    // =============================================
    // SAMPLE PROMPT DATA
    // Replace with database/API results later.
    // =============================================

    
    let prompts = [];

    async function loadPrompts() {
      try {
        const response = await fetch("./prompts.json");

        if (!response.ok) {
          throw new Error("Failed to load prompts");
        }

        prompts = await response.json();
        renderPrompts();
      } catch (error) {
        console.error("Error loading prompts:", error);
      }
    }


    // =============================================
    // APP STATE
    // =============================================

    let activeCategory = "All";
    let activePage = "Discover";
    let showAll = false;

    function readStorage(key, fallback) {
      try {
        const stored = localStorage.getItem(key);
        return stored ? JSON.parse(stored) : fallback;
      } catch {
        return fallback;
      }
    }

    let savedPrompts = readStorage("savedPrompts", []);
    let userVotes = readStorage("userVotes", {});

    if (!Array.isArray(savedPrompts)) savedPrompts = [];
    if (!userVotes || typeof userVotes !== "object" ||
        Array.isArray(userVotes)) userVotes = {};

    const searchInput = document.getElementById("searchInput");
    const promptList = document.getElementById("promptList");
    const seeMoreBtn = document.getElementById("seeMoreBtn");
    const sectionTitle = document.getElementById("sectionTitle");
    const sectionSubtitle = document.getElementById("sectionSubtitle");

    // =============================================
    // FILTERING
    // =============================================

    function getFilteredPrompts() {
      const query = searchInput.value.trim().toLowerCase();

      return prompts
        .filter(prompt => {
          const matchesCategory =
            activeCategory === "All" ||
            prompt.category === activeCategory;

          const matchesSearch =
            prompt.title.toLowerCase().includes(query) ||
            prompt.description.toLowerCase().includes(query) ||
            prompt.text.toLowerCase().includes(query) ||
            prompt.category.toLowerCase().includes(query);

          const matchesPage =
            activePage === "Discover" ||
            savedPrompts.includes(prompt.id);

          return matchesCategory && matchesSearch && matchesPage;
        })
        .sort((a, b) => {
          const aScore = a.votes + (userVotes[a.id] || 0);
          const bScore = b.votes + (userVotes[b.id] || 0);
          return bScore - aScore;
        });
    }

    // =============================================
    // CREATE PROMPT CARD
    // =============================================

    function createPromptCard(prompt) {
      const card = document.createElement("article");
      card.className = "prompt-card";

      // Fixed markup only; prompt data is added
      // using textContent rather than innerHTML.
      card.innerHTML = `
        <div class="card-top">
          <span class="card-category"></span>
          <button class="icon-btn bookmark-btn"
                  aria-label="Save prompt"></button>
        </div>

        <h4 class="prompt-title"></h4>
        <p class="prompt-description"></p>
        <p class="prompt-text"></p>

        <button class="read-more">Show more</button>

        <div class="card-actions">
          <div class="vote-group">
            <button class="vote-btn upvote"
                    aria-label="Upvote">↑</button>
            <span class="vote-count"></span>
            <button class="vote-btn downvote"
                    aria-label="Downvote">↓</button>
          </div>

          <button class="copy-btn">▢ Copy prompt</button>
        </div>
      `;

      card.querySelector(".card-category").textContent =
        prompt.category;

      card.querySelector(".prompt-title").textContent =
        prompt.title;

      card.querySelector(".prompt-description").textContent =
        prompt.description;

      const promptText = card.querySelector(".prompt-text");
      promptText.textContent = prompt.text;

      // BOOKMARK
      const bookmarkBtn = card.querySelector(".bookmark-btn");
      const isSaved = savedPrompts.includes(prompt.id);

      bookmarkBtn.textContent = isSaved ? "♥" : "♡";
      bookmarkBtn.classList.toggle("active", isSaved);
      bookmarkBtn.setAttribute(
        "aria-label", isSaved ? "Remove bookmark" : "Save prompt"
      );

      bookmarkBtn.addEventListener("click", () => {
        toggleSave(prompt.id);
      });

      // EXPAND / COLLAPSE
      const readMoreBtn = card.querySelector(".read-more");

      readMoreBtn.addEventListener("click", () => {
        const expanded = promptText.classList.toggle("expanded");

        readMoreBtn.textContent =
          expanded ? "Show less" : "Show more";
      });

      // VOTES
      const currentVote = userVotes[prompt.id] || 0;

      const upvoteBtn = card.querySelector(".upvote");
      const downvoteBtn = card.querySelector(".downvote");

      upvoteBtn.classList.toggle("selected", currentVote === 1);
      downvoteBtn.classList.toggle("selected", currentVote === -1);

      card.querySelector(".vote-count").textContent =
        prompt.votes + currentVote;

      upvoteBtn.addEventListener("click", () => {
        vote(prompt.id, 1);
      });

      downvoteBtn.addEventListener("click", () => {
        vote(prompt.id, -1);
      });

      // COPY
      const copyBtn = card.querySelector(".copy-btn");

      copyBtn.addEventListener("click", async () => {
        try {
          await copyText(prompt.text);

          copyBtn.textContent = "✓ Copied!";
          copyBtn.classList.add("copied");

          setTimeout(() => {
            copyBtn.textContent = "▢ Copy prompt";
            copyBtn.classList.remove("copied");
          }, 1600);
        } catch {
          copyBtn.textContent = "Copy failed";
        }
      });

      return card;
    }

    // =============================================
    // RENDER PROMPTS
    // =============================================

    function renderPrompts() {
      const filtered = getFilteredPrompts();
      const visible = showAll ? filtered : filtered.slice(0, 3);

      promptList.replaceChildren();

      if (activePage === "Saved") {
        sectionTitle.textContent = "My Prompt Library";
        sectionSubtitle.textContent =
          `${filtered.length} saved`;
      } else {
        sectionTitle.textContent = "Trending ↗";
        sectionSubtitle.textContent = "Popular prompts";
      }

      if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";

        const heading = document.createElement("h3");
        const message = document.createElement("p");

        if (activePage === "Saved" && savedPrompts.length === 0) {
          heading.textContent = "No saved prompts yet";
          message.textContent =
            "Bookmark prompts you like to find them here.";
        } else {
          heading.textContent = "No prompts found";
          message.textContent =
            "Try another search or choose a different category.";
        }

        empty.innerHTML = '<div class="empty-icon">⌕</div>';
        empty.append(heading, message);
        promptList.appendChild(empty);
      } else {
        visible.forEach(prompt => {
          promptList.appendChild(createPromptCard(prompt));
        });
      }

      // Show more if more than 3 results
      seeMoreBtn.style.display =
        filtered.length > 3 ? "block" : "none";

      seeMoreBtn.textContent =
        showAll ? "Show Less ↑" : "See More →";

      document.getElementById("libraryBtn").style.display =
        activePage === "Discover" ? "block" : "none";
    }

    // =============================================
    // SAVE PROMPTS
    // =============================================

    function toggleSave(id) {
      if (savedPrompts.includes(id)) {
        savedPrompts = savedPrompts.filter(item => item !== id);
      } else {
        savedPrompts.push(id);
      }

      localStorage.setItem(
        "savedPrompts",
        JSON.stringify(savedPrompts)
      );

      renderPrompts();
    }

    // =============================================
    // VOTING
    // =============================================

    function vote(id, direction) {
      const previousVote = userVotes[id] || 0;

      userVotes[id] =
        previousVote === direction ? 0 : direction;

      localStorage.setItem(
        "userVotes",
        JSON.stringify(userVotes)
      );

      renderPrompts();
    }

    // =============================================
    // COPY TO CLIPBOARD
    // =============================================

    async function copyText(text) {
      if (navigator.clipboard &&
          window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
      }

      // Fallback for local browser previews.
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";

      document.body.appendChild(textarea);
      textarea.select();

      const copied = document.execCommand("copy");
      textarea.remove();

      if (!copied) {
        throw new Error("Clipboard unavailable");
      }
    }

    // =============================================
    // NAVIGATION
    // =============================================

    function navigate(page) {
      activePage = page;
      showAll = false;
      activeCategory = "All";

      searchInput.value = "";

      document.querySelectorAll(".category-btn")
        .forEach(btn => {
          btn.classList.toggle(
            "active",
            btn.dataset.category === "All"
          );
        });

      document.getElementById("discoverNav")
        .classList.toggle("active", page === "Discover");

      document.getElementById("savedNav")
        .classList.toggle("active", page === "Saved");

      renderPrompts();

      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // =============================================
    // EVENT LISTENERS
    // =============================================

    searchInput.addEventListener("input", () => {
      showAll = false;
      renderPrompts();
    });

    document.querySelectorAll(".category-btn")
      .forEach(button => {
        button.addEventListener("click", () => {
          activeCategory = button.dataset.category;
          showAll = false;

          document.querySelectorAll(".category-btn")
            .forEach(btn => btn.classList.remove("active"));

          button.classList.add("active");

          renderPrompts();
        });
      });

    seeMoreBtn.addEventListener("click", () => {
      showAll = !showAll;
      renderPrompts();
    });

    document.getElementById("libraryBtn")
      .addEventListener("click", () => navigate("Saved"));

    document.getElementById("headerSavedBtn")
      .addEventListener("click", () => navigate("Saved"));

    document.getElementById("discoverNav")
      .addEventListener("click", () => navigate("Discover"));

    document.getElementById("savedNav")
      .addEventListener("click", () => navigate("Saved"));

    // Initialize homepage
    loadPrompts();