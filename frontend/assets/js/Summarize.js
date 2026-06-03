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
  let extractedText = "";
  let currentUploadId = null;

  // ===================== FILE UPLOAD =====================
  const fileInput  = document.getElementById("fileInput");
  const uploadZone = document.getElementById("uploadZone");
  const fileChip   = document.getElementById("fileChip");
  const fileChipNm = document.getElementById("fileChipName");
  const removeFile = document.getElementById("removeFile");
  const fileMeta   = document.getElementById("fileMeta");
  const useAIMode  = document.getElementById("useAIMode");

  // Click zone → open dialog
  uploadZone.addEventListener("click", (e) => {
    if (e.target.id === "removeFile" || e.target.closest("#removeFile")) return;
    fileInput.value = "";
    fileInput.click();
  });

  // Drag & drop
  uploadZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadZone.classList.add("drag-over");
  });

  uploadZone.addEventListener("dragleave", () => {
    uploadZone.classList.remove("drag-over");
  });

  uploadZone.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadZone.classList.remove("drag-over");
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  });

  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) processFile(file);
  });

  removeFile.addEventListener("click", (e) => {
    e.stopPropagation();
    resetUpload();
    showToast("File removed.");
  });

  async function processFile(file) {
    const ext = file.name.split(".").pop().toLowerCase();

    // Show loading in upload zone
    uploadZone.querySelector(".upload-zone-inner").innerHTML = `
      <i class="fa-solid fa-circle-notch fa-spin" style="color:var(--accent)"></i>
      <span class="uz-title">Reading file...</span>
    `;

    try {
      let text = "";

      if (ext === "txt" || ext === "md") {
        text = await file.text();

      } else if (ext === "pdf") {
        const buffer = await file.arrayBuffer();
        const pdf    = await pdfjsLib.getDocument({ data: buffer }).promise;
        for (let i = 1; i <= pdf.numPages; i++) {
          const page    = await pdf.getPage(i);
          const content = await page.getTextContent();
          text += content.items.map(item => item.str).join(" ") + " ";
        }

      } else if (ext === "docx") {
        const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        text = res.value;

      } else {
        showToast("⚠️ Unsupported file type. Use .txt, .pdf, or .docx");
        resetUploadZone();
        return;
      }

      text = text.replace(/\s+/g, " ").trim();

      if (!text || text.length < 20) {
        showToast("⚠️ File appears to be empty or too short.");
        resetUploadZone();
        return;
      }

      extractedText = text;

      uploadFile(file).catch(() => {});

      // Show file chip
      fileChipNm.textContent = file.name;
      fileChip.style.display = "flex";

      // Show meta
      const words = countWords(text);
      document.getElementById("fileWordCount").innerHTML = `<i class="fa-solid fa-font"></i> ${words} words`;
      document.getElementById("fileCharCount").innerHTML = `<i class="fa-solid fa-keyboard"></i> ${text.length.toLocaleString()} chars`;
      fileMeta.style.display = "flex";

      showToast("✅ File loaded: " + file.name);

    } catch (err) {
      showToast("❌ Failed to read file. Try again.");
      console.error(err);
    }

    resetUploadZone();
  }

  async function uploadFile(file) {
    currentUploadId = null;
    const formData = new FormData();
    formData.append('file', file);

    const csrf = (document.cookie.match('(^|;)\\s*XSRF-TOKEN\\s*=\\s*([^;]+)')||[]).pop() || '';
    const response = await fetch("../backend/php/upload.php", {
      method: "POST",
      credentials: "include",
      headers: { 'X-CSRF-Token': csrf },
      body: formData
    });

    if (!response.ok) {
      throw new Error('Upload failed: ' + response.status);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Upload failed');
    }

    currentUploadId = data.upload_id;
    showToast("📤 File uploaded to server.");
  }

  function resetUploadZone() {
    uploadZone.querySelector(".upload-zone-inner").innerHTML = `
      <i class="fa-solid fa-cloud-arrow-up"></i>
      <span class="uz-title">Drop your file here</span>
      <span class="uz-sub">or click to browse</span>
    `;
  }

  function resetUpload() {
    extractedText = "";
    fileInput.value = "";
    fileChip.style.display = "none";
    fileMeta.style.display = "none";
    resetUploadZone();
    setView("empty");
    document.getElementById("statsCard").style.display = "none";
  }

  // ===================== SUMMARIZE =====================
  window.runSummarize = async function () {
    if (!extractedText) {
      showToast("⚠️ Please upload a file first!");
      return;
    }

    const mode   = document.getElementById("outputMode").value;
    const length = document.getElementById("summaryLength").value;
    const btn    = document.getElementById("summarizeBtn");
    const aiMode = useAIMode ? useAIMode.checked : false;

    btn.disabled = true;
    setView("loading");

    if (aiMode) {
      try {
        const result = await fetchAIAnalysis(extractedText, length);
        if (result.keywords && result.bullets) {
          renderResults(mode, result.keywords, result.bullets);
          updateStats(extractedText, result.keywords, result.bullets);
          if (!result.saved) {
            saveSummary(result.bullets.join("\n"), result.keywords, result.bullets).catch(() => {});
          }
          showToast("🤖 AI summary ready!");
        } else {
          throw new Error('AI response missing summary data');
        }
      } catch (err) {
        console.error(err);
        showToast("⚠️ AI mode failed, using local summarizer.");
        fallbackSummarize(mode, length, btn);
      }
    } else {
      fallbackSummarize(mode, length, btn);
    }
  };

  function fallbackSummarize(mode, length, btn) {
    const limitMap = { short: 5, medium: 10, long: 15 };
    const limit    = limitMap[length] || 10;

    const keywords = extractKeywords(extractedText, limit);
    const bullets  = extractBullets(extractedText, limit);

    renderResults(mode, keywords, bullets);
    updateStats(extractedText, keywords, bullets);
    saveSummary(bullets.join("\n"), keywords, bullets).catch(() => {});

    btn.disabled = false;
    showToast("✅ Summary generated!");
  }

  async function fetchAIAnalysis(text, lengthSetting) {
    const csrf = (document.cookie.match('(^|;)\\s*XSRF-TOKEN\\s*=\\s*([^;]+)')||[]).pop() || '';
    const response = await fetch("../backend/php/ai_process.php", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
      credentials: "include",
      body: JSON.stringify({
        feature: "summary",
        text,
        length: lengthSetting,
        save: true,
      })
    });

    if (!response.ok) {
      throw new Error(`AI request failed: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'AI processing error');
    }

    return {
      keywords: data.keywords || [],
      bullets: data.bullets || [],
      saved: data.saved === true
    };
  }

  async function saveSummary(content, keywords, bullets) {
    try {
      const csrf = (document.cookie.match('(^|;)\\s*XSRF-TOKEN\\s*=\\s*([^;]+)')||[]).pop() || '';
      const response = await fetch("../backend/php/save_summary.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
        credentials: "include",
        body: JSON.stringify({
          feature: "summary",
          content,
          keywords,
          bullets
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Save failed');
      }
      showToast("💾 Summary saved to your account.");
    } catch (err) {
      console.warn('Summary save skipped:', err.message);
    }
  }

  // ===================== KEYWORD EXTRACTION =====================
  function extractKeywords(text, limit) {
    // Stopwords list
    const stopwords = new Set([
      "the","a","an","and","or","but","in","on","at","to","for","of","with",
      "by","from","up","about","into","through","during","is","are","was","were",
      "be","been","being","have","has","had","do","does","did","will","would",
      "could","should","may","might","shall","can","need","dare","ought","used",
      "it","its","this","that","these","those","i","you","he","she","we","they",
      "me","him","her","us","them","my","your","his","our","their","what","which",
      "who","when","where","why","how","all","both","each","few","more","most",
      "other","some","such","no","not","only","same","so","than","too","very",
      "just","also","well","one","two","new","good","also","as","if","then",
      "there","here","than","any","each","much","now","after","before","between"
    ]);

    // Tokenize and clean
    const words = text
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter(w => w.length > 3 && !stopwords.has(w));

    // Count frequency
    const freq = {};
    words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });

    // Sort by frequency, pick top N
    const sorted = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([word]) => word);

    return sorted;
  }

  // ===================== BULLET EXTRACTION =====================
  function extractBullets(text, limit) {
    // Split into sentences
    const sentences = text
      .replace(/([.?!])\s+/g, "$1|")
      .split("|")
      .map(s => s.trim())
      .filter(s => s.length > 30 && s.split(" ").length > 5);

    if (sentences.length === 0) return [];

    // Score: longer + earlier sentences score higher
    const scored = sentences.map((s, i) => ({
      text: s.replace(/[.?!]+$/, ""),
      score: s.split(" ").length + (i === 0 ? 15 : 0) + (i < 3 ? 8 : 0)
    }));

    // Sort by score, pick top N, re-order by original position
    const top = scored
      .slice()
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .sort((a, b) => sentences.indexOf(a.text + ".") - sentences.indexOf(b.text + "."));

    return top.map(s => s.text);
  }

  // ===================== RENDER RESULTS =====================
  const colors = ["kw-blue", "kw-green", "kw-purple", "kw-amber", "kw-red"];

  function renderResults(mode, keywords, bullets) {
    const kwSection  = document.getElementById("keywordsSection");
    const blSection  = document.getElementById("bulletsSection");
    const kwWrap     = document.getElementById("keywordsWrap");
    const blList     = document.getElementById("bulletsList");

    kwSection.style.display = "none";
    blSection.style.display = "none";

    if (mode === "keywords" || mode === "both") {
      kwWrap.innerHTML = keywords.map((kw, i) => `
        <span class="keyword-tag ${colors[i % colors.length]}" style="animation-delay:${i * 40}ms">
          ${kw}
        </span>
      `).join("");
      document.getElementById("keywordsCount").textContent = keywords.length;
      kwSection.style.display = "block";
    }

    if (mode === "bullets" || mode === "both") {
      blList.innerHTML = bullets.map((b, i) => `
        <li style="animation-delay:${i * 50}ms">
          <span class="bullet-dot"></span>
          <span>${b}</span>
        </li>
      `).join("");
      document.getElementById("bulletsCount").textContent = bullets.length;
      blSection.style.display = "block";
    }

    setView("result");
  }

  // ===================== UPDATE STATS =====================
  function updateStats(text, keywords, bullets) {
    const words = countWords(text);
    document.getElementById("statInput").textContent    = words.toLocaleString();
    document.getElementById("statKeywords").textContent = keywords.length;
    document.getElementById("statBullets").textContent  = bullets.length;

    const outputWords = keywords.join(" ").split(" ").length + bullets.join(" ").split(" ").length;
    const reduction   = words > 0 ? Math.round((1 - outputWords / words) * 100) + "%" : "—";
    document.getElementById("statReduction").textContent = reduction;

    document.getElementById("statsCard").style.display = "block";
  }

  // ===================== COPY SECTION =====================
  window.copySection = function (section) {
    let text = "";

    if (section === "keywords") {
      const tags = document.querySelectorAll(".keyword-tag");
      text = Array.from(tags).map(t => t.textContent.trim()).join(", ");
    } else {
      const items = document.querySelectorAll(".bullets-list li span:last-child");
      text = Array.from(items).map((t, i) => `${i + 1}. ${t.textContent.trim()}`).join("\n");
    }

    if (!text) return;

    navigator.clipboard.writeText(text).then(() => {
      showToast("✅ Copied to clipboard!");
    }).catch(() => {
      showToast("❌ Copy failed. Try again.");
    });
  };

  // ===================== VIEW SWITCHER =====================
  function setView(view) {
    document.getElementById("emptyState").style.display   = view === "empty"   ? "flex"  : "none";
    document.getElementById("loadingState").style.display = view === "loading" ? "flex"  : "none";
    document.getElementById("resultArea").style.display   = view === "result"  ? "block" : "none";
  }

  // ===================== HELPERS =====================
  function countWords(text) {
    return text.trim().split(/\s+/).filter(w => w.length > 0).length;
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

  // Notifications
  const notifBtn = document.getElementById("notifBtn");
  if (notifBtn) {
    notifBtn.addEventListener("click", () => showToast("No new notifications 🔔"));
  }

});