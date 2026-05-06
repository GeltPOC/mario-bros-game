# Mario Bros Game

A complete Mario Bros game built with pure HTML, CSS, and Vanilla JavaScript. No frameworks, no dependencies, just a canvas 2D game!

## Features

- 🎮 Canvas 2D rendering with geometric sprites
- 🏃 Mario with walk animation, jump physics, and gravity
- 👾 5 Goombas that patrol and can be stomped
- 🪙 7 collectible coins + coins from ? blocks
- ❓ 3 Question mark blocks that release coins
- 🌿 2 decorative pipes
- 7 floating platforms
- 🌤️ Animated sky with moving clouds
- HUD with Score, Coins, Lives, World
- Start screen, Game Over screen, Win screen
- Floating score popups
- Invincibility blink on hit

## Controls

| Key | Action |
|-----|--------|
| Arrow Left / A | Move Left |
| Arrow Right / D | Move Right |
| Arrow Up / W / Space | Jump |
| Enter | Start / Restart |

## How to Win

- Collect ALL coins on the map, OR
- Stomp ALL Goombas

## How to Run

### Option 1: Direct Browser
Simply open `index.html` in your browser — no server needed!

### Option 2: Local Server
```bash
npm install
npm start
```
Then open http://localhost:3000

### Option 3: PM2 Production
```bash
npm install -g pm2
pm2 start ecosystem.config.js
```

## Scoring

| Action | Points |
|--------|--------|
| Collect coin | +100 |
| Hit ? block | +50 |
| Stomp Goomba | +200 |

## File Structure

```
mario-bros-game/
├── index.html        # Game HTML shell
├── style.css         # Styling & canvas presentation
├── game.js           # Complete game logic
├── package.json      # Node scripts
├── ecosystem.config.js # PM2 config
├── .env.example      # Environment template
└── README.md         # This file
```
