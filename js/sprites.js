/* =========================================================================
 * DinoMário — Sprites
 * -------------------------------------------------------------------------
 * Todo o desenho do jogo é feito por código (Canvas 2D), sem arquivos de
 * imagem. Isso resolve dois problemas de uma vez:
 *
 *   1. Padronização: personagem, inimigos e cenário compartilham a MESMA
 *      paleta (CONFIG.palette), então correr, pular e ficar tonto são
 *      sempre o mesmo personagem, nas mesmas cores.
 *   2. Direitos autorais: a arte é original, não usa sprites de terceiros.
 *
 * Convenção: toda função desenha a partir do canto superior esquerdo da
 * CAIXA DE COLISÃO do objeto (x, y), para o desenho nunca "descolar" da
 * física.
 * ========================================================================= */

const P = CONFIG.palette;

/* ---------------------------------------------------------------- utils -- */

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function fillRound(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/* ----------------------------------------------------------------- herói -- */

/* Uma perna, girada a partir do quadril. Usada nas três poses, o que mantém
   o personagem coerente entre correr / pular / cair. */
function drawLeg(ctx, hipX, hipY, angle, length) {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(angle);
  fillRound(ctx, -5, 0, 10, length, 5, P.overallDark);
  fillRound(ctx, -7, length - 6, 16, 10, 4, P.boot);
  fillRound(ctx, -7, length + 1, 16, 4, 2, P.bootDark);
  ctx.restore();
}

function drawArm(ctx, shoulderX, shoulderY, angle, length) {
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(angle);
  fillRound(ctx, -4.5, 0, 9, length, 4.5, P.shirt);
  circle(ctx, 0, length + 2, 5.5, P.skin);
  ctx.restore();
}

function drawHead(ctx, cx, cy, opts) {
  const dizzy = opts && opts.dizzy;

  // rosto
  circle(ctx, cx, cy, 13, P.skin);
  ctx.fillStyle = P.skinShade;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, Math.PI * 0.15, Math.PI * 0.85);
  ctx.fill();

  // boné (cobre a testa, aba para a direita)
  ctx.fillStyle = P.shirt;
  ctx.beginPath();
  ctx.arc(cx, cy - 1, 13.5, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  fillRound(ctx, cx - 2, cy - 6, 20, 6, 3, P.shirtDark);

  // olhos
  if (dizzy) {
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const ex of [cx - 4, cx + 6]) {
      ctx.beginPath();
      ctx.moveTo(ex - 3, cy - 1); ctx.lineTo(ex + 3, cy + 5);
      ctx.moveTo(ex + 3, cy - 1); ctx.lineTo(ex - 3, cy + 5);
      ctx.stroke();
    }
  } else {
    circle(ctx, cx - 3, cy + 2, 2.2, P.ink);
    circle(ctx, cx + 7, cy + 2, 2.2, P.ink);
  }
}

function drawTorso(ctx, x, y, w) {
  // camisa
  fillRound(ctx, x, y, w, 16, 6, P.shirt);
  // macacão + alças
  fillRound(ctx, x + 1, y + 10, w - 2, 22, 5, P.overall);
  ctx.fillStyle = P.overallDark;
  ctx.fillRect(x + 6, y + 2, 5, 12);
  ctx.fillRect(x + w - 11, y + 2, 5, 12);
  circle(ctx, x + 8.5, y + 13, 2.2, P.coin);
  circle(ctx, x + w - 8.5, y + 13, 2.2, P.coin);
}

