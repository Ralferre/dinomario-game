/* =========================================================================
 * DinoMário — Motor do jogo
 * -------------------------------------------------------------------------
 * A versão anterior animava tudo com @keyframes do CSS. Isso impedia três
 * coisas que agora são requisito: pausar de verdade, acelerar aos poucos e
 * ter vários objetos em cena. Aqui a posição de cada objeto é calculada em
 * JavaScript, quadro a quadro (requestAnimationFrame), e o CSS volta ao
 * papel dele: só layout.
 * ========================================================================= */

const STATE = {
  READY: 'ready',
  RUNNING: 'running',
  PAUSED: 'paused',
  OVER: 'over',
};

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Caixa de colisão real de um objeto (a caixa é um recorte do sprite). */
function hitbox(obj) {
  const b = obj.box;
  return { x: obj.x + b.x, y: obj.y + b.y, w: b.w, h: b.h };
}

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.W = CONFIG.world.width;
    this.H = CONFIG.world.height;
    this.groundY = CONFIG.world.groundY;

    this.best = Number(localStorage.getItem(CONFIG.storageKey) || 0);
    this.onChange = () => {};      // avisa a UI quando o estado muda

    this.reset();
    this.state = STATE.READY;

    this._lastFrame = 0;
    this._raf = null;
  }

  /**
   * Ajusta a largura lógica da cena. A altura e a física não mudam — só
   * entra menos (ou mais) cenário na tela, como um enquadramento diferente
   * da mesma câmera.
   */
  setViewport(width) {
    this.W = Math.round(width);
  }

  /* --------------------------------------------------------------- setup -- */

  reset() {
    const h = CONFIG.hero;

    this.hero = {
      x: h.x,
      y: this.groundY - h.height,
      w: h.width,
      h: h.height,
      box: { x: 9, y: 4, w: h.width - 18, h: h.height - 4 },
      vx: 0,
      vy: 0,
      onGround: true,
      holding: false,
      coyote: 0,
      buffer: 0,
    };

    this.obstacles = [];
    this.coins = [];
    this.particles = [];

    this.speed = CONFIG.speed.start;
    this.distance = 0;
    this.elapsed = 0;
    this.animTime = 0;
    this.coinCount = 0;
    this.score = 0;
    this.newRecord = false;

    this.spawnTimer = 1.4;
    this.deathTimer = 0;
  }

  /* -------------------------------------------------------- estado / UI -- */

  setState(next) {
    if (this.state === next) return;
    this.state = next;
    this.onChange(next);
  }

  start() {
    if (this.state === STATE.RUNNING) return;
    if (this.state === STATE.PAUSED) return this.resume();
    this.reset();
    this.setState(STATE.RUNNING);
    Sound.unlock();
    Sound.startMusic();
  }

  pause() {
    if (this.state !== STATE.RUNNING) return;
    this.setState(STATE.PAUSED);
    Sound.pauseMusic();
  }

  resume() {
    if (this.state !== STATE.PAUSED) return;
    this.setState(STATE.RUNNING);
    Sound.unlock();
    Sound.startMusic();
  }

  togglePause() {
    if (this.state === STATE.RUNNING) this.pause();
    else if (this.state === STATE.PAUSED) this.resume();
  }

  restart() {
    this.reset();
    this.setState(STATE.RUNNING);
    Sound.unlock();
    Sound.stopMusic();
    Sound.startMusic();
  }

  /* ------------------------------------------------------------- entrada -- */

  pressJump() {
    if (this.state === STATE.READY) return this.start();
    // Durante a animação da queda, ignora o toque — senão um clique nervoso
    // reinicia o jogo antes de o jogador ver o placar.
    if (this.state === STATE.OVER) {
      if (this.deathTimer <= 0) this.restart();
      return;
    }
    if (this.state === STATE.PAUSED) return this.resume();
    if (this.state !== STATE.RUNNING) return;

    this.hero.holding = true;
    this.hero.buffer = CONFIG.hero.jumpBuffer;
  }

  releaseJump() {
    this.hero.holding = false;
    // Pulo curto: soltar cedo corta a subida.
    if (this.hero.vy < 0) this.hero.vy *= CONFIG.hero.jumpCut;
  }

  /* ------------------------------------------------------------ spawning -- */

  /** Espaço livre à frente, para não empilhar obstáculo em cima de moeda. */
  _isFree(rect) {
    for (const o of this.obstacles) {
      const r = { x: o.x - 30, y: 0, w: o.w + 60, h: this.H };
      if (rectsOverlap(rect, r)) return false;
    }
    return true;
  }

  spawnObstacle() {
    const isGoomba = Math.random() < CONFIG.spawn.goombaChance;
    const def = isGoomba ? CONFIG.obstacles.goomba : CONFIG.obstacles.pipe;

    const make = (x) => ({
      type: isGoomba ? 'goomba' : 'pipe',
      x,
      y: this.groundY - def.height,
      w: def.width,
      h: def.height,
      box: def.box,
      extraSpeed: def.extraSpeed || 0,
    });

    this.obstacles.push(make(this.W + 40));

    // Em alta velocidade, às vezes vem um par — mas colado, para caber num
    // pulo só. Nunca dois separados por uma distância impossível.
    const fast = this.speed > CONFIG.speed.start * 1.6;
    if (fast && Math.random() < CONFIG.spawn.doubleChance) {
      this.obstacles.push(make(this.W + 40 + def.width + 6));
    }

    // Intervalo medido em SEGUNDOS: quanto mais rápido o jogo, maior a
    // distância em pixels. É isso que mantém o jogo jogável no fim.
    const { minGap, maxGap } = CONFIG.spawn;
    this.spawnTimer = minGap + Math.random() * (maxGap - minGap);

    if (Math.random() < CONFIG.spawn.coinChance) this.spawnCoins();
  }

  spawnCoins() {
    const size = CONFIG.coin.size;
    const count = 3 + Math.floor(Math.random() * 3);
    const startX = this.W + 40 + 190 + Math.random() * 120;
    const gap = size + 14;

    // Arco: acompanha a trajetória do pulo, então dá para pegar tudo de uma vez.
    const peak = 128 + Math.random() * 34;
    const baseY = this.groundY - 60;

    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = startX + i * gap;
      const y = baseY - Math.sin(t * Math.PI) * peak;
      const rect = { x, y, w: size, h: size };
      if (!this._isFree(rect)) continue;
      this.coins.push({ x, y, size, box: CONFIG.coin.box, collected: false, pop: 0 });
    }
  }

  /* ----------------------------------------------------------- atualiza -- */

  update(dt) {
    // Pausado congela também as animações (moeda girando, etc.).
    if (this.state === STATE.RUNNING || this.state === STATE.OVER) this.animTime += dt;

    if (this.state === STATE.OVER) {
      this.updateDeath(dt);
      return;
    }
    if (this.state !== STATE.RUNNING) return;

    this.elapsed += dt;

    // Aceleração gradual, com teto.
    this.speed = Math.min(
      CONFIG.speed.max,
      CONFIG.speed.start + this.elapsed * CONFIG.speed.rampPerSecond
    );

    const move = this.speed * dt;
    this.distance += move;
    this.score = Math.floor(this.distance / 10);

    this.updateHero(dt);

    // obstáculos
    for (const o of this.obstacles) o.x -= move + o.extraSpeed * dt;
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -80);

    // moedas
    for (const c of this.coins) {
      if (!c.collected) c.x -= move;
      else c.pop += dt;
    }
    this.coins = this.coins.filter((c) => c.x + c.size > -60 && c.pop < 0.45);

    // partículas (brilho da moeda coletada)
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt - move;
      p.y += p.vy * dt;
      p.vy += 900 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    // spawn
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) this.spawnObstacle();

    this.checkCoins();
    this.checkCollision();
  }

  updateHero(dt) {
    const h = this.hero;
    const C = CONFIG.hero;

    h.coyote = h.onGround ? C.coyoteTime : Math.max(0, h.coyote - dt);
    h.buffer = Math.max(0, h.buffer - dt);

    if (h.buffer > 0 && h.coyote > 0) {
      h.vy = C.jumpVelocity;
      h.onGround = false;
      h.coyote = 0;
      h.buffer = 0;
      Sound.jump();
    }

    h.vy = Math.min(C.maxFallSpeed, h.vy + C.gravity * dt);
    h.y += h.vy * dt;

    const floor = this.groundY - h.h;
    if (h.y >= floor) {
      h.y = floor;
      h.vy = 0;
      h.onGround = true;
    } else {
      h.onGround = false;
    }
  }

  /** Animação de derrota: leva um tranco, cai e fica tonto. */
  updateDeath(dt) {
    if (this.deathTimer <= 0) return;
    this.deathTimer -= dt;

    const h = this.hero;
    h.vy = Math.min(CONFIG.hero.maxFallSpeed, h.vy + CONFIG.hero.gravity * dt);
    h.y += h.vy * dt;
    h.x += h.vx * dt;
    h.vx *= 0.88;

    const floor = this.groundY - h.h;
    if (h.y >= floor) {
      h.y = floor;
      h.vy = 0;
      h.vx = 0;
    }
  }

  checkCoins() {
    const hb = hitbox(this.hero);
    for (const c of this.coins) {
      if (c.collected) continue;
      const cb = { x: c.x + c.box.x, y: c.y + c.box.y, w: c.box.w, h: c.box.h };
      if (!rectsOverlap(hb, cb)) continue;

      c.collected = true;
      this.coinCount++;
      Sound.coin();

      for (let i = 0; i < 7; i++) {
        this.particles.push({
          x: c.x + c.size / 2,
          y: c.y + c.size / 2,
          vx: (Math.random() - 0.5) * 190,
          vy: -80 - Math.random() * 170,
          life: 0.4,
        });
      }
    }
  }

  checkCollision() {
    const hb = hitbox(this.hero);

    for (const o of this.obstacles) {
      const ob = hitbox(o);
      if (!rectsOverlap(hb, ob)) continue;

      /* BUG CORRIGIDO: antes o personagem parava DENTRO / na frente do tubo,
         porque a colisão usava números fixos e o sprite tinha 200px de caixa
         com muito espaço vazio. Agora empurramos o obstáculo para fora, de
         modo que ele encoste no herói em vez de atravessá-lo — e o desenho
         do obstáculo acontece DEPOIS do herói, então o tubo aparece à frente,
         como na vida real. */
      const overlap = hb.x + hb.w - ob.x;
      if (overlap > 0) o.x += overlap;

      this.gameOver();
      return;
    }
  }

  gameOver() {
    if (this.state === STATE.OVER) return;

    this.hero.vx = -120;      // tranco para trás
    this.hero.vy = -300;
    this.hero.onGround = false;
    this.deathTimer = 1.2;

    if (this.score > this.best) {
      this.best = this.score;
      this.newRecord = true;
      try { localStorage.setItem(CONFIG.storageKey, String(this.best)); } catch (e) { /* modo privado */ }
    }

    Sound.hit();
    Sound.stopMusic();
    this.setState(STATE.OVER);
  }

  /* ------------------------------------------------------------ desenho -- */

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    drawScenery(ctx, this.distance, this.W, this.H, this.groundY);

    // moedas
    for (const c of this.coins) {
      if (c.collected) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - c.pop / 0.45);
        drawCoin(ctx, c.x, c.y - c.pop * 90, c.size, this.animTime);
        ctx.restore();
      } else {
        drawCoin(ctx, c.x, c.y, c.size, this.animTime);
      }
    }

    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / 0.4);
      ctx.fillStyle = CONFIG.palette.coinShine;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      ctx.globalAlpha = 1;
    }

    // herói ANTES dos obstáculos (ver comentário em checkCollision)
    const h = this.hero;
    let pose = 'run';
    if (this.state === STATE.OVER) pose = 'dizzy';
    else if (!h.onGround) pose = h.vy < 0 ? 'jump' : 'fall';
    const animating = this.state === STATE.RUNNING || this.state === STATE.OVER;
    drawHero(ctx, h.x, h.y, h.w, h.h, pose, animating ? this.animTime : 0.35);

    for (const o of this.obstacles) {
      if (o.type === 'goomba') drawGoomba(ctx, o.x, o.y, o.w, o.h, this.animTime);
      else drawPipe(ctx, o.x, o.y, o.w, o.h);
    }

    this.drawHud();
    this.drawOverlay();
  }

  drawHud() {
    const ctx = this.ctx;

    ctx.save();
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.textBaseline = 'middle';

    // ---- placar (esquerda)
    ctx.textAlign = 'left';
    this._hudText(ctx, `PONTOS ${String(this.score).padStart(5, '0')}`, 20, 30);
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    this._hudText(ctx, `RECORDE ${String(this.best).padStart(5, '0')}`, 20, 56);

    // ---- moedas (canto superior DIREITO, conforme pedido)
    drawCoin(ctx, this.W - 92, 17, 26, this.animTime);
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    this._hudText(ctx, `× ${this.coinCount}`, this.W - 58, 30);

    ctx.restore();
  }

  _hudText(ctx, text, x, y) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,30,45,.55)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, x, y);
  }

  drawOverlay() {
    if (this.state === STATE.RUNNING) return;

    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(12,20,34,.55)';
    ctx.fillRect(0, 0, this.W, this.H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';

    const cx = this.W / 2;

    if (this.state === STATE.READY) {
      ctx.font = 'bold 54px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('DinoMário', cx, this.H / 2 - 46);
      ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('Toque na tela, clique ou aperte Espaço para pular', cx, this.H / 2 + 6);
      ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('▶  Jogar', cx, this.H / 2 + 52);
    }

    if (this.state === STATE.PAUSED) {
      ctx.font = 'bold 46px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('Pausado', cx, this.H / 2 - 14);
      ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('Aperte P ou clique em Continuar', cx, this.H / 2 + 28);
    }

    if (this.state === STATE.OVER) {
      ctx.font = 'bold 48px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('Fim de jogo', cx, this.H / 2 - 62);

      ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`Pontos: ${this.score}    Moedas: ${this.coinCount}`, cx, this.H / 2 - 12);

      ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
      if (this.newRecord) {
        ctx.fillStyle = CONFIG.palette.coin;
        ctx.fillText('Novo recorde!', cx, this.H / 2 + 22);
        ctx.fillStyle = '#fff';
      } else {
        ctx.fillText(`Recorde: ${this.best}`, cx, this.H / 2 + 22);
      }

      ctx.font = 'bold 21px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText('↻  Jogar de novo', cx, this.H / 2 + 66);
    }

    ctx.restore();
  }

  /* --------------------------------------------------------------- loop -- */

  frame(now) {
    const dt = this._lastFrame ? Math.min((now - this._lastFrame) / 1000, 1 / 30) : 0;
    this._lastFrame = now;

    this.update(dt);
    this.draw();

    this._raf = requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    if (this._raf) return;
    this._raf = requestAnimationFrame((t) => {
      this._lastFrame = t;
      this.frame(t);
    });
  }
}
