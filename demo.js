(() => {
  const panel = document.getElementById('gamePanel');
  const placeholder = document.getElementById('gamePlaceholder');
  const loading = document.getElementById('gameLoading');
  const viewport = document.getElementById('gameViewport');
  const status = document.getElementById('gameStatus');
  const actions = document.getElementById('gameActions');
  let frame = null;

  function startGame() {
    if (frame) {
      panel.scrollIntoView({block: 'center'});
      frame.focus();
      return;
    }
    placeholder.hidden = true;
    loading.hidden = false;
    // Give A-Frame its real viewport dimensions while it initializes.
    viewport.hidden = false;
    status.textContent = 'Opening the game. Large 3D assets may take a moment.';
    frame = document.createElement('iframe');
    frame.title = 'Playable Lighthouse game';
    frame.setAttribute('allow', 'autoplay; fullscreen');
    frame.setAttribute('allowfullscreen', '');
    frame.addEventListener('load', () => {
      loading.hidden = true;
      viewport.hidden = false;
      actions.hidden = false;
      status.textContent = 'Click inside the game to begin or continue. Use Fullscreen for the best experience.';
    });
    frame.src = 'index.html';
    viewport.appendChild(frame);
    panel.scrollIntoView({block: 'center'});
  }

  document.querySelectorAll('[data-play]').forEach(link => {
    link.addEventListener('click', event => {
      // Preserve ordinary link behaviour when the visitor wants a separate tab.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      startGame();
    });
  });

  document.getElementById('fullScreen').addEventListener('click', async () => {
    if (!frame) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (panel.requestFullscreen) await panel.requestFullscreen();
      else throw new Error('Fullscreen not supported');
      frame.focus();
    } catch (_) {
      status.textContent = 'Fullscreen is unavailable in this browser. Use “Open in a new tab” above.';
    }
  });

  document.getElementById('restartGame').addEventListener('click', () => {
    if (!frame) return;
    frame.remove();
    frame = null;
    viewport.hidden = true;
    actions.hidden = true;
    startGame();
  });
})();