/* Estrelinhas girando — usadas na pose "tonto". */
function drawStars(ctx, cx, cy, t) {
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + (i * Math.PI * 2) / 3;
    const sx = cx + Math.cos(a) * 20;
    const sy = cy + Math.sin(a) * 7;
    const s = 4 + Math.sin(a * 2) * 1.2;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    ctx.fillStyle = P.coin;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const ang = (k * 4 * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(ang) * s;
      const py = Math.sin(ang) * s;
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Desenha o herói.
 * @param {'run'|'jump'|'fall'|'dizzy'} state
 * @param {number} t  tempo acumulado, em segundos (para animar)
 */
function drawHero(ctx, x, y, w, h, state, t) {
  ctx.save();

  if (state === 'dizzy') {
    // Sentado, caído para trás — nunca "de pé na frente" do obstáculo.
    ctx.translate(x + w / 2, y + h);
    ctx.rotate(-0.32);
    ctx.translate(-w / 2, -h);

    drawLeg(ctx, w / 2 - 6, h - 30, -1.35, 26);
    drawLeg(ctx, w / 2 + 4, h - 30, -1.05, 26);
    drawTorso(ctx, w / 2 - 13, h - 48, 26);
    drawArm(ctx, w / 2 - 13, h - 44, 1.9, 18);
    drawArm(ctx, w / 2 + 13, h - 44, -2.5, 18);
    drawHead(ctx, w / 2 + 2, h - 58, { dizzy: true });
    drawStars(ctx, w / 2 + 2, h - 74, t);

    ctx.restore();
    return;
  }

  const cx = x + w / 2;
  const hipY = y + 44;
  const shoulderY = y + 30;

  if (state === 'run') {
    const phase = t * 13;
    const swing = Math.sin(phase);
    const bob = Math.abs(Math.cos(phase)) * 2.5;

    ctx.translate(0, -bob);
    drawLeg(ctx, cx - 5, hipY, swing * 0.85 - 0.1, 26);
    drawArm(ctx, cx - 12, shoulderY, -swing * 0.9 + 0.2, 17);
    drawTorso(ctx, cx - 13, y + 24, 26);
    drawLeg(ctx, cx + 5, hipY, -swing * 0.85 - 0.1, 26);
    drawArm(ctx, cx + 12, shoulderY, swing * 0.9 + 0.2, 17);
    drawHead(ctx, cx + 1, y + 14, null);
  } else {
    // pulo (pernas recolhidas) e queda (pernas estendidas)
    const rising = state === 'jump';
    const front = rising ? -0.95 : -0.35;
    const back = rising ? 0.55 : 0.15;

    drawLeg(ctx, cx - 5, hipY, back, 26);
    drawArm(ctx, cx - 12, shoulderY, rising ? -2.2 : -1.1, 17);
    drawTorso(ctx, cx - 13, y + 24, 26);
    drawLeg(ctx, cx + 5, hipY, front, 26);
    drawArm(ctx, cx + 12, shoulderY, rising ? 2.2 : 1.1, 17);
    drawHead(ctx, cx + 1, y + 14, null);
  }

  ctx.restore();
}

/* -------------------------------------------------------------- inimigos -- */

function drawGoomba(ctx, x, y, w, h, t) {
  const wobble = Math.sin(t * 11) * 0.13;

  ctx.save();
  ctx.translate(x + w / 2, y + h);
  ctx.rotate(wobble);
  ctx.translate(-w / 2, -h);

  // pés
  const step = Math.sin(t * 11);
  fillRound(ctx, 3 + step * 3, h - 9, 20, 9, 4, P.goombaFoot);
  fillRound(ctx, w - 23 - step * 3, h - 9, 20, 9, 4, P.goombaFoot);

  // corpo (cogumelo)
  ctx.fillStyle = P.goomba;
  ctx.beginPath();
  ctx.moveTo(2, h - 8);
  ctx.quadraticCurveTo(-2, 10, w / 2, 2);
  ctx.quadraticCurveTo(w + 2, 10, w - 2, h - 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = P.goombaDark;
  ctx.beginPath();
  ctx.moveTo(2, h - 8);
  ctx.quadraticCurveTo(w / 2, h - 2, w - 2, h - 8);
  ctx.lineTo(w - 2, h - 14);
  ctx.quadraticCurveTo(w / 2, h - 8, 2, h - 14);
  ctx.closePath();
  ctx.fill();

  // olhos + sobrancelhas bravas
  circle(ctx, w / 2 - 9, h - 24, 5, '#fff');
  circle(ctx, w / 2 + 9, h - 24, 5, '#fff');
  circle(ctx, w / 2 - 8, h - 24, 2.4, P.ink);
  circle(ctx, w / 2 + 8, h - 24, 2.4, P.ink);

  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 14, h - 31); ctx.lineTo(w / 2 - 4, h - 27);
  ctx.moveTo(w / 2 + 14, h - 31); ctx.lineTo(w / 2 + 4, h - 27);
  ctx.stroke();

  ctx.restore();
}

function drawPipe(ctx, x, y, w, h) {
  const bodyX = x + 7;
  const bodyW = w - 14;

  ctx.fillStyle = P.pipe;
  ctx.fillRect(bodyX, y + 18, bodyW, h - 18);
  ctx.fillStyle = P.pipeLight;
  ctx.fillRect(bodyX + 5, y + 18, 8, h - 18);
  ctx.fillStyle = P.pipeDark;
  ctx.fillRect(bodyX + bodyW - 10, y + 18, 10, h - 18);

  fillRound(ctx, x, y, w, 20, 4, P.pipe);
  ctx.fillStyle = P.pipeLight;
  ctx.fillRect(x + 5, y + 3, 8, 14);
  ctx.fillStyle = P.pipeDark;
  ctx.fillRect(x + w - 12, y + 3, 9, 14);
  ctx.strokeStyle = P.pipeDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, 18);
}

/* ---------------------------------------------------------------- moedas -- */

function drawCoin(ctx, x, y, size, t) {
  const r = size / 2;
  const cx = x + r;
  const cy = y + r;
  const spin = Math.abs(Math.cos(t * 4.5));   // achata a moeda = giro

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(Math.max(spin, 0.12), 1);

  circle(ctx, 0, 0, r, P.coinDark);
  circle(ctx, 0, 0, r - 2.5, P.coin);

  ctx.fillStyle = P.coinShine;
  ctx.fillRect(-2, -r + 6, 4, size - 12);

  ctx.restore();
}

/* --------------------------------------------------------------- cenário -- */

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = P.cloud;
  ctx.globalAlpha = 0.9;
  circle(ctx, x, y, 14 * s, P.cloud);
  circle(ctx, x + 16 * s, y + 4 * s, 11 * s, P.cloud);
  circle(ctx, x - 15 * s, y + 5 * s, 10 * s, P.cloud);
  ctx.fillRect(x - 15 * s, y, 31 * s, 10 * s);
  ctx.globalAlpha = 1;
}

