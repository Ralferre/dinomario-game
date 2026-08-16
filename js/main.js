/* =========================================================================
 * DinoMário — Inicialização, controles e responsividade
 * ========================================================================= */

(function () {
  const canvas = document.getElementById('game');
  const music = document.getElementById('music');

  const btnPlay = document.getElementById('btn-play');
  const btnPause = document.getElementById('btn-pause');
  const btnRestart = document.getElementById('btn-restart');
  const btnSound = document.getElementById('btn-sound');

  Sound.init(music);

  const game = new Game(canvas);

  /* --------------------------------------------------- tela responsiva -- */
  /* O jogo é sempre desenhado em 960×400 (resolução lógica). O canvas é
     esticado por CSS para caber na tela, e aqui só ajustamos a densidade de
     pixels para não ficar borrado em telas retina. Resultado: funciona de
     um celular pequeno a um monitor grande, sem mudar uma linha da lógica. */
  const controls = document.querySelector('.controls');
  const hint = document.querySelector('.hint');
  const root = document.documentElement;

  /** Altura ocupada por botões e dica — o que sobra é do jogo.
      `offsetHeight` já retorna 0 quando o elemento está escondido. */
  function chromeHeight() {
    const c = controls ? controls.offsetHeight : 46;
    const h = hint ? hint.offsetHeight : 0;
    return c + h + 44;   // + espaçamentos e respiro da página
  }

  /** Proporção ideal para o espaço disponível, dentro dos limites. */
  function computeAspect() {
    const availW = root.clientWidth - 24;
    const availH = Math.max(root.clientHeight - chromeHeight(), 150);
    const { minAspect, maxAspect } = CONFIG.world;
    return Math.max(minAspect, Math.min(maxAspect, availW / availH));
  }

  function resize() {
    // 1. define o formato da caixa (o CSS usa estas duas variáveis)
    const aspect = computeAspect();
    root.style.setProperty('--aspect', aspect.toFixed(4));
    root.style.setProperty('--chrome', chromeHeight() + 'px');

    // 2. informa ao jogo quantos pixels lógicos cabem na largura
    const logicalW = Math.round(CONFIG.world.height * aspect);
    game.setViewport(logicalW);

    // 3. casa o buffer do canvas com o tamanho real na tela, respeitando a
    //    densidade de pixels do aparelho (senão fica borrado em retina)
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width || logicalW;
    const scale = cssW / logicalW;

    canvas.width = Math.round(logicalW * scale * dpr);
    canvas.height = Math.round(CONFIG.world.height * scale * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
  }

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  resize();

  /* ------------------------------------------------------------ botões -- */

  function syncButtons(state) {
    // Em pausa quem retoma é o botão Pausar (vira "Continuar"), então o
    // botão Jogar some para não haver dois botões dizendo a mesma coisa.
    btnPlay.hidden = state === STATE.RUNNING || state === STATE.PAUSED;
    btnPlay.textContent = state === STATE.OVER ? 'Jogar de novo' : 'Jogar';
    btnPause.hidden = state !== STATE.RUNNING && state !== STATE.PAUSED;
    btnPause.textContent = state === STATE.PAUSED ? 'Continuar' : 'Pausar';
    btnRestart.disabled = state === STATE.READY;
  }

  game.onChange = syncButtons;
  syncButtons(game.state);

  btnPlay.addEventListener('click', () => { Sound.unlock(); game.start(); });
  btnPause.addEventListener('click', () => { Sound.unlock(); game.togglePause(); });
  btnRestart.addEventListener('click', () => { Sound.unlock(); game.restart(); });
  btnSound.addEventListener('click', () => {
    Sound.unlock();
    const muted = Sound.toggleMute();
    btnSound.textContent = muted ? 'Som: off' : 'Som: on';
    btnSound.setAttribute('aria-pressed', String(muted));
  });

  /* ----------------------------------------------------------- teclado -- */
  /* Antes qualquer tecla fazia pular, e segurar a tecla fazia o personagem
     "voar" (auto-repetição do teclado). Agora só as teclas de ação valem, e
     a repetição é ignorada. */
  const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];

  document.addEventListener('keydown', (e) => {
    if (JUMP_KEYS.includes(e.code)) {
      e.preventDefault();
      if (e.repeat) return;
      Sound.unlock();
      game.pressJump();
      return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      game.togglePause();
      return;
    }
    if (e.code === 'KeyR') {
      e.preventDefault();
      Sound.unlock();
      game.restart();
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      btnSound.click();
    }
  });

  document.addEventListener('keyup', (e) => {
    if (JUMP_KEYS.includes(e.code)) game.releaseJump();
  });

  /* ------------------------------------------------- mouse e toque ----- */
  /* `touchstart` com preventDefault evita o clique fantasma que o navegador
     dispara depois do toque (era isso que causava pulo duplo no celular). */

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Sound.unlock();
    game.pressJump();
  });

  canvas.addEventListener('pointerup', () => game.releaseJump());
  canvas.addEventListener('pointercancel', () => game.releaseJump());
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  /* -------------------------------------------- pausa automática ------- */

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.pause();
  });
  window.addEventListener('blur', () => game.pause());

  game.run();
})();
