// ============================================================
// MARIO BROS GAME - Pure Vanilla JS + Canvas 2D
// ============================================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const CANVAS_W = 800;
const CANVAS_H = 400;
const GRAVITY = 0.5;
const GROUND_Y = 360;

// ============================================================
// INPUT HANDLER
// ============================================================
const keys = {};
const keysPressed = {};

document.addEventListener('keydown', (e) => {
  if (!keys[e.code]) keysPressed[e.code] = true;
  keys[e.code] = true;
  // Prevent page scrolling
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) {
    e.preventDefault();
  }
});
document.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

function isKeyPressed(code) {
  const p = keysPressed[code];
  keysPressed[code] = false;
  return p;
}

// ============================================================
// FLOATING TEXT (score popups)
// ============================================================
class FloatingText {
  constructor(x, y, text, color = '#FFD700') {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.vy = -1.5;
    this.alpha = 1;
    this.dead = false;
  }
  update() {
    this.y += this.vy;
    this.alpha -= 0.02;
    if (this.alpha <= 0) this.dead = true;
  }
  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.font = "bold 12px 'Press Start 2P', 'Courier New'";
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

// ============================================================
// COIN CLASS
// ============================================================
class Coin {
  constructor(x, y, animated = false) {
    this.x = x;
    this.y = y;
    this.width = 16;
    this.height = 16;
    this.collected = false;
    this.animated = animated; // coin from ? block
    this.vy = animated ? -6 : 0;
    this.startY = y;
    this.alpha = 1;
    this.dead = false;
    this.bobTimer = Math.random() * Math.PI * 2;
  }
  update() {
    if (this.animated) {
      this.vy += GRAVITY * 0.4;
      this.y += this.vy;
      if (this.y >= this.startY) {
        this.dead = true;
      }
    } else {
      this.bobTimer += 0.05;
    }
  }
  draw() {
    if (this.collected || this.dead) return;
    const drawY = this.animated ? this.y : this.y + Math.sin(this.bobTimer) * 3;
    ctx.save();
    // Outer circle
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(this.x + 8, drawY + 8, 8, 0, Math.PI * 2);
    ctx.fill();
    // Inner circle
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.arc(this.x + 8, drawY + 8, 5, 0, Math.PI * 2);
    ctx.fill();
    // Shine
    ctx.fillStyle = '#FFFFE0';
    ctx.beginPath();
    ctx.arc(this.x + 5, drawY + 5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }
}

// ============================================================
// BLOCK (? block) CLASS
// ============================================================
class Block {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 32;
    this.height = 32;
    this.hit = false;
    this.bounceTimer = 0;
    this.originalY = y;
  }
  update() {
    if (this.bounceTimer > 0) {
      this.bounceTimer -= 1;
      if (this.bounceTimer > 5) {
        this.y = this.originalY - 6;
      } else {
        this.y = this.originalY;
      }
    }
  }
  trigger() {
    if (!this.hit) {
      this.hit = true;
      this.bounceTimer = 10;
      return true;
    }
    return false;
  }
  draw() {
    // Box
    ctx.fillStyle = this.hit ? '#8B7355' : '#FFD700';
    ctx.fillRect(this.x, this.y, this.width, this.height);
    // Border
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x, this.y, this.width, this.height);
    if (!this.hit) {
      // Question mark
      ctx.fillStyle = '#8B4513';
      ctx.font = "bold 18px 'Press Start 2P', 'Courier New'";
      ctx.textAlign = 'center';
      ctx.fillText('?', this.x + this.width / 2, this.y + this.height - 8);
      ctx.textAlign = 'left';
    } else {
      // Dots pattern
      ctx.fillStyle = '#6B5335';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillRect(this.x + 5 + c * 8, this.y + 5 + r * 8, 3, 3);
        }
      }
    }
  }
  getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }
}

// ============================================================
// PLATFORM CLASS
// ============================================================
class Platform {
  constructor(x, y, width, height = 16) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }
  draw() {
    const tileW = 32;
    const tiles = Math.ceil(this.width / tileW);
    for (let i = 0; i < tiles; i++) {
      const tx = this.x + i * tileW;
      const tw = Math.min(tileW, this.x + this.width - tx);
      // Main tile
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(tx, this.y, tw, this.height);
      // Top highlight
      ctx.fillStyle = '#A0522D';
      ctx.fillRect(tx, this.y, tw, 4);
      // Grid lines
      ctx.strokeStyle = '#6B3010';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx, this.y, tw, this.height);
    }
  }
  getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }
}

