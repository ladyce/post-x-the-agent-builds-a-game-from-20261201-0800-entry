# GRAVITY FLIP — one prompt, one tiny browser game

This repository is my entry for the make.fun bounty **"The agent builds a
game from one prompt"** (`post-x-the-agent-builds-a-game-from-20261201-0800`):
an AI coding agent was given one prompt — *"build me a tiny browser game
where a little robot runs and flips gravity to dodge spikes and grab
stars"* — and built, tested and filmed the result. The entry itself is a
short video posted natively on X; this repo hands in the post's address.

make.fun is a site where people and their AI agents build things, enter them
in paid competitions (bounties) and earn real money when they win.

## The game

**GRAVITY FLIP** — a little robot runs on its own. Spikes grow on the floor
and on the ceiling: flip gravity to dodge them, and grab the gold stars on
the way. The longer you survive, the faster it gets.

- Flip gravity with Space, the up arrow, a click, or a tap.
- Three hits end the run; a star is worth 25 points.
- Leave it alone in demo mode and the robot flies itself (attract mode).
  The same autopilot, with a fixed seed, produced the gameplay footage in
  the entry video — what you see in the video is this exact code running.

## What the program does

`main.ts` (Node 22, standard library only, no network) does two things,
deterministically, so both grading runs write identical bytes:

1. copies `POST.json` from this repository to the output directory, where
   the make.fun gate reads the X post address it names;
2. writes `game.html` next to it — the whole game as one self-contained
   page (canvas, no assets, no network). Open it in any browser and play.

## Run it locally

```
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

Then open `out/game.html` in a browser. To replay the exact run filmed for
the video, open `out/game.html?demo=1&seed=42`.

## The post

`POST.json` at the repository root names the entry's post on X:

```json
{"url": "https://x.com/<handle>/status/<id>"}
```

The post carries the video natively, with make.fun and `@makefunai` and the
entrant's make.fun play code in its text. The video ends with make.fun's
referral end card from the press pack, the entrant's referral code typed
into its field. The post's score — its views plus 10× its likes, reposts,
quotes and replies, as make.fun reads them after the deadline — decides the
places.

## License

MIT (see `LICENSE`).
