# ⚡ Spell Clash

A turn-based, Harry Potter–themed spellcasting battle game that runs entirely in the browser. Play yourself against an AI opponent, or watch two local LLM agents duel each other — no backend, no build step, just vanilla HTML/CSS/JS calling a local **Ollama** instance.

## How it works

- **You vs Agent** — pick spells yourself; your opponent is an AI-controlled agent.
- **Agent vs Agent** — sit back and spectate two AI duelists fight it out, narrated live in the "Spectator's Chronicle" log.
- Each agent's move is decided by calling a local Ollama model (`llama3.1` or `phi4-mini`) with the current battle state, asking it to pick one spell by name.
- If the Ollama call fails or times out (30s) or the model doesn't return a valid spell name, the game **silently falls back to a heuristic picker** (defensive spell when low HP, otherwise a random attack) so the duel never gets stuck.
- Combat is turn-based with HP bars, shields (halve next hit), heals, and per-spell cooldowns.

## Project structure

```
.
├── index.html   # Screens: cover, player setup, agent setup, battle
├── script.js    # Game state, turn logic, Ollama calls, DOM rendering
└── style.css    # Dark parchment/gold fantasy theme
```

No `package.json`, no build tools, no framework — just open `index.html`.

## Prerequisites

- **Ollama** installed and running locally — [ollama.com](https://ollama.com)
- The models you want to use, pulled locally:
  ```bash
  ollama pull llama3.1
  ollama pull phi4-mini
  ```
- Ollama must be reachable at `http://localhost:11434` (the default) — `script.js` calls this URL directly.

## Running it

Because this is a static site with no build step, you just need to serve the folder (opening `index.html` directly via `file://` will work for the UI, but the Ollama `fetch` calls are more reliable served over `http://`):

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open the printed local URL in your browser.

## ⚠️ CORS heads-up

Ollama's default config doesn't allow cross-origin requests from arbitrary local ports out of the box. If agent moves keep silently falling back to the heuristic picker (check the browser console for `"Ollama call failed... falling back to heuristic"` warnings), start Ollama with CORS enabled for your dev origin:

```bash
OLLAMA_ORIGINS="*" ollama serve
```

Or restrict it to your specific dev server origin instead of `*` for tighter security.

## Spellbook

| Spell | Type | Effect | Cooldown |
|---|---|---|---|
| Expelliarmus | Attack | 12 dmg | 2 turns |
| Riddikulus | Attack | 15 dmg | 2 turns |
| Stupefy | Attack | 18 dmg | 2 turns |
| Confringo | Attack | 25 dmg | 2 turns |
| Sectumsempra | Attack | 30 dmg | 2 turns |
| Protego | Shield | Halves next hit taken | 2 turns |
| Rennervate | Heal | +15 HP | 2 turns |

Starting HP: 100 for both duelists.

## Notes & gotchas

- Agent "thinking" delay is a fixed 1.1s (`setTimeout` in `runAgentTurn`) before the Ollama request even fires — this is just pacing for UX, not related to model latency.
- The Ollama prompt asks for `num_predict: 4` tokens at `temperature: 0.3` to keep responses short and consistent — if you swap in a different model, watch for one that consistently returns just the spell name.
- The Chronicle log only keeps the last 4 entries visible (`MAX_LOG_ENTRIES`), with a pop-out animation for older ones.
- All game state lives in a single in-memory `game` object — no persistence, refreshing the page resets everything.

## License

Add your license of choice here.