/**
 * Cenário com parallax. Tudo é desenhado com módulo da distância, então o
 * loop é matematicamente contínuo — não existe "emenda" visível como havia
 * na animação por CSS.
 */
function drawScenery(ctx, distance, W, H, groundY) {
  // céu
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, P.skyTop);
  sky.addColorStop(1, P.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, groundY);

  // nuvens (parallax lento)
  const cloudSpan = 320;
  const cloudOff = (distance * 0.18) % cloudSpan;
  for (let i = -1; i <= W / cloudSpan + 1; i++) {
    const base = i * cloudSpan - cloudOff;
    drawCloud(ctx, base + 60, 62, 1);
    drawCloud(ctx, base + 210, 108, 0.7);
  }

  // morros
  const hillSpan = 420;
  const hillOff = (distance * 0.3) % hillSpan;
  for (let i = -1; i <= W / hillSpan + 1; i++) {
    const base = i * hillSpan - hillOff;
    ctx.fillStyle = P.hillDark;
    ctx.beginPath();
    ctx.moveTo(base - 40, groundY);
    ctx.quadraticCurveTo(base + 90, groundY - 130, base + 220, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = P.hill;
    ctx.beginPath();
    ctx.moveTo(base + 140, groundY);
    ctx.quadraticCurveTo(base + 270, groundY - 92, base + 400, groundY);
    ctx.closePath();
    ctx.fill();
  }

  // arbustos
  const bushSpan = 260;
  const bushOff = (distance * 0.62) % bushSpan;
  for (let i = -1; i <= W / bushSpan + 1; i++) {
    const base = i * bushSpan - bushOff;
    ctx.fillStyle = P.bush;
    circle(ctx, base + 30, groundY - 8, 16, P.bush);
    circle(ctx, base + 50, groundY - 4, 12, P.bush);
    circle(ctx, base + 12, groundY - 3, 11, P.bush);
    ctx.fillRect(base + 12, groundY - 12, 40, 12);
  }

  // chão
  ctx.fillStyle = P.ground;
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = P.grass;
  ctx.fillRect(0, groundY, W, 10);
  ctx.fillStyle = P.grassDark;
  ctx.fillRect(0, groundY + 8, W, 3);

  // textura do chão (tijolinhos), também em módulo
  const tile = 48;
  const tileOff = distance % tile;
  ctx.fillStyle = P.groundDark;
  for (let i = -1; i <= W / tile + 1; i++) {
    const bx = i * tile - tileOff;
    ctx.fillRect(bx, groundY + 18, 22, 4);
    ctx.fillRect(bx + tile / 2, groundY + 38, 22, 4);
  }
}