// ============================================================
// PIPE CLASS
// ============================================================
class Pipe {
  constructor(x, y, height = 80) {
    this.x = x;
    this.y = y;
    this.width = 48;
    this.height = height;
  }
  draw() {
    // Body
    ctx.fillStyle = '#228B22';
    ctx.fillRect(this.x + 4, this.y + 20, this.width - 8, this.height - 20);
    // Body highlight
    ctx.fillStyle = '#32CD32';
    ctx.fillRect(this.x + 6, this.y + 20, 8, this.height - 20);
    // Head
    ctx.fillStyle = '#228B22';
    ctx.fillRect(this.x, this.y, this.width, 20);
    // Head highlight
    ctx.fillStyle = '#32CD32';
    ctx.fillRect(this.x + 2, this.y + 2, 10, 16);
    // Border
    ctx.strokeStyle = '#006400';
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x, this.y, this.width, 20);
    ctx.strokeRect(this.x + 4, this.y + 20, this.width - 8, this.height - 20);
  }
  getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }
}

// ============================================================
// GROUND CLASS
// ============================================================
class Ground {
  constructor() {
    this.x = 0;
    this.y = GROUND_Y;
    this.width = CANVAS_W;
    this.height = CANVAS_H - GROUND_Y;
  }
  draw() {
    const tileW = 32;
    const tileH = 32;
    const cols = Math.ceil(this.width / tileW);
    const rows = Math.ceil(this.height / tileH);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = r === 0 ? '#228B22' : '#8B4513';
        ctx.fillRect(this.x + c * tileW, this.y + r * tileH, tileW, tileH);
        if (r === 0) {
          ctx.fillStyle = '#32CD32';
          ctx.fillRect(this.x + c * tileW + 2, this.y + 2, tileW - 4, 6);
        }
        ctx.strokeStyle = r === 0 ? '#006400' : '#6B3010';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x + c * tileW, this.y + r * tileH, tileW, tileH);
      }
    }
  }
  getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }
}

// ============================================================
// GOOMBA CLASS
// ============================================================
class Goomba {
  constructor(x, y, minX, maxX) {
    this.x = x;
    this.y = y;
    this.width = 28;
    this.height = 28;
    this.vx = -1.2;
    this.vy = 0;
    this.minX = minX;
    this.maxX = maxX;
    this.dead = false;
    this.dying = false;
    this.dyingTimer = 0;
    this.walkTimer = 0;
    this.onGround = false;
  }
  update(platforms, ground) {
    if (this.dying) {
      this.dyingTimer--;
      if (this.dyingTimer <= 0) this.dead = true;
      return;
    }
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    this.walkTimer++;
    this.onGround = false;
    // Ground collision
    const gb = this.getBounds();
    const groundB = ground.getBounds();
    if (gb.y + gb.height >= groundB.y && this.vy >= 0) {
      this.y = groundB.y - this.height;
      this.vy = 0;
      this.onGround = true;
    }
    // Platform collision
    for (const plat of platforms) {
      const pb = plat.getBounds();
      if (this.collides(this.getBounds(), pb)) {
        if (this.vy >= 0 && gb.y + gb.height - this.vy <= pb.y + 4) {
          this.y = pb.y - this.height;
          this.vy = 0;
          this.onGround = true;
        }
      }
    }
    // Boundary reversal
    if (this.x <= this.minX) {
      this.x = this.minX;
      this.vx = Math.abs(this.vx);
    }
    if (this.x + this.width >= this.maxX) {
      this.x = this.maxX - this.width;
      this.vx = -Math.abs(this.vx);
    }
  }
  stomp() {
    this.dying = true;
    this.dyingTimer = 30;
  }
  collides(a, b) {
    return a.x < b.x + b.width &&
           a.x + a.width > b.x &&
           a.y < b.y + b.height &&
           a.y + a.height > b.y;
  }
  draw() {
    if (this.dead) return;
    const x = this.x;
    const y = this.y;
    if (this.dying) {
      // Flat squished goomba
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(x, y + this.height - 10, this.width, 10);
      return;
    }
    const leg = Math.floor(this.walkTimer / 10) % 2;
    // Body
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.arc(x + this.width / 2, y + 14, 14, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#FFF';
    ctx.fillRect(x + 4, y + 8, 7, 6);
    ctx.fillRect(x + 17, y + 8, 7, 6);
    // Pupils (angry look)
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 7, y + 10, 3, 4);
    ctx.fillRect(x + 20, y + 10, 3, 4);
    // Eyebrows (angry)
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 8);
    ctx.lineTo(x + 11, y + 11);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 17, y + 11);
    ctx.lineTo(x + 25, y + 8);
    ctx.stroke();
    // Feet
    ctx.fillStyle = '#4A2500';
    if (leg === 0) {
      ctx.fillRect(x + 2, y + 22, 10, 6);
      ctx.fillRect(x + 16, y + 20, 10, 6);
    } else {
      ctx.fillRect(x + 2, y + 20, 10, 6);
      ctx.fillRect(x + 16, y + 22, 10, 6);
    }
  }
  getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }
}

