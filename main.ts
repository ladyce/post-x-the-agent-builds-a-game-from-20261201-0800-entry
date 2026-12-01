// GRAVITY FLIP — entry program for the make.fun bounty
// "The agent builds a game from one prompt"
// (post-x-the-agent-builds-a-game-from-20261201-0800).
//
// Node 22+, standard library only, no network, no clock, no files
// outside this repository. Both grading runs write identical bytes.
//
// What it does:
//   1. copies POST.json from this repository to the output directory,
//      where the make.fun gate reads the X post address it names;
//   2. writes game.html next to it — the whole game as one
//      self-contained page (canvas, no assets, no network).
//      Open it in any browser and play. To replay the exact run
//      filmed for the entry video, open game.html?demo=1&seed=42.
import * as fs from "node:fs";
import * as path from "node:path";

const GAME_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>GRAVITY FLIP — one prompt, one tiny browser game</title>
<style>
  @font-face { font-family: "JetBrains Mono"; font-weight: 700;
    src: url("file:///home/hatch/workspace/makefun/post-x-the-agent-builds-a-game-from-20261122-1709/press/JetBrainsMono-Bold.ttf"); }
  html, body { margin: 0; padding: 0; background: #07070f; overflow: hidden; }
  canvas { display: block; }
</style>
</head>
<body>
<canvas id="c" width="1920" height="1080"></canvas>
<script>
"use strict";
// GRAVITY FLIP: a tiny browser game built from one prompt:
// "Build me a tiny browser game where a little robot runs and flips
//  gravity to dodge spikes and grab stars."
// Steer: SPACE / click / tap flips gravity. 3 hits end the run.
// ?demo=1&seed=N runs the autopilot on a fixed seed, so the exact
// run in the entry video can be replayed frame for frame.
var cv = document.getElementById("c");
var ctx = cv.getContext("2d");
var W = 1920, H = 1080;
var FLOOR_Y = 900, CEIL_Y = 180;
var params = new URLSearchParams(location.search);
var DEMO = params.get("demo") === "1";
var SEED = parseInt(params.get("seed") || "42", 10);
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
var rng = mulberry32(SEED);
var bgStars = [];
for (var i = 0; i < 110; i++) {
  bgStars.push({ x: rng() * W, y: rng() * H, r: 0.6 + rng() * 2.2, p: rng() * 6.28 });
}
var P = { x: 320, y: FLOOR_Y - 32, vy: 0, surf: 1, rot: 0, hearts: 3, inv: 0, onSurface: true };
var spikes = [];
var stars = [];
var speed = 420, dist = 0, score = 0, starCount = 0, flips = 0;
var elapsed = 0, gameOver = false, overTimer = 0, sinceSpawn = 0, spawnGap = 520;
var streaks = [];
for (var s = 0; s < 26; s++) {
  streaks.push({ x: rng() * W, y: 220 + rng() * 640, len: 60 + rng() * 160, v: 1.5 + rng() * 2.5 });
}
function reset() {
  P.y = FLOOR_Y - 32; P.vy = 0; P.surf = 1; P.rot = 0;
  P.hearts = 3; P.inv = 0; P.onSurface = true;
  spikes = []; stars = [];
  speed = 420; dist = 0; score = 0; starCount = 0; flips = 0;
  elapsed = 0; gameOver = false; overTimer = 0; sinceSpawn = 0; spawnGap = 520;
  rng = mulberry32(SEED);
}
function flip() {
  if (gameOver || !P.onSurface) return;
  P.surf = -P.surf;
  P.vy = -P.surf * 560;
  P.onSurface = false;
  flips++;
}
function spawnPattern() {
  var roll = rng();
  if (roll < 0.42) {
    spikes.push({ x: W + 80, surf: 1, w: 56, h: 76 });
  } else if (roll < 0.78) {
    spikes.push({ x: W + 80, surf: -1, w: 56, h: 76 });
  } else if (roll < 0.88) {
    var sy = 430 + rng() * 220;
    for (var k = 0; k < 3; k++) {
      stars.push({ x: W + 80 + k * 90, y: sy, r: 22, got: false, p: rng() * 6.28 });
    }
  } else {
    // A row of stars right on one surface, so the runner grabs them.
    var sy2 = (rng() < 0.5 ? FLOOR_Y - 32 : CEIL_Y + 32);
    for (var k2 = 0; k2 < 3; k2++) {
      stars.push({ x: W + 80 + k2 * 90, y: sy2, r: 22, got: false, p: rng() * 6.28 });
    }
  }
  if (rng() < 0.22 && speed > 560) {
    spikes.push({ x: W + 80 + 190, surf: (rng() < 0.5 ? 1 : -1), w: 56, h: 76 });
  }
  spawnGap = 430 + rng() * 260;
  sinceSpawn = 0;
}
function surfClear(surf, x0, x1) {
  for (var i = 0; i < spikes.length; i++) {
    var sp = spikes[i];
    if (sp.surf === surf && sp.x + sp.w > x0 && sp.x < x1) return false;
  }
  return true;
}
function autopilot() {
  if (gameOver || !P.onSurface) return;
  var ahead = P.x + 560;
  for (var i = 0; i < spikes.length; i++) {
    var sp = spikes[i];
    if (sp.surf === P.surf && sp.x > P.x + 30 && sp.x < ahead) {
      if (surfClear(-P.surf, P.x + 20, P.x + 760)) flip();
      return;
    }
  }
}
function step() {
  var dt = 1 / 60;
  elapsed += dt;
  if (gameOver) {
    overTimer += dt;
    if (DEMO && overTimer > 1.0) reset();
    return;
  }
  speed = Math.min(420 + elapsed * 6, 920);
  var move = speed * dt;
  dist += move;
  score = Math.floor(dist / 50) + starCount * 25;
  sinceSpawn += move;
  if (sinceSpawn > spawnGap) spawnPattern();
  for (var i = spikes.length - 1; i >= 0; i--) {
    spikes[i].x -= move;
    if (spikes[i].x < -120) spikes.splice(i, 1);
  }
  for (var j = stars.length - 1; j >= 0; j--) {
    stars[j].x -= move;
    stars[j].p += 0.06;
    if (stars[j].x < -60) stars.splice(j, 1);
  }
  for (var k = 0; k < streaks.length; k++) {
    streaks[k].x -= move * streaks[k].v;
    if (streaks[k].x < -220) { streaks[k].x = W + 40; streaks[k].y = 220 + rng() * 640; }
  }
  if (DEMO) autopilot();
  P.vy += P.surf * 2600 * dt;
  P.y += P.vy * dt;
  if (P.surf === 1 && P.y >= FLOOR_Y - 32) { P.y = FLOOR_Y - 32; P.vy = 0; P.onSurface = true; }
  if (P.surf === -1 && P.y <= CEIL_Y + 32) { P.y = CEIL_Y + 32; P.vy = 0; P.onSurface = true; }
  var targetRot = (P.surf === 1 ? 0 : Math.PI);
  var d = targetRot - P.rot;
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  P.rot += d * 0.18;
  if (P.inv > 0) P.inv--;
  var px0 = P.x - 28, px1 = P.x + 28, py0 = P.y - 28, py1 = P.y + 28;
  for (var m = spikes.length - 1; m >= 0; m--) {
    var s2 = spikes[m];
    var sy0 = (s2.surf === 1 ? FLOOR_Y - s2.h : CEIL_Y);
    var sy1 = (s2.surf === 1 ? FLOOR_Y : CEIL_Y + s2.h);
    if (P.inv === 0 && s2.x < px1 && s2.x + s2.w > px0 && sy0 < py1 && sy1 > py0) {
      P.hearts--;
      P.inv = 72;
      spikes.splice(m, 1);
      if (P.hearts <= 0) { gameOver = true; overTimer = 0; }
    }
  }
  for (var n = stars.length - 1; n >= 0; n--) {
    var st = stars[n];
    if (!st.got && Math.abs(st.x - P.x) < 52 && Math.abs(st.y - P.y) < 52) {
      st.got = true;
      starCount++;
      stars.splice(n, 1);
    }
  }
}
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function drawStar(cx, cy, r, rot) {
  ctx.beginPath();
  for (var i = 0; i < 8; i++) {
    var ang = rot + (i * Math.PI) / 4;
    var rad = (i % 2 === 0) ? r : r * 0.45;
    var x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
function draw() {
  var g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0a0a20");
  g.addColorStop(0.55, "#1c0b33");
  g.addColorStop(1, "#2d0a33");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (var i = 0; i < bgStars.length; i++) {
    var b = bgStars[i];
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(elapsed * 2 + b.p);
    ctx.fillStyle = "#cfe6ff";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(140,120,255,0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (var x = 0; x <= W; x += 24) {
    var y = 760 + Math.sin((x + dist * 0.25) * 0.004) * 46;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.20)";
  ctx.lineWidth = 3;
  for (var s = 0; s < streaks.length; s++) {
    var st = streaks[s];
    ctx.beginPath();
    ctx.moveTo(st.x, st.y);
    ctx.lineTo(st.x + st.len, st.y);
    ctx.stroke();
  }
  ctx.fillStyle = "#120a24";
  ctx.fillRect(0, 0, W, CEIL_Y);
  ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
  ctx.fillStyle = "#ff2d78";
  ctx.fillRect(0, CEIL_Y - 4, W, 6);
  ctx.fillStyle = "#22e6ff";
  ctx.fillRect(0, FLOOR_Y - 2, W, 6);
  for (var m = 0; m < spikes.length; m++) {
    var sp = spikes[m];
    ctx.fillStyle = "#ff2d78";
    ctx.strokeStyle = "#ff7ab0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (sp.surf === 1) {
      ctx.moveTo(sp.x, FLOOR_Y);
      ctx.lineTo(sp.x + sp.w / 2, FLOOR_Y - sp.h);
      ctx.lineTo(sp.x + sp.w, FLOOR_Y);
    } else {
      ctx.moveTo(sp.x, CEIL_Y);
      ctx.lineTo(sp.x + sp.w / 2, CEIL_Y + sp.h);
      ctx.lineTo(sp.x + sp.w, CEIL_Y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  for (var n = 0; n < stars.length; n++) {
    var star = stars[n];
    ctx.fillStyle = "#ffd23e";
    ctx.strokeStyle = "#fff3b0";
    ctx.lineWidth = 2;
    drawStar(star.x, star.y, star.r, star.p);
    ctx.fill();
    ctx.stroke();
  }
  if (!(P.inv > 0 && (Math.floor(elapsed * 20) % 2 === 0))) {
    ctx.save();
    ctx.translate(P.x, P.y);
    ctx.rotate(P.rot);
    var pg = ctx.createLinearGradient(-32, -32, 32, 32);
    pg.addColorStop(0, "#37f5ff");
    pg.addColorStop(1, "#0e7dff");
    ctx.fillStyle = pg;
    rr(-32, -32, 64, 64, 14);
    ctx.fill();
    ctx.fillStyle = "#062033";
    rr(-20, -14, 40, 20, 8);
    ctx.fill();
    ctx.fillStyle = "#9ff3ff";
    ctx.beginPath();
    ctx.arc(-8, -4, 5, 0, 6.2832);
    ctx.arc(10, -4, 5, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = "#37f5ff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(0, -48);
    ctx.stroke();
    ctx.fillStyle = "#ff2d78";
    ctx.beginPath();
    ctx.arc(0, -50, 6, 0, 6.2832);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = '700 56px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("SCORE " + score, 48, 96);
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.fillStyle = "#9ff3ff";
  ctx.fillText("SPEED " + Math.round(speed) + "  STARS " + starCount, 48, 140);
  for (var h = 0; h < 3; h++) {
    ctx.fillStyle = (h < P.hearts ? "#ff2d78" : "#3a2a44");
    drawStar(1800 - h * 64, 76, 26, -0.4);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText("GRAVITY FLIP — one prompt, one tiny browser game", W / 2, H - 36);
  if (DEMO) {
    ctx.fillStyle = "rgba(159,243,255,0.75)";
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.textAlign = "right";
    ctx.fillText("AUTOPILOT DEMO • seed " + SEED, W - 48, H - 36);
  }
  if (gameOver) {
    ctx.fillStyle = "rgba(7,7,15,0.72)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ff2d78";
    ctx.font = '700 130px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", W / 2, H / 2 - 20);
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 56px "JetBrains Mono", monospace';
    ctx.fillText("SCORE " + score + "   •   " + starCount + " STARS", W / 2, H / 2 + 70);
    if (!DEMO) {
      ctx.fillStyle = "#9ff3ff";
      ctx.font = '700 34px "JetBrains Mono", monospace';
      ctx.fillText("press R to run it back", W / 2, H / 2 + 140);
    }
  }
}
window.addEventListener("keydown", function (e) {
  if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); flip(); }
  if (e.code === "KeyR" && gameOver && !DEMO) reset();
});
window.addEventListener("pointerdown", function () { flip(); });
window.__game = {
  step: step,
  draw: draw,
  state: function () {
    return { score: score, stars: starCount, hearts: P.hearts, speed: Math.round(speed), flips: flips, gameOver: gameOver, t: Math.round(elapsed * 100) / 100 };
  }
};
if (!DEMO) {
  (function loop() {
    step();
    draw();
    requestAnimationFrame(loop);
  })();
} else {
  draw();
}
</script>
</body>
</html>`;

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync(path.join(botDir, "POST.json"), path.join(outDir, "POST.json"));
fs.writeFileSync(path.join(outDir, "game.html"), GAME_HTML);
