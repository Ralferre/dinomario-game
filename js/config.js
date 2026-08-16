/* =========================================================================
 * DinoMário — Configuração central
 * -------------------------------------------------------------------------
 * Todos os números "mágicos" do jogo vivem aqui. Se você quiser deixar o
 * jogo mais fácil, mais rápido ou mudar as cores, mexa só neste arquivo.
 * ========================================================================= */

const CONFIG = {
  /* Resolução lógica do jogo. O canvas é desenhado sempre neste tamanho e
     depois escalado por CSS para caber em qualquer tela (ver style.css). */
  world: {
    width: 960,            // largura padrão (desktop / paisagem)
    height: 400,           // altura lógica — sempre esta
    groundY: 322,          // linha do chão (topo da grama)

    /* A largura lógica se adapta ao formato da tela: num celular em pé a
       proporção 2.4 deixaria o jogo com ~145px de altura, uma tira fina.
       Estreitando a largura, o jogo fica proporcionalmente mais alto e as
       peças ficam maiores. A altura lógica nunca muda, então a física e a
       jogabilidade são idênticas em qualquer aparelho. */
    minAspect: 1.45,       // celular em pé
    maxAspect: 2.4,        // paisagem / desktop
  },

  hero: {
    x: 130,                // posição fixa do personagem na horizontal
    width: 52,             // caixa de colisão (não é o tamanho do desenho)
    height: 72,
    gravity: 2900,         // px/s²
    jumpVelocity: -1000,   // px/s (negativo = para cima)
    jumpCut: 0.42,         // ao soltar o botão, corta a subida (pulo curto)
    maxFallSpeed: 1600,
    coyoteTime: 0.08,      // tolerância para pular logo após sair do chão
    jumpBuffer: 0.12,      // tolerância para pular pouco antes de aterrissar
  },

  /* Velocidade cresce com o tempo, mas com teto — e o intervalo entre
     obstáculos é medido em SEGUNDOS, não em pixels, então o jogador sempre
     tem tempo de reagir e pular por mais rápido que fique. */
  speed: {
    start: 330,
    max: 760,
    rampPerSecond: 7.5,
  },

  spawn: {
    minGap: 1.05,          // segundos entre obstáculos
    maxGap: 1.9,
    goombaChance: 0.4,     // 40% goomba, 60% tubo
    doubleChance: 0.12,    // chance de dois obstáculos juntos (só em alta velocidade)
    coinChance: 0.7,
  },

  obstacles: {
    pipe: {
      width: 64, height: 88,
      box: { x: 7, y: 0, w: 50, h: 88 },
    },
    goomba: {
      width: 54, height: 46,
      box: { x: 5, y: 6, w: 44, h: 40 },
      extraSpeed: 45,      // anda um pouco mais rápido que o cenário
    },
  },

  coin: {
    size: 30,
    box: { x: 5, y: 5, w: 20, h: 20 },
  },

  audio: {
    /* Trocar a trilha = trocar esta linha. A extensão importa: servidores
       decidem o Content-Type por ela, e o iOS recusa áudio anunciado como
       vídeo. Use .mp3 para arquivos MPEG layer III. */
    musicSrc: 'assets/audios/music_mario.mp3',
    musicVolume: 0.3,
    sfxVolume: 0.22,
  },

  storageKey: 'dinomario.best',

  /* Paleta única — é ela que garante que personagem, inimigos e cenário
     tenham o mesmo padrão visual (requisito de padronização das imagens). */
  palette: {
    ink:        '#1b2430',
    skin:       '#f4c9a0',
    skinShade:  '#dba97e',
    shirt:      '#e0483d',
    shirtDark:  '#b8352c',
    overall:    '#2f6bd8',
    overallDark:'#22509f',
    boot:       '#6d4223',
    bootDark:   '#4d2d16',

    coin:       '#ffcc33',
    coinDark:   '#e0a015',
    coinShine:  '#fff3c4',

    goomba:     '#a9713c',
    goombaDark: '#7d5029',
    goombaFoot: '#4a2f18',

    pipe:       '#3fae52',
    pipeDark:   '#2b7d3a',
    pipeLight:  '#7ed489',

    skyTop:     '#5fb8e6',
    skyBottom:  '#bfe8f7',
    hill:       '#4c9f5e',
    hillDark:   '#3b7f4a',
    bush:       '#39a04f',
    cloud:      '#ffffff',
    ground:     '#c98b4f',
    groundDark: '#a06b3a',
    grass:      '#4fbf5f',
    grassDark:  '#3a9a49',
  },
};
