document.addEventListener("DOMContentLoaded", () => {

  // ===================== SIDEBAR =====================
  const sidebar   = document.getElementById("sidebar");
  const toggleBtn = document.getElementById("toggleBtn");

  if (sidebar && toggleBtn) {
    if (localStorage.getItem("sidebarCollapsed") === "true") {
      sidebar.classList.add("collapsed");
    }
    toggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("collapsed");
      localStorage.setItem("sidebarCollapsed", sidebar.classList.contains("collapsed"));
    });
  }

  // ===================== STATE =====================
  let textContent  = "";
  let flashcards   = [];
  let currentIndex = 0;
  let viewedSet    = new Set();
  let flippedSet   = new Set();
  let isFlipped    = false;

  // ===================== FILE INPUT =====================
  const fileInput   = document.getElementById("fileInput");
  const fileChip    = document.getElementById("fileName");
  const fileNameTxt = document.getElementById("fileNameText");
  const removeFile  = document.getElementById("removeFile");
  const uploadZone  = document.getElementById("uploadZone");

  uploadZone.addEventListener("click", (e) => {
    if (e.target.id === "removeFile" || e.target.closest("#removeFile")) return;
    fileInput.value = "";
    fileInput.click();
  });

  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    readFile(file);
  });

  function readFile(file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      textContent = ev.target.result || "";
      fileNameTxt.textContent = file.name;
      fileChip.style.display = "flex";
      showToast("✅ Loaded: " + file.name);
    };
    reader.onerror = () => showToast("❌ Failed to read file.");
    reader.readAsText(file);
  }

  removeFile.addEventListener("click", (e) => {
    e.stopPropagation();
    textContent = "";
    fileInput.value = "";
    fileChip.style.display = "none";
    showToast("File removed.");
  });

  // DRAG & DROP
  uploadZone.addEventListener("dragover",  (e) => { e.preventDefault(); uploadZone.classList.add("drag-over"); });
  uploadZone.addEventListener("dragleave", ()  => { uploadZone.classList.remove("drag-over"); });
  uploadZone.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadZone.classList.remove("drag-over");
    const file = e.dataTransfer.files[0];
    if (file) readFile(file);
  });

  // ===================== GENERATE =====================
  window.generateFlashcards = function () {
    if (!textContent || !textContent.trim()) {
      showToast("⚠️ Please upload a file first!");
      return;
    }

    const btn = document.getElementById("generateBtn");
    btn.disabled = true;
    setView("loading");

    setTimeout(() => {
      const cards = parseFlashcards(textContent);

      if (cards.length === 0) {
        showToast("⚠️ No usable content found. Try a longer file.");
        setView("empty");
        btn.disabled = false;
        return;
      }

      flashcards   = cards;
      currentIndex = 0;
      viewedSet    = new Set();
      flippedSet   = new Set();
      isFlipped    = false;

      setView("slider");
      showCard();
      updateStats();

      document.getElementById("statsCard").style.display      = "block";
      document.getElementById("cardPreviewBox").style.display = "block";

      btn.disabled = false;
      showToast("🎉 Generated " + flashcards.length + " flashcards!");
      saveFlashcards(flashcards).catch(() => {});
    }, 900);
  };

  // ===================== PARSE — REAL Q&A =====================
  function parseFlashcards(text) {
    const cards = [];

    // Strategy 1: explicit Q: / A: pairs
    const qaRegex = /Q[:\-]\s*(.+?)[\n\r]+A[:\-]\s*(.+?)(?=[\n\r]+Q[:\-]|$)/gis;
    let match;
    while ((match = qaRegex.exec(text)) !== null) {
      const q = match[1].trim();
      const a = match[2].trim();
      if (q && a && cards.length < 15) {
        cards.push({ question: q, answer: a });
      }
    }
    if (cards.length > 0) return cards;

    // Strategy 2: Term: definition lines (glossary style)
    const lines = text.split(/\n/).map(l => l.trim()).filter(l => l.length > 10);
    for (const line of lines) {
      const colonIdx = line.indexOf(":");
      if (colonIdx > 3 && colonIdx < 40) {
        const term = line.slice(0, colonIdx).trim();
        const def  = line.slice(colonIdx + 1).trim();
        if (term.split(" ").length <= 5 && def.length > 10 && cards.length < 15) {
          cards.push({
            question: "What is " + term + "?",
            answer:   def
          });
        }
      }
    }
    if (cards.length > 0) return cards;

    // Strategy 3: sentences → keyword question + full sentence answer
    const sentences = text
      .split(/(?<=[.?!])\s+/)
      .map(s => s.trim())
      .filter(s => s.length > 30 && s.split(" ").length >= 6);

    for (let i = 0; i < sentences.length && cards.length < 12; i++) {
      const s     = sentences[i];
      const words = s.split(" ").filter(w => w.length > 3);
      const keyword = words[Math.floor(words.length * 0.4)] || words[0];
      const cleanKw = keyword.replace(/[^a-zA-Z]/g, "");
      if (!cleanKw) continue;
      cards.push({
        question: "What do you know about \"" + cleanKw + "\"?",
        answer:   s
      });
    }

    return cards;
  }

  // ===================== SHOW CARD =====================
  window.showCard = function () {
    if (!flashcards[currentIndex]) return;

    const card    = document.getElementById("card");
    const frontEl = document.getElementById("cardFrontText");
    const backEl  = document.getElementById("cardBackText");
    const current = flashcards[currentIndex];

    // Always reset to front (Question side) when navigating
    card.classList.remove("flip");
    isFlipped = false;
    updateFaceIndicator(false);

    // Set QUESTION on front, ANSWER on back
    frontEl.textContent = current.question;
    backEl.textContent  = current.answer;

    // Update counter
    document.getElementById("counter").textContent =
      (currentIndex + 1) + " / " + flashcards.length;

    // Update left panel preview (shows both Q and A together)
    const pq = document.getElementById("previewQuestion");
    const pa = document.getElementById("previewAnswer");
    if (pq) pq.textContent = current.question;
    if (pa) pa.textContent = current.answer;

    viewedSet.add(currentIndex);
    updateStats();
    renderDots();
    updateNavButtons();
  };

  // ===================== FACE INDICATOR =====================
  function updateFaceIndicator(flipped) {
    const indicator = document.getElementById("faceIndicator");
    if (!indicator) return;

    if (flipped) {
      indicator.className = "card-face-indicator showing-a";
      indicator.innerHTML = '<i class="fa-solid fa-circle-check"></i> Answer';
    } else {
      indicator.className = "card-face-indicator showing-q";
      indicator.innerHTML = '<i class="fa-solid fa-circle-question"></i> Question';
    }
  }

  // ===================== FLIP =====================
  const card = document.getElementById("card");
  if (card) {
    card.addEventListener("click", () => {
      card.classList.toggle("flip");
      isFlipped = card.classList.contains("flip");
      updateFaceIndicator(isFlipped);

      if (isFlipped) {
        flippedSet.add(currentIndex);
        updateStats();
      }
    });

    card.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        card.classList.toggle("flip");
        isFlipped = card.classList.contains("flip");
        updateFaceIndicator(isFlipped);

        if (isFlipped) {
          flippedSet.add(currentIndex);
          updateStats();
        }
      }
    });
  }

  // ===================== NAVIGATION =====================
  window.nextCard = function () {
    if (currentIndex < flashcards.length - 1) {
      currentIndex++;
      showCard();
    }
  };

  window.prevCard = function () {
    if (currentIndex > 0) {
      currentIndex--;
      showCard();
    }
  };

  // ===================== KEYBOARD NAV =====================
  document.addEventListener("keydown", (e) => {
    if (!flashcards.length) return;
    if (e.key === "ArrowRight") nextCard();
    if (e.key === "ArrowLeft")  prevCard();
  });

  // ===================== DOTS =====================
  function renderDots() {
    const track = document.getElementById("dotTrack");
    if (!track) return;
    const maxDots = Math.min(flashcards.length, 10);
    track.innerHTML = "";
    for (let i = 0; i < maxDots; i++) {
      const dot = document.createElement("div");
      dot.className = "dot";
      if (i === currentIndex)  dot.classList.add("active");
      else if (viewedSet.has(i)) dot.classList.add("visited");
      dot.addEventListener("click", () => { currentIndex = i; showCard(); });
      track.appendChild(dot);
    }
  }

  // ===================== NAV BUTTONS =====================
  function updateNavButtons() {
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    if (prevBtn) prevBtn.disabled = currentIndex === 0;
    if (nextBtn) nextBtn.disabled = currentIndex === flashcards.length - 1;
  }

  // ===================== STATS =====================
  function updateStats() {
    const total  = flashcards.length;
    const viewed = viewedSet.size;
    const pct    = total > 0 ? Math.round((viewed / total) * 100) : 0;
    const el     = (id) => document.getElementById(id);
    if (el("statTotal"))    el("statTotal").textContent    = total;
    if (el("statViewed"))   el("statViewed").textContent   = viewed;
    if (el("statFlipped"))  el("statFlipped").textContent  = flippedSet.size;
    if (el("progressPct"))  el("progressPct").textContent  = pct + "%";
    if (el("progressFill")) el("progressFill").style.width = pct + "%";
  }

  async function saveFlashcards(cards) {
    try {
      const csrf = (document.cookie.match('(^|;)\\s*XSRF-TOKEN\\s*=\\s*([^;]+)')||[]).pop() || '';
      const response = await fetch("../backend/php/save_flashcards.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
        credentials: "include",
        body: JSON.stringify({
          title: "Flashcard Set",
          cards
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Save failed');
      }
      showToast("💾 Flashcards saved to your account.");
    } catch (err) {
      console.warn('Flashcard save skipped:', err.message);
    }
  }

  // ===================== VIEW SWITCHER =====================
  function setView(view) {
    document.getElementById("loading").style.display         = view === "loading" ? "flex" : "none";
    document.getElementById("emptyState").style.display      = view === "empty"   ? "flex" : "none";
    document.getElementById("flashcardSlider").style.display = view === "slider"  ? "flex" : "none";
  }

  // ===================== TOAST =====================
  let toastTimeout = null;
  window.showToast = function (msg) {
    const toast    = document.getElementById("toast");
    const toastMsg = document.getElementById("toastMsg");
    if (!toast || !toastMsg) return;
    toastMsg.textContent = msg;
    toast.classList.add("show");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove("show"), 2800);
  };

  const notifBtn = document.getElementById("notifBtn");
  if (notifBtn) notifBtn.addEventListener("click", () => showToast("No new notifications 🔔"));

});