(function(){
    function broadcastTheme(theme, source, role) {
      const targets = [window.frames['navFrame'], window.frames['mainFrame']];
      targets.forEach(frame => {
        if (frame && frame !== source) {
          try {
            frame.postMessage({ type: 'studycraft-theme', theme, role }, '*');
          } catch (e) {
            // ignore when frame is unavailable
          }
        }
      });
    }

    window.addEventListener('message', (event) => {
      if (!event.data || event.data.type !== 'studycraft-theme') return;
      broadcastTheme(event.data.theme, event.source, event.data.role);
    });
  })();