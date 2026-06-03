document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('uploadForm');
  const fileInput = document.getElementById('uploadFile');
  const featureSel = document.getElementById('uploadFeature');
  const lengthSel = document.getElementById('uploadLength');
  const saveChk = document.getElementById('uploadSave');
  const resultBox = document.getElementById('uploadResult');

  function showResult(msg, isError) {
    resultBox.textContent = msg;
    resultBox.style.color = isError ? '#b00020' : '#0b6623';
    if (window.showToast) window.showToast(msg);
  }

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    resultBox.textContent = '';

    const csrf = (document.cookie.match('(^|;)\\s*XSRF-TOKEN\\s*=\\s*([^;]+)')||[]).pop() || '';

    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      showResult('Please select a file to upload.', true);
      return;
    }

    const fd = new FormData();
    fd.append('file', file);

    try {
      showResult('Uploading file...');
      const upRes = await fetch('../backend/php/upload.php', {
        method: 'POST',
        body: fd,
        credentials: 'include',
        headers: { 'X-CSRF-Token': csrf }
      });
      const upJson = await upRes.json();
      if (!upJson.success) {
        showResult('Upload failed: ' + (upJson.message || 'unknown'), true);
        return;
      }

      showResult('Processing file...');
      const procRes = await fetch('../backend/php/process_upload.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        credentials: 'include',
        body: JSON.stringify({ upload_id: upJson.upload_id })
      });
      const procJson = await procRes.json();
      if (!procJson.success) {
        showResult('Processing failed: ' + (procJson.message || 'unknown'), true);
        return;
      }

      const text = procJson.text || '';
      if (!text) {
        showResult('No text extracted from file. Try a supported format (txt, md, html).', true);
        return;
      }

      showResult('Generating AI output...');
      const aiRes = await fetch('../backend/php/ai_process.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        credentials: 'include',
        body: JSON.stringify({ text, feature: featureSel.value, length: lengthSel.value, save: saveChk.checked })
      });
      const aiJson = await aiRes.json();
      if (!aiJson || !aiJson.success) {
        showResult('AI generation failed.', true);
        return;
      }

      // Present a compact summary of results
      let out = '';
      if (aiJson.feature === 'summary') {
        out += '\nKeywords: ' + (aiJson.keywords ? aiJson.keywords.join(', ') : '—') + '\n\nBullets:\n';
        (aiJson.bullets || []).slice(0,10).forEach(b => out += '• ' + b + '\n');
      } else if (aiJson.feature === 'flashcards') {
        out += 'Flashcards:\n';
        (aiJson.cards || []).slice(0,20).forEach((c,i) => out += (i+1) + '. Q: ' + (c.question||c.q||'') + ' — A: ' + (c.answer||c.a||'') + '\n');
      } else if (aiJson.feature === 'quiz') {
        out += 'Questions:\n';
        (aiJson.questions || []).slice(0,20).forEach((q,i) => out += (i+1) + '. ' + (q.question||q.prompt||'') + '\n');
      } else if (aiJson.notes) {
        out += aiJson.notes;
      }

      resultBox.textContent = out || JSON.stringify(aiJson, null, 2);
      showResult('Generation complete. Saved: ' + (aiJson.saved ? 'yes' : 'no'));
    } catch (err) {
      console.error(err);
      showResult('Unexpected error: ' + err.message, true);
    }
  });
});