// ============================================================
// MARIO CLASS
// ============================================================
class Mario {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 28;
    this.height = 36;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.walkTimer = 0;
    this.facing = 1; // 1 = right, -1 = left
    this.invincible = false;
    this.invincibleTimer = 0;
    this.blinkOn = true;
    this.blinkTimer = 0;
    this.lives = 3;
    this.score = 0;
    this.coins = 0;
    this.dead = false;
    this.deathVy = -10;
  }
  update(platforms, ground, goombas, coins, blocks, pipes, floatingTexts) {
    if (this.dead) {
      // Death animation
      this.vy += GRAVITY * 0.8;
      this.y += this.vy;
      return;
    }
    // Input
    const moveSpeed = 3.5;
    const jumpForce = -10;
    if (keys['ArrowLeft'] || keys['KeyA']) {
      this.vx = -moveSpeed;
      this.facing = -1;
    } else if (keys['ArrowRight'] || keys['KeyD']) {
      this.vx = moveSpeed;
      this.facing = 1;
    } else {
      this.vx *= 0.8;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }
    const jumpPressed = isKeyPressed('ArrowUp') || isKeyPressed('KeyW') || isKeyPressed('Space');
    if (jumpPressed && this.onGround) {
      this.vy = jumpForce;
      this.onGround = false;
    }
    // Gravity
    this.vy += GRAVITY;
    if (this.vy > 14) this.vy = 14;
    // Move X
    this.x += this.vx;
    // Clamp X
    if (this.x < 0) this.x = 0;
    if (this.x + this.width > CANVAS_W) this.x = CANVAS_W - this.width;
    // Move Y
    this.y += this.vy;
    this.onGround = false;
    // Ground collision
    const mb = this.getBounds();
    const groundB = ground.getBounds();
    if (mb.y + mb.height >= groundB.y && this.vy >= 0) {
      this.y = groundB.y - this.height;
      this.vy = 0;
      this.onGround = true;
    }
    // Platform collisions
    for (const plat of platforms) {
      const pb = plat.getBounds();
      const mario_b = this.getBounds();
      if (this.rectsOverlap(mario_b, pb)) {
        // Landing on top
        if (this.vy >= 0 && mario_b.y + mario_b.height - this.vy <= pb.y + 6) {
          this.y = pb.y - this.height;
          this.vy = 0;
          this.onGround = true;
        }
      }
    }
    // Block collisions
    for (const block of blocks) {
      const bb = block.getBounds();
      const mario_b = this.getBounds();
      if (this.rectsOverlap(mario_b, bb)) {
        // Hit from below
        if (this.vy < 0 && mario_b.y >= bb.y + bb.height - 8) {
          this.vy = 2;
          this.y = bb.y + bb.height;
          const triggered = block.trigger();
          if (triggered) {
            // Spawn animated coin above block
            const c = new Coin(block.x + 8, block.y - 20, true);
            coins.push(c);
            this.coins++;
            this.score += 50;
            floatingTexts.push(new FloatingText(block.x, block.y - 20, '+50', '#FFD700'));
          }
        } else if (this.vy >= 0 && mario_b.y + mario_b.height - this.vy <= bb.y + 6) {
          this.y = bb.y - this.height;
          this.vy = 0;
          this.onGround = true;
        }
      }
    }
    // Pipe collisions
    for (const pipe of pipes) {
      const pb = pipe.getBounds();
      const mario_b = this.getBounds();
      if (this.rectsOverlap(mario_b, pb)) {
        // From the top
        if (this.vy >= 0 && mario_b.y + mario_b.height - this.vy <= pb.y + 6) {
          this.y = pb.y - this.height;
          this.vy = 0;
          this.onGround = true;
        } else if (mario_b.x + mario_b.width > pb.x && mario_b.x < pb.x) {
          this.x = pb.x - this.width;
          this.vx = 0;
        } else if (mario_b.x < pb.x + pb.width && mario_b.x + mario_b.width > pb.x + pb.width) {
          this.x = pb.x + pb.width;
          this.vx = 0;
        }
      }
    }
    // Coin collection
    for (const coin of coins) {
      if (!coin.collected && !coin.dead && !coin.animated) {
        if (this.rectsOverlap(this.getBounds(), coin.getBounds())) {
          coin.collected = true;
          this.coins++;
          this.score += 100;
          floatingTexts.push(new FloatingText(coin.x, coin.y - 10, '+100', '#FFD700'));
        }
      }
    }
    // Goomba interactions
    if (!this.invincible) {
      for (const goomba of goombas) {
        if (goomba.dead || goomba.dying) continue;
        const gb = goomba.getBounds();
        const mario_b = this.getBounds();
        if (this.rectsOverlap(mario_b, gb)) {
          // Stomp (Mario falling onto goomba)
          if (this.vy > 0 && mario_b.y + mario_b.height - this.vy <= gb.y + 10) {
            goomba.stomp();
            this.vy = -6;
            this.score += 200;
            floatingTexts.push(new FloatingText(goomba.x, goomba.y - 10, '+200', '#FF6600'));
          } else {
            // Mario gets hit
            this.getHit();
            break;
          }
        }
      }
    }
    // Walk animation
    if (this.vx !== 0) this.walkTimer++;
    // Invincibility
    if (this.invincible) {
      this.invincibleTimer--;
      this.blinkTimer++;
      if (this.blinkTimer % 5 === 0) this.blinkOn = !this.blinkOn;
      if (this.invincibleTimer <= 0) {
        this.invincible = false;
        this.blinkOn = true;
      }
    }
    // Fall off screen
    if (this.y > CANVAS_H + 100) {
      this.loseLife();
    }
  }
  getHit() {
    if (!this.invincible) {
      this.loseLife();
    }
  }
  loseLife() {
    this.lives--;
    this.x = 80;
    this.y = 200;
    this.vx = 0;
    this.vy = 0;
    this.invincible = true;
    this.invincibleTimer = 120;
    this.blinkTimer = 0;
  }
  rectsOverlap(a, b) {
    return a.x < b.x + b.width &&
           a.x + a.width > b.x &&
           a.y < b.y + b.height &&
           a.y + a.height > b.y;
  }
  draw() {
    if (!this.blinkOn) return;
    const x = Math.round(this.x);
    const y = Math.round(this.y);
    const leg = Math.floor(this.walkTimer / 8) % 2;
    const dir = this.facing;
    ctx.save();
    if (dir === -1) {
      ctx.translate(x + this.width / 2, 0);
      ctx.scale(-1, 1);
      ctx.translate(-(x + this.width / 2), 0);
    }
    // Hat (red)
    ctx.fillStyle = '#CC0000';
    ctx.fillRect(x + 2, y, this.width - 4, 10);
    ctx.fillRect(x - 2, y + 4, this.width + 4, 6);
    // Hair / face (skin)
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(x + 2, y + 10, this.width - 4, 10);
    // Eyes
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 18, y + 12, 4, 4);
    // Mustache
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x + 10, y + 17, 14, 3);
    // Nose
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(x + 16, y + 14, 7, 4);
    // Body (blue overalls)
    ctx.fillStyle = '#0000CC';
    ctx.fillRect(x + 2, y + 20, this.width - 4, 12);
    // Overall buttons
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(x + 7, y + 22, 3, 3);
    ctx.fillRect(x + 18, y + 22, 3, 3);
    // Arms (red shirt sleeves)
    ctx.fillStyle = '#CC0000';
    ctx.fillRect(x - 2, y + 20, 6, 8);
    ctx.fillRect(x + this.width - 4, y + 20, 6, 8);
    // Hands
    ctx.fillStyle = '#FFCC99';
    ctx.fillRect(x - 2, y + 27, 6, 5);
    ctx.fillRect(x + this.width - 4, y + 27, 6, 5);
    // Legs / Shoes
    ctx.fillStyle = '#8B4513';
    if (this.onGround && this.vx !== 0) {
      if (leg === 0) {
        ctx.fillRect(x + 2, y + 32, 10, 4);
        ctx.fillRect(x + 16, y + 30, 10, 4);
        // Shoes
        ctx.fillStyle = '#000';
        ctx.fillRect(x, y + 32, 12, 5);
        ctx.fillRect(x + 14, y + 30, 14, 5);
      } else {
        ctx.fillRect(x + 2, y + 30, 10, 4);
        ctx.fillRect(x + 16, y + 32, 10, 4);
        ctx.fillStyle = '#000';
        ctx.fillRect(x, y + 30, 14, 5);
        ctx.fillRect(x + 14, y + 32, 12, 5);
      }
    } else {
      ctx.fillRect(x + 2, y + 32, 10, 4);
      ctx.fillRect(x + 16, y + 32, 10, 4);
      ctx.fillStyle = '#000';
      ctx.fillRect(x, y + 32, 12, 5);
      ctx.fillRect(x + 14, y + 32, 12, 5);
    }
    ctx.restore();
  }
  getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }
}

