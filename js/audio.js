/* =========================================================================
 * DinoMário — Áudio
 * -------------------------------------------------------------------------
 * Dois canais:
 *
 *   • Música  — arquivo (<audio loop>), iniciada só depois de um clique do
 *               usuário. Navegador nenhum permite autoplay sem interação;
 *               era por isso que a música da versão anterior não tocava.
 *   • Efeitos — gerados na hora com Web Audio API (osciladores). Não são
 *               arquivos, então não pesam no repositório nem têm questão de
 *               direitos autorais.
 * ========================================================================= */

const Sound = {
  ctx: null,
  master: null,
  music: null,
  muted: false,
  _musicWanted: false,

  init(musicElement) {
    this.music = musicElement || null;
    if (this.music) {
      // A trilha vem do config: um lugar só para trocar de música.
      if (CONFIG.audio.musicSrc) this.music.src = CONFIG.audio.musicSrc;
      this.music.loop = true;                        // repetição da música
      this.music.volume = CONFIG.audio.musicVolume;
      // Cinto e suspensório: alguns navegadores ignoram `loop` em certos
      // formatos, então rearmamos na mão também.
      this.music.addEventListener('ended', () => {
        if (this._musicWanted && !this.muted) {
          this.music.currentTime = 0;
          this.music.play().catch(() => {});
        }
      });
    }
  },

  /* O AudioContext só pode nascer dentro de um gesto do usuário. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = CONFIG.audio.sfxVolume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  },

  /** Toca uma nota simples. */
  _tone(freq, start, duration, type = 'square', peak = 1) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  },

  /** Som característico da moeda: duas notas curtas subindo. */
  coin() {
    this._tone(988, 0, 0.08);       // B5
    this._tone(1319, 0.07, 0.22);   // E6
  },

  jump() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, t0);
    osc.frequency.exponentialRampToValueAtTime(760, t0 + 0.12);
    gain.gain.setValueAtTime(0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.18);
  },

  /**
   * Batida no obstáculo — som propositalmente diferente de moeda e pulo:
   * uma pancada grave e curta, seguida de um "escorrega" descendente.
   * A moeda sobe e é aguda; a batida desce e é grave. Dá para saber o que
   * aconteceu sem olhar para a tela.
   */
  hit() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;

    // 1) pancada seca
    const thumpOsc = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thumpOsc.type = 'triangle';
    thumpOsc.frequency.setValueAtTime(180, t0);
    thumpOsc.frequency.exponentialRampToValueAtTime(52, t0 + 0.16);
    thumpGain.gain.setValueAtTime(0.7, t0);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
    thumpOsc.connect(thumpGain).connect(this.master);
    thumpOsc.start(t0);
    thumpOsc.stop(t0 + 0.22);

    // 2) queda desafinada, entrando logo depois
    const fallOsc = this.ctx.createOscillator();
    const fallGain = this.ctx.createGain();
    fallOsc.type = 'square';
    fallOsc.frequency.setValueAtTime(330, t0 + 0.1);
    fallOsc.frequency.exponentialRampToValueAtTime(60, t0 + 0.75);
    fallGain.gain.setValueAtTime(0.0001, t0 + 0.1);
    fallGain.gain.exponentialRampToValueAtTime(0.4, t0 + 0.14);
    fallGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.8);
    fallOsc.connect(fallGain).connect(this.master);
    fallOsc.start(t0 + 0.1);
    fallOsc.stop(t0 + 0.85);
  },

  /* ------------------------------------------------------------- música -- */

  startMusic() {
    this._musicWanted = true;
    if (!this.music || this.muted) return;
    this.music.play().catch(() => {
      /* Se o arquivo não existir ou o navegador recusar, o jogo continua
         normalmente — só sem música. */
    });
  },

  pauseMusic() {
    if (this.music) this.music.pause();
  },

  stopMusic() {
    this._musicWanted = false;
    if (this.music) {
      this.music.pause();
      this.music.currentTime = 0;
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : CONFIG.audio.sfxVolume;
    if (this.muted) this.pauseMusic();
    else if (this._musicWanted) this.startMusic();
    return this.muted;
  },
};
