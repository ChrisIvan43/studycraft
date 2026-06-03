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
  let textContent = "";
  let questions   = [];
  let answered    = 0;

  // ===================== FILE UPLOAD =====================
  const fileInput  = document.getElementById("fileInput");
  const uploadZone = document.getElementById("uploadZone");
  const fileChip   = document.getElementById("fileChip");
  const fileChipTx = document.getElementById("fileChipText");
  const removeFile = document.getElementById("removeFile");

  if (uploadZone) {
    uploadZone.addEventListener("click", (e) => {
      if (e.target.id === "removeFile" || e.target.closest("#removeFile")) return;
      fileInput.value = "";
      fileInput.click();
    });

    uploadZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadZone.classList.add("drag-over");
    });

    uploadZone.addEventListener("dragleave", (e) => {
      e.stopPropagation();
      uploadZone.classList.remove("drag-over");
    });

    uploadZone.addEventListener("drop", (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadZone.classList.remove("drag-over");
      const files = e.dataTransfer.files;
      if (files.length > 0) processFiles(files);
    });
  }

  fileInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) processFiles(e.target.files);
  });

  if (removeFile) {
    removeFile.addEventListener("click", (e) => {
      e.stopPropagation();
      textContent = "";
      fileInput.value = "";
      fileChip.style.display = "none";
      showToast("File removed.");
    });
  }

  async function processFiles(files) {
    let combined = "";
    const names  = [];

    for (const file of files) {
      const ext = file.name.split(".").pop().toLowerCase();
      names.push(file.name);

      try {
        if (ext === "txt" || ext === "md") {
          combined += await file.text();
        } else if (ext === "pdf") {
          const buffer = await file.arrayBuffer();
          const pdf    = await pdfjsLib.getDocument({ data: buffer }).promise;
          for (let i = 1; i <= pdf.numPages; i++) {
            const page    = await pdf.getPage(i);
            const content = await page.getTextContent();
            combined += content.items.map(item => item.str).join(" ") + " ";
          }
        } else if (ext === "docx") {
          const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
          combined += res.value;
        } else {
          showToast("⚠️ Unsupported file type: " + file.name);
          continue;
        }
      } catch (err) {
        showToast("❌ Failed to read: " + file.name);
      }
    }

    if (combined.trim().length === 0) {
      showToast("⚠️ File appears to be empty.");
      return;
    }

    textContent = combined;
    fileChipTx.textContent = names.join(", ");
    fileChip.style.display = "flex";
    showToast("✅ Loaded: " + names.join(", "));
  }

  // ===================== START QUIZ =====================
  window.startQuiz = function () {
    if (!textContent || textContent.trim().length === 0) {
      showToast("⚠️ Please upload a file first!");
      return;
    }

    const generateBtn = document.getElementById("generateBtn");
    generateBtn.disabled = true;
    setView("loading");

    setTimeout(() => {
      const count = parseInt(document.getElementById("questionCount").value) || 10;
      const mode  = document.getElementById("quizMode").value;

      questions = generateQuestions(textContent, count, mode);

      if (questions.length === 0) {
        showToast("⚠️ Not enough content to generate questions. Try a longer file.");
        setView("empty");
        generateBtn.disabled = false;
        return;
      }

      answered = 0;
      setView("quiz");
      renderQuestions();
      updateProgress();

      const scoreCard = document.getElementById("scoreCard");
      if (scoreCard) scoreCard.style.display = "none";

      generateBtn.disabled = false;
      showToast("🎉 Generated " + questions.length + " questions!");
      saveQuiz(questions).catch(() => {});
    }, 900);
  };

  // ===================== GENERATE QUESTIONS =====================
  function generateQuestions(text, count, mode) {
    // Clean and split into decent sentences
    const sentences = text
      .replace(/\s+/g, " ")
      .split(/(?<=[.?!])\s+/)
      .map(s => s.trim())
      .filter(s => s.length >= 50 && s.split(" ").length >= 8);

    const cards = [];
    const types = mode === "mixed" ? ["mcq", "tf", "fill"] : [mode];

    // Extract all meaningful keywords from the whole text for use as distractors
    const allKeywords = extractAllKeywords(text);

    const used = new Set();

    for (let i = 0; i < sentences.length && cards.length < count; i++) {
      if (used.has(i)) continue;

      const sentence = sentences[i];
      const type = types[cards.length % types.length];

      let card = null;

      if (type === "mcq") {
        card = buildMCQ(sentence, sentences, allKeywords, i);
      } else if (type === "tf") {
        card = buildTF(sentence, sentences, i);
      } else if (type === "fill") {
        card = buildFill(sentence, allKeywords);
      }

      if (card) {
        cards.push(card);
        used.add(i);
      }
    }

    return cards;
  }

  // ─────────────────────────────────────────────
  //  MCQ: extract a KEY TERM from the sentence,
  //  ask "What is X?" or "Which of the following
  //  describes X?", correct = definition from text,
  //  distractors = other real terms from text.
  // ─────────────────────────────────────────────
  function buildMCQ(sentence, sentences, allKeywords, idx) {
    // Find the best "subject" noun phrase in the sentence
    const subject = extractSubject(sentence);
    if (!subject) return null;

    // The correct answer is a short description extracted from the sentence
    const correctAnswer = buildCorrectAnswer(sentence, subject);
    if (!correctAnswer || correctAnswer.length < 10) return null;

    // Build 3 distractor answers from OTHER sentences or keyword definitions
    const distractors = buildDistractors(subject, sentences, idx, allKeywords, correctAnswer);
    if (distractors.length < 3) return null;

    // Pick a question template based on what type of subject it is
    const question = buildQuestion(subject, sentence);

    return {
      type: "mcq",
      question,
      correct: correctAnswer,
      options: shuffle([correctAnswer, ...distractors.slice(0, 3)]),
      selected: null
    };
  }

  // ─────────────────────────────────────────────
  //  True/False: take a real fact, then sometimes
  //  mutate it to create a FALSE version.
  // ─────────────────────────────────────────────
  function buildTF(sentence, sentences, idx) {
    const isFalse = Math.random() > 0.5;

    if (!isFalse) {
      // TRUE: use the sentence as-is (shortened)
      const stmt = shortenSentence(sentence);
      return {
        type: "tf",
        question: stmt,
        correct: "True",
        selected: null
      };
    } else {
      // FALSE: swap a key term with a wrong one from a different sentence
      const mutated = mutateSentence(sentence, sentences, idx);
      if (!mutated) {
        // fallback to True
        return {
          type: "tf",
          question: shortenSentence(sentence),
          correct: "True",
          selected: null
        };
      }
      return {
        type: "tf",
        question: mutated,
        correct: "False",
        selected: null
      };
    }
  }

  // ─────────────────────────────────────────────
  //  Fill in the blank: blank out a KEY TERM
  //  (not just any word) so the question makes sense
  // ─────────────────────────────────────────────
  function buildFill(sentence, allKeywords) {
    // Find a keyword that actually appears in this sentence
    const words = sentence.split(/\s+/);
    const candidates = words.filter(w => {
      const clean = w.replace(/[^a-zA-Z]/g, "").toLowerCase();
      return clean.length > 4 && allKeywords.has(clean);
    });

    if (candidates.length === 0) return null;

    // Pick the most "central" keyword (appears near the middle)
    const target = candidates[Math.floor(candidates.length / 2)];
    const targetClean = target.replace(/[^a-zA-Z]/g, "");

    // Replace it with a blank
    const blanked = sentence.replace(target, "_____");

    return {
      type: "fill",
      question: blanked,
      answer: targetClean,
      userAnswer: ""
    };
  }

  // ─────────────────────────────────────────────
  //  HELPERS
  // ─────────────────────────────────────────────

  // Extract all "important" words from the full text (used as distractor pool)
  function extractAllKeywords(text) {
    const stopWords = new Set([
      "the","a","an","and","or","but","is","are","was","were","be","been","being",
      "have","has","had","do","does","did","will","would","could","should","may",
      "might","shall","can","this","that","these","those","it","its","in","on",
      "at","to","for","of","with","by","from","as","into","through","during",
      "before","after","above","below","between","each","every","all","both",
      "few","more","most","other","some","such","than","then","there","their",
      "they","what","which","who","whom","when","where","why","how","not","no",
      "nor","so","yet","also","just","very","too","about","up","out","if","he",
      "she","we","you","i","my","your","our","his","her","its","they","them"
    ]);

    const words = text.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/);
    const freq = {};
    words.forEach(w => {
      if (w.length > 4 && !stopWords.has(w)) {
        freq[w] = (freq[w] || 0) + 1;
      }
    });

    // Return words that appear more than once (likely important terms)
    return new Set(Object.entries(freq).filter(([,v]) => v >= 1).map(([k]) => k));
  }

  // Try to extract the main subject of a sentence (noun phrase before the verb)
  function extractSubject(sentence) {
    // Match patterns like "The [noun phrase] is/are/was..."
    const patterns = [
      /^(?:the|a|an)\s+([A-Z]?[a-z]+(?:\s+[a-z]+){0,3})\s+(?:is|are|was|were|can|will|refers|means|involves|consists|represents|describes)/i,
      /^([A-Z][a-z]+(?:\s+[A-Z]?[a-z]+){0,2})\s+(?:is|are|was|were|can|refers|means)/i,
      /^([A-Z][a-z]+(?:\s+[a-z]+){0,2})\s+/,
    ];

    for (const pat of patterns) {
      const m = sentence.match(pat);
      if (m && m[1] && m[1].split(" ").length <= 4) {
        return m[1].trim();
      }
    }

    // Fallback: first meaningful noun (capitalized or long word)
    const words = sentence.split(" ");
    for (const w of words) {
      const clean = w.replace(/[^a-zA-Z]/g, "");
      if (clean.length > 5) return clean;
    }

    return null;
  }

  // Build a clean "correct answer" snippet from the sentence
  function buildCorrectAnswer(sentence, subject) {
    // Try to extract the predicate part: what the subject IS or DOES
    const patterns = [
      new RegExp(escapeRegex(subject) + "\\s+(?:is|are|was|were|refers to|means|can be defined as)\\s+(.+)", "i"),
      new RegExp("(?:is|are|was|were|refers to|means)\\s+(.+)", "i"),
    ];

    for (const pat of patterns) {
      const m = sentence.match(pat);
      if (m && m[1]) {
        let ans = m[1].replace(/[.!?]+$/, "").trim();
        // Capitalize first letter
        ans = ans.charAt(0).toUpperCase() + ans.slice(1);
        if (ans.length > 15 && ans.length < 120) return ans;
      }
    }

    // Fallback: use a clean shortened version of the sentence
    const clean = sentence.replace(/^(?:the|a|an)\s+/i, "").trim();
    const shortened = clean.length > 100 ? clean.substring(0, 100) + "…" : clean;
    return shortened.charAt(0).toUpperCase() + shortened.slice(1);
  }

  // Build question stem from subject
  function buildQuestion(subject, sentence) {
    const templates = [
      `What is "${subject}"?`,
      `Which of the following best describes "${subject}"?`,
      `How is "${subject}" defined?`,
      `What does "${subject}" refer to?`,
      `Which statement correctly explains "${subject}"?`,
    ];

    // Pick template based on what the sentence looks like
    if (/process|method|technique|procedure/i.test(sentence)) {
      return `Which of the following correctly describes the process of "${subject}"?`;
    }
    if (/function|role|purpose/i.test(sentence)) {
      return `What is the function or role of "${subject}"?`;
    }
    if (/cause|result|effect|leads to/i.test(sentence)) {
      return `What is the effect or result of "${subject}"?`;
    }

    return templates[Math.floor(Math.random() * templates.length)];
  }

  // Build 3 plausible-but-wrong answer options
  function buildDistractors(subject, sentences, correctIdx, allKeywords, correctAnswer) {
    const distractors = [];
    const used = new Set([correctAnswer.toLowerCase()]);

    // Pull answer-like phrases from other sentences
    for (let i = 0; i < sentences.length && distractors.length < 3; i++) {
      if (i === correctIdx) continue;

      const other = sentences[i];
      const otherSubject = extractSubject(other);
      if (!otherSubject) continue;

      const distractor = buildCorrectAnswer(other, otherSubject);
      if (distractor && distractor.length > 10 && !used.has(distractor.toLowerCase())) {
        used.add(distractor.toLowerCase());
        distractors.push(distractor);
      }
    }

    return distractors;
  }

  // Shorten a sentence for T/F display
  function shortenSentence(s) {
    s = s.replace(/^(?:the|a|an)\s+/i, "");
    s = s.charAt(0).toUpperCase() + s.slice(1);
    if (s.length > 130) s = s.substring(0, 130) + "…";
    return s;
  }

  // Mutate a sentence for False T/F questions by swapping a key term
  function mutateSentence(sentence, sentences, idx) {
    const words = sentence.split(/\s+/);
    // Find a meaningful word to swap
    const swapIdx = words.findIndex((w, i) => {
      const c = w.replace(/[^a-zA-Z]/g, "");
      return c.length > 5 && i > 1; // skip first couple of words
    });

    if (swapIdx === -1) return null;

    // Find a replacement from a DIFFERENT sentence
    for (let i = 0; i < sentences.length; i++) {
      if (i === idx) continue;
      const otherWords = sentences[i].split(/\s+/);
      const replacement = otherWords.find((w, wi) => {
        const c = w.replace(/[^a-zA-Z]/g, "");
        return c.length > 5 && wi > 1 && c.toLowerCase() !== words[swapIdx].replace(/[^a-zA-Z]/g, "").toLowerCase();
      });

      if (replacement) {
        const mutated = [...words];
        // Preserve punctuation
        const punct = words[swapIdx].match(/[^a-zA-Z]+$/) || [""];
        mutated[swapIdx] = replacement.replace(/[^a-zA-Z]/g, "") + punct[0];
        const result = mutated.join(" ");
        return shortenSentence(result);
      }
    }

    return null;
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function shuffle(arr) {
    return [...arr].sort(() => Math.random() - 0.5);
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // ===================== RENDER QUESTIONS =====================
  function renderQuestions() {
    const quizEl = document.getElementById("quiz");
    const metaEl = document.getElementById("quizMetaCount");
    if (metaEl) metaEl.textContent = questions.length + " Questions";

    const letters = ["A", "B", "C", "D"];

    quizEl.innerHTML = questions.map((q, i) => {
      const typeLabel = q.type === "mcq"  ? "Multiple Choice"
                      : q.type === "tf"   ? "True / False"
                      : "Fill in the Blank";

      if (q.type === "mcq") {
        return `
          <div class="question-block" id="qblock-${i}" data-qindex="${i}">
            <div class="question-num">
              Question ${i + 1}
              <span class="question-type-badge">${typeLabel}</span>
            </div>
            <div class="question-text">${escHtml(q.question)}</div>
            ${q.options.map((opt, oi) => `
              <div class="option" data-val="${escHtml(opt)}" data-qindex="${i}">
                <span class="option-letter">${letters[oi] || oi + 1}</span>
                ${escHtml(opt)}
              </div>
            `).join("")}
          </div>`;
      }

      if (q.type === "tf") {
        return `
          <div class="question-block" id="qblock-${i}" data-qindex="${i}">
            <div class="question-num">
              Question ${i + 1}
              <span class="question-type-badge">${typeLabel}</span>
            </div>
            <div class="question-text">${escHtml(q.question)}</div>
            <div class="tf-row">
              <div class="option" data-val="True" data-qindex="${i}">
                <span class="option-letter">T</span> True
              </div>
              <div class="option" data-val="False" data-qindex="${i}">
                <span class="option-letter">F</span> False
              </div>
            </div>
          </div>`;
      }

      if (q.type === "fill") {
        return `
          <div class="question-block" id="qblock-${i}">
            <div class="question-num">
              Question ${i + 1}
              <span class="question-type-badge">${typeLabel}</span>
            </div>
            <div class="question-text">${escHtml(q.question)}</div>
            <input
              class="fill-input"
              data-qindex="${i}"
              placeholder="Type the missing word…"
            >
          </div>`;
      }
    }).join("");

    // ── Event delegation for option clicks ──
    quizEl.addEventListener("click", (e) => {
      const opt = e.target.closest(".option");
      if (!opt) return;

      const i   = parseInt(opt.dataset.qindex, 10);
      const val = opt.dataset.val;
      if (isNaN(i) || !val) return;

      const block = document.getElementById("qblock-" + i);
      const allOpts = block.querySelectorAll(".option");
      const wasAnswered = questions[i].selected !== null;

      allOpts.forEach(o => o.classList.remove("selected"));
      opt.classList.add("selected");
      questions[i].selected = val;

      if (!wasAnswered) {
        answered++;
        updateProgress();
      }
    });

    // ── Event delegation for fill inputs ──
    quizEl.addEventListener("input", (e) => {
      if (!e.target.classList.contains("fill-input")) return;
      const i = parseInt(e.target.dataset.qindex, 10);
      if (isNaN(i)) return;
      questions[i].userAnswer = e.target.value;
    });

    quizEl.addEventListener("blur", (e) => {
      if (!e.target.classList.contains("fill-input")) return;
      const i   = parseInt(e.target.dataset.qindex, 10);
      const val = e.target.value;
      if (isNaN(i)) return;
      if (val.trim().length > 0 && (questions[i].userAnswer || "") === "") {
        answered++;
        updateProgress();
      }
      questions[i].userAnswer = val;
    }, true);
  }

  async function saveQuiz(questions) {
    try {
      const csrf = (document.cookie.match('(^|;)\\s*XSRF-TOKEN\\s*=\\s*([^;]+)')||[]).pop() || '';
      const response = await fetch("../backend/php/save_quiz.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
        credentials: "include",
        body: JSON.stringify({
          title: "AI Quiz",
          questions
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Save failed');
      }
      showToast("💾 Quiz saved to your account.");
    } catch (err) {
      console.warn('Quiz save skipped:', err.message);
    }
  }

  // ===================== PROGRESS =====================
  function updateProgress() {
    const total = questions.length;
    const pct   = total > 0 ? Math.round((answered / total) * 100) : 0;
    const fillEl = document.getElementById("quizProgressFill");
    const pctEl  = document.getElementById("quizProgressPct");
    if (fillEl) fillEl.style.width = pct + "%";
    if (pctEl)  pctEl.textContent  = pct + "%";
  }

  // ===================== SUBMIT =====================
  window.submitQuiz = function () {
    let score = 0;

    questions.forEach((q, i) => {
      const block = document.getElementById("qblock-" + i);

      if (q.type === "mcq" || q.type === "tf") {
        const options = block ? block.querySelectorAll(".option") : [];
        options.forEach(opt => {
          const val = opt.dataset.val;
          opt.classList.remove("correct", "wrong", "selected");
          if (val === q.correct) {
            opt.classList.add("correct");
          } else if (val === q.selected && val !== q.correct) {
            opt.classList.add("wrong");
          }
        });

        if (q.selected === q.correct) score++;

      } else if (q.type === "fill") {
        const input = block ? block.querySelector(".fill-input") : null;
        if (input) {
          const ua = (q.userAnswer || "").toLowerCase().trim();
          const ca = q.answer.toLowerCase().trim();
          if (ua && ua.includes(ca)) {
            score++;
            input.style.borderColor = "var(--accent-green)";
          } else {
            input.style.borderColor = "var(--accent-red)";
            if (!block.querySelector(".hint")) {
              const hint = document.createElement("div");
              hint.style.cssText = "font-size:0.75rem;color:var(--accent-green);margin-top:5px;";
              hint.textContent = "Correct answer: " + q.answer;
              hint.className = "hint";
              input.after(hint);
            }
          }
        }
      }
    });

    const pct = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
    const label = pct >= 80 ? "🎉 Excellent!" : pct >= 60 ? "👍 Good job!" : pct >= 40 ? "📚 Keep studying!" : "💪 Don't give up!";

    const scoreCard = document.getElementById("scoreCard");
    document.getElementById("scoreNum").textContent   = score;
    document.getElementById("scoreDenom").textContent = "/" + questions.length;
    document.getElementById("scoreLabel").textContent = label;
    document.getElementById("scoreFill").style.width  = pct + "%";

    if (scoreCard) scoreCard.style.display = "block";
    scoreCard.scrollIntoView({ behavior: "smooth" });

    showToast("Quiz submitted! Score: " + score + "/" + questions.length);

    const submitBtn = document.getElementById("submitBtn");
    if (submitBtn) submitBtn.disabled = true;
  };

  // ===================== RETRY =====================
  window.retryQuiz = function () {
    const scoreCard = document.getElementById("scoreCard");
    if (scoreCard) scoreCard.style.display = "none";
    answered = 0;
    questions.forEach(q => {
      q.selected   = null;
      q.userAnswer = "";
    });
    setView("quiz");
    renderQuestions();
    updateProgress();
    const submitBtn = document.getElementById("submitBtn");
    if (submitBtn) submitBtn.disabled = false;
    showToast("Quiz reset. Good luck!");
  };

  // ===================== VIEW SWITCHER =====================
  function setView(view) {
    document.getElementById("emptyState").style.display = view === "empty"   ? "flex"  : "none";
    document.getElementById("loading").style.display    = view === "loading" ? "flex"  : "none";
    document.getElementById("quizBody").style.display   = view === "quiz"    ? "block" : "none";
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

  // ===================== NOTIFICATIONS =====================
  const notifBtn = document.getElementById("notifBtn");
  if (notifBtn) {
    notifBtn.addEventListener("click", () => showToast("No new notifications 🔔"));
  }

});