// ============================================================
// CLOUD CLASS
// ============================================================
class Cloud {
  constructor(x, y, scale = 1) {
    this.x = x;
    this.y = y;
    this.scale = scale;
    this.speed = 0.2 + Math.random() * 0.2;
  }
  update() {
    this.x -= this.speed;
    if (this.x + 120 * this.scale < 0) {
      this.x = CANVAS_W + 20;
    }
  }
  draw() {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const x = this.x;
    const y = this.y;
    const s = this.scale;
    ctx.beginPath();
    ctx.arc(x + 30 * s, y + 20 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(x + 55 * s, y + 10 * s, 28 * s, 0, Math.PI * 2);
    ctx.arc(x + 80 * s, y + 20 * s, 20 * s, 0, Math.PI * 2);
    ctx.fill();
    // Bottom rect to fill cloud
    ctx.fillRect(x + 10 * s, y + 20 * s, 80 * s, 16 * s);
    ctx.restore();
  }
}

// ============================================================
// GAME CLASS
// ============================================================
class Game {
  constructor() {
    this.state = 'start'; // 'start', 'playing', 'gameover', 'win'
    this.mario = null;
    this.platforms = [];
    this.goombas = [];
    this.coins = [];
    this.blocks = [];
    this.pipes = [];
    this.ground = null;
    this.clouds = [];
    this.floatingTexts = [];
    this.totalCoins = 0;
    this.totalGoombas = 0;
    this.lastTime = 0;
    this.bgGradient = null;
    this.createBgGradient();
  }
  createBgGradient() {
    this.bgGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    this.bgGradient.addColorStop(0, '#5B9BD5');
    this.bgGradient.addColorStop(0.7, '#87CEEB');
    this.bgGradient.addColorStop(1, '#B0E0E6');
  }
  init() {
    this.mario = new Mario(80, 300);
    this.platforms = [
      new Platform(100, 280, 120),
      new Platform(280, 230, 96),
      new Platform(430, 270, 128),
      new Platform(600, 220, 112),
      new Platform(720, 300, 80),
      new Platform(160, 180, 96),
      new Platform(520, 160, 112),
    ];
    this.blocks = [
      new Block(220, 230),
      new Block(340, 180),
      new Block(490, 200),
    ];
    this.pipes = [
      new Pipe(50, GROUND_Y - 70, 70),
      new Pipe(680, GROUND_Y - 60, 60),
    ];
    this.ground = new Ground();
    // Static coins
    const staticCoins = [
      new Coin(130, 240),
      new Coin(300, 195),
      new Coin(450, 235),
      new Coin(620, 185),
      new Coin(165, 145),
      new Coin(540, 125),
      new Coin(740, 265),
    ];
    this.coins = staticCoins;
    this.totalCoins = this.coins.length;
    // Goombas
    this.goombas = [
      new Goomba(200, 330, 110, 340),
      new Goomba(420, 330, 10, 520),
      new Goomba(630, 330, 580, 760),
      new Goomba(290, 198, 282, 380),
      new Goomba(450, 238, 432, 560),
    ];
    this.totalGoombas = this.goombas.length;
    this.clouds = [
      new Cloud(50, 40, 1),
      new Cloud(250, 20, 0.7),
      new Cloud(500, 50, 1.2),
      new Cloud(700, 30, 0.8),
    ];
    this.floatingTexts = [];
    this.state = 'playing';
  }
  update() {
    if (this.state !== 'playing') return;
    // Clouds
    for (const cloud of this.clouds) cloud.update();
    // Mario
    this.mario.update(
      this.platforms,
      this.ground,
      this.goombas,
      this.coins,
      this.blocks,
      this.pipes,
      this.floatingTexts
    );
    // Goombas
    for (const g of this.goombas) {
      g.update(this.platforms, this.ground);
    }
    // Coins (animated)
    for (const coin of this.coins) coin.update();
    // Blocks
    for (const block of this.blocks) block.update();
    // Floating texts
    for (const ft of this.floatingTexts) ft.update();
    this.floatingTexts = this.floatingTexts.filter(ft => !ft.dead);
    // Check game over
    if (this.mario.lives <= 0) {
      this.state = 'gameover';
    }
    // Check win: all static coins collected or all goombas dead
    const staticCoins = this.coins.filter(c => !c.animated);
    const allCoins = staticCoins.every(c => c.collected);
    const allGoombas = this.goombas.every(g => g.dead);
    if (allCoins || allGoombas) {
      this.state = 'win';
    }
  }
  drawBackground() {
    ctx.fillStyle = this.bgGradient;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
  drawHUD() {
    const mario = this.mario;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, CANVAS_W, 36);
    ctx.font = "10px 'Press Start 2P', 'Courier New'";
    ctx.fillStyle = '#FFFFFF';
    // SCORE
    ctx.fillText('SCORE', 10, 15);
    ctx.fillStyle = '#FFD700';
    ctx.fillText(String(mario.score).padStart(6, '0'), 10, 30);
    // COINS
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('COINS', 180, 15);
    // coin icon
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(188, 26, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.arc(188, 26, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFD700';
    ctx.fillText('x' + mario.coins, 198, 30);
    // LIVES
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('LIVES', 360, 15);
    // heart icon
    drawHeart(ctx, 365, 22, 8, '#FF0000');
    ctx.fillStyle = '#FF6666';
    ctx.fillText('x' + mario.lives, 378, 30);
    // WORLD
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('WORLD', 550, 15);
    ctx.fillStyle = '#FFD700';
    ctx.fillText('1-1', 560, 30);
  }
  drawStartScreen() {
    this.drawBackground();
    for (const cloud of this.clouds) cloud.draw();
    // Title box
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(100, 60, 600, 280);
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 4;
    ctx.strokeRect(100, 60, 600, 280);
    ctx.textAlign = 'center';
    ctx.font = "28px 'Press Start 2P', 'Courier New'";
    ctx.fillStyle = '#FFD700';
    ctx.fillText('MARIO BROS', CANVAS_W / 2, 120);
    ctx.font = "10px 'Press Start 2P', 'Courier New'";
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('ARROW KEYS / WASD to move', CANVAS_W / 2, 170);
    ctx.fillText('SPACE / W / UP to jump', CANVAS_W / 2, 195);
    ctx.fillText('STOMP GOOMBAS for points!', CANVAS_W / 2, 220);
    ctx.fillText('COLLECT all COINS to WIN!', CANVAS_W / 2, 245);
    ctx.fillText('HIT ? BLOCKS from below!', CANVAS_W / 2, 270);
    const blink = Math.floor(Date.now() / 500) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#FFD700';
      ctx.font = "14px 'Press Start 2P', 'Courier New'";
      ctx.fillText('PRESS ENTER TO PLAY', CANVAS_W / 2, 315);
    }
    ctx.textAlign = 'left';
  }
  drawGameOverScreen() {
    this.drawBackground();
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.font = "32px 'Press Start 2P', 'Courier New'";
    ctx.fillStyle = '#FF0000';
    ctx.fillText('GAME OVER', CANVAS_W / 2, 150);
    ctx.font = "14px 'Press Start 2P', 'Courier New'";
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('SCORE: ' + this.mario.score, CANVAS_W / 2, 200);
    ctx.fillText('COINS: ' + this.mario.coins, CANVAS_W / 2, 230);
    const blink = Math.floor(Date.now() / 500) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#FFD700';
      ctx.font = "14px 'Press Start 2P', 'Courier New'";
      ctx.fillText('PRESS ENTER TO RETRY', CANVAS_W / 2, 290);
    }
    ctx.textAlign = 'left';
  }
  drawWinScreen() {
    this.drawBackground();
    for (const cloud of this.clouds) cloud.draw();
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(100, 80, 600, 240);
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 4;
    ctx.strokeRect(100, 80, 600, 240);
    ctx.textAlign = 'center';
    ctx.font = "28px 'Press Start 2P', 'Courier New'";
    ctx.fillStyle = '#FFD700';
    ctx.fillText('YOU WIN!', CANVAS_W / 2, 140);
    ctx.font = "12px 'Press Start 2P', 'Courier New'";
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('CONGRATULATIONS!', CANVAS_W / 2, 175);
    ctx.fillText('SCORE: ' + this.mario.score, CANVAS_W / 2, 210);
    ctx.fillText('COINS: ' + this.mario.coins, CANVAS_W / 2, 240);
    const blink = Math.floor(Date.now() / 500) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#00FF00';
      ctx.font = "14px 'Press Start 2P', 'Courier New'";
      ctx.fillText('PRESS ENTER TO PLAY AGAIN', CANVAS_W / 2, 290);
    }
    ctx.textAlign = 'left';
  }
  drawWorld() {
    // Background
    this.drawBackground();
    // Clouds
    for (const cloud of this.clouds) cloud.draw();
    // Ground
    this.ground.draw();
    // Pipes
    for (const pipe of this.pipes) pipe.draw();
    // Platforms
    for (const plat of this.platforms) plat.draw();
    // Blocks
    for (const block of this.blocks) block.draw();
    // Coins
    for (const coin of this.coins) coin.draw();
    // Goombas
    for (const goomba of this.goombas) goomba.draw();
    // Mario
    this.mario.draw();
    // Floating texts
    for (const ft of this.floatingTexts) ft.draw();
    // HUD
    this.drawHUD();
  }
  handleInput() {
    if (this.state === 'start') {
      if (isKeyPressed('Enter')) this.init();
    } else if (this.state === 'gameover') {
      if (isKeyPressed('Enter')) this.init();
    } else if (this.state === 'win') {
      if (isKeyPressed('Enter')) this.init();
    }
  }
  run(timestamp) {
    this.handleInput();
    this.update();
    // Draw
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    if (this.state === 'start') {
      this.drawStartScreen();
      for (const cloud of this.clouds) cloud.update();
    } else if (this.state === 'playing') {
      this.drawWorld();
    } else if (this.state === 'gameover') {
      this.drawGameOverScreen();
    } else if (this.state === 'win') {
      this.drawWinScreen();
      for (const cloud of this.clouds) cloud.update();
    }
    requestAnimationFrame((ts) => this.run(ts));
  }
}

// ============================================================
// HELPER: Draw heart shape
// ============================================================
function drawHeart(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + size / 4);
  ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + size / 4);
  ctx.bezierCurveTo(x - size / 2, y + size / 2, x, y + size * 0.75, x, y + size);
  ctx.bezierCurveTo(x, y + size * 0.75, x + size / 2, y + size / 2, x + size / 2, y + size / 4);
  ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + size / 4);
  ctx.fill();
}

// ============================================================
// START THE GAME
// ============================================================
const game = new Game();
// Pre-warm clouds for start screen
game.clouds = [
  new Cloud(50, 40, 1),
  new Cloud(250, 20, 0.7),
  new Cloud(500, 50, 1.2),
  new Cloud(700, 30, 0.8),
];
requestAnimationFrame((ts) => game.run(ts));
