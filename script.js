const SPELLBOOK = [
  { name:"Expelliarmus",  type:"attack", dmg:12, cooldown:2 },
  { name:"Riddikulus",    type:"attack", dmg:15, cooldown:2 },
  { name:"Stupefy",       type:"attack", dmg:18, cooldown:2 },
  { name:"Confringo",     type:"attack", dmg:25, cooldown:2 },
  { name:"Sectumsempra",  type:"attack", dmg:30, cooldown:2 },
  { name:"Protego",       type:"shield", cooldown:2 },
  { name:"Rennervate",    type:"heal",   heal:15, cooldown:2 },
];
const MAX_HP = 100;

let game = null; // set on initGame()

document.addEventListener('DOMContentLoaded', () => {
  const coverScreen       = document.getElementById('coverScreen');
  const playerSetupScreen = document.getElementById('playerSetupScreen');
  const agentSetupScreen  = document.getElementById('agentSetupScreen');
  const battleScreen      = document.getElementById('battleScreen');
  const modeCards         = document.querySelectorAll('.mode-card[data-mode]');

  const turnBanner    = document.getElementById('turnBanner');
  const leftName      = document.getElementById('leftName');
  const leftTag       = document.getElementById('leftTag');
  const rightName     = document.getElementById('rightName');
  const rightTag      = document.getElementById('rightTag');
  const leftHpFill    = document.getElementById('leftHpFill');
  const leftHpNum     = document.getElementById('leftHpNum');
  const rightHpFill   = document.getElementById('rightHpFill');
  const rightHpNum    = document.getElementById('rightHpNum');
  const leftShield    = document.getElementById('leftShield');
  const rightShield   = document.getElementById('rightShield');
  const leftDuelist   = document.getElementById('leftDuelist');
  const rightDuelist  = document.getElementById('rightDuelist');
  const leftFx        = document.getElementById('leftFx');
  const rightFx       = document.getElementById('rightFx');
  const spellgrid     = document.getElementById('spellgrid');
  const spellButtons  = Array.from(document.querySelectorAll('.spellbtn'));
  const logList       = document.querySelector('.log-list');
  const agentWaiting  = document.getElementById('agentWaiting');
  const agentWaitingText = document.getElementById('agentWaitingText');
  const gameOverBar   = document.getElementById('gameOverBar');
  const winnerBanner  = document.getElementById('winnerBanner');
  const playAgainBtn  = document.getElementById('playAgainBtn');

  function showScreen(screen){
    [coverScreen, playerSetupScreen, agentSetupScreen, battleScreen].forEach(s => s.style.display = 'none');
    screen.style.display = 'flex';
  }

  // ---------------- Setup ----------------
  modeCards.forEach(card => {
    card.addEventListener('click', () => {
      const mode = card.dataset.mode; // "you-vs-agent" or "agent-vs-agent"
      if (mode === 'you-vs-agent') {
        showScreen(playerSetupScreen);
      } else {
        showScreen(agentSetupScreen);
      }
    });
  });

  document.getElementById('startPlayerDuel').addEventListener('click', () => {
    const nameInput = document.getElementById('playerNameInput').value.trim();
    const playerName = nameInput || 'You';
    const opponentModel = document.getElementById('opponentModel').value;
    initGame('you-vs-agent', null, opponentModel, playerName);
    showScreen(battleScreen);
  });

  document.getElementById('startAgentDuel').addEventListener('click', () => {
    const agentAModel = document.getElementById('agentAModel').value;
    const agentBModel = document.getElementById('agentBModel').value;
    initGame('agent-vs-agent', agentAModel, agentBModel, null);
    showScreen(battleScreen);
  });

  playAgainBtn.addEventListener('click', () => {
    showScreen(coverScreen);
  });

  // ---------------- Game init ----------------
  function initGame(mode, modelA, modelB, playerName){
    game = {
      mode,
      turn: 'a',
      busy: false,
      gameOver: false,
      players: {
        a: {
          key:'a',
          name: mode === 'you-vs-agent' ? (playerName || 'You') : 'Agent A',
          isAgent: mode !== 'you-vs-agent',
          model: modelA,
          hp: MAX_HP, maxHp: MAX_HP,
          shield: false,
          cooldowns: {},
        },
        b: {
          key:'b',
          name: mode === 'you-vs-agent' ? 'Agent' : 'Agent B',
          isAgent: true,
          model: modelB,
          hp: MAX_HP, maxHp: MAX_HP,
          shield: false,
          cooldowns: {},
        }
      }
    };

    leftName.textContent  = game.players.a.name;
    leftTag.textContent   = game.players.a.isAgent ? game.players.a.model : 'human';
    rightName.textContent = game.players.b.name;
    rightTag.textContent  = game.players.b.model;

    gameOverBar.style.display = 'none';
    agentWaiting.style.display = 'none';
    spellgrid.style.display = '';

    setHpUI('a', MAX_HP, MAX_HP);
    setHpUI('b', MAX_HP, MAX_HP);
    setShieldUI('a', false);
    setShieldUI('b', false);
    setActiveDuelist('a');

    logList.innerHTML = '';
    addLog('The duel begins. Wands raised.', null, null);

    startTurn('a');
  }

  // ---------------- Turn management ----------------
  function startTurn(key){
    if (game.gameOver) return;
    game.turn = key;
    const player = game.players[key];

    turnBanner.textContent = `${player.name}'s turn`;
    setActiveDuelist(key);

    if (player.isAgent){
      spellgrid.style.display = 'none';
      agentWaiting.style.display = 'flex';
      agentWaitingText.textContent = `${player.name} is choosing a spell…`;
      game.busy = true;
      setTimeout(runAgentTurn, 1100);
    } else {
      spellgrid.style.display = '';
      agentWaiting.style.display = 'none';
      game.busy = false;
      renderSpellButtons();
      tickCooldowns(player);
    }
  }

  function tickCooldowns(player){
    Object.keys(player.cooldowns).forEach(name => {
      player.cooldowns[name] = Math.max(0, player.cooldowns[name] - 1);
      if (player.cooldowns[name] === 0) delete player.cooldowns[name];
    });
  }

  function renderSpellButtons(){
    const player = game.players[game.turn];
    spellButtons.forEach(btn => {
      const name = btn.dataset.spell;
      const onCd = (player.cooldowns[name] || 0) > 0;
      const cdBadge = btn.querySelector('.cd-badge');
      if (onCd){
        btn.classList.add('on-cooldown');
        btn.disabled = true;
        cdBadge.textContent = `⏳ ${player.cooldowns[name]} turn${player.cooldowns[name] > 1 ? 's' : ''}`;
      } else {
        btn.classList.remove('on-cooldown');
        btn.disabled = game.gameOver;
        cdBadge.textContent = '';
      }
    });
  }

  spellButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (!game || game.gameOver || game.busy) return;
      const player = game.players[game.turn];
      if (player.isAgent) return;
      const name = btn.dataset.spell;
      if ((player.cooldowns[name] || 0) > 0) return;
      const spell = SPELLBOOK.find(s => s.name === name);
      castSpell(game.turn, spell, null);
    });
  });

  // ---------------- Agent decision-making ----------------
  async function runAgentTurn(){
    const key = game.turn;
    const agent = game.players[key];
    const oppKey = key === 'a' ? 'b' : 'a';
    const opp = game.players[oppKey];

    const usable = SPELLBOOK.filter(s => (agent.cooldowns[s.name] || 0) === 0);
    tickCooldowns(agent);
    const { spell, source } = await getAgentSpell(agent, opp, usable);

    game.busy = false;
    castSpell(key, spell, source);
  }

  async function getAgentSpell(agent, opponent, usable){
    // Try a real local model via Ollama first.
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      const prompt = `You are dueling in a wizard battle. Your HP: ${agent.hp}/${agent.maxHp}. ` +
        `Opponent HP: ${opponent.hp}/${opponent.maxHp}. Choose exactly ONE spell from this list and reply with ` +
        `ONLY the spell name, nothing else: ${usable.map(s => s.name).join(', ')}.`;
      const res = await fetch('http://localhost:11434/api/generate', {
        method:'POST',
        signal: controller.signal,
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({
          model: agent.model,
          prompt,
          stream:false,
          options: { num_predict: 4, temperature: 0.3 }
        })
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error('ollama unreachable');
      const data = await res.json();
      const text = (data.response || '').toLowerCase();
      const match = usable.find(s => text.includes(s.name.toLowerCase()));
      if (match) return { spell: match, source: `🔮 ${agent.model}` };
      throw new Error('no spell match in model output');
    } catch (e){
      console.warn(`Ollama call failed for ${agent.model}, falling back to heuristic:`, e);
      return { spell: heuristicPick(agent, usable), source: `🎲 ${agent.model}` };
    }
  }

  function heuristicPick(agent, usable){
    if (agent.hp <= 30){
      const defensive = usable.filter(s => s.type === 'heal' || s.type === 'shield');
      if (defensive.length && Math.random() < 0.6){
        return defensive[Math.floor(Math.random() * defensive.length)];
      }
    }
    const attacks = usable.filter(s => s.type === 'attack');
    if (attacks.length) return attacks[Math.floor(Math.random() * attacks.length)];
    return usable[Math.floor(Math.random() * usable.length)];
  }

  // ---------------- Casting & effects ----------------
  function castSpell(casterKey, spell, source){
    if (!game || game.gameOver) return;
    const caster = game.players[casterKey];
    const oppKey = casterKey === 'a' ? 'b' : 'a';
    const opp = game.players[oppKey];

    let msg = '', cls = 'attack';

    if (spell.type === 'attack'){
      let dmg = spell.dmg;
      let shieldNote = '';
      if (opp.shield){
        const reduced = Math.round(dmg / 2);
        shieldNote = ` (shielded — reduced from ${dmg})`;
        dmg = reduced;
        opp.shield = false;
        setShieldUI(oppKey, false);
      }
      opp.hp = Math.max(0, opp.hp - dmg);
      setHpUI(oppKey, opp.hp, opp.maxHp);
      hitEffect(oppKey);
      msg = `${caster.name} casts ${spell.name}! ${opp.name} loses ${dmg} HP${shieldNote} — now at ${opp.hp}/${opp.maxHp}.`;
      cls = 'attack';
    } else if (spell.type === 'heal'){
      const healAmt = Math.min(spell.heal, caster.maxHp - caster.hp);
      caster.hp += healAmt;
      setHpUI(casterKey, caster.hp, caster.maxHp);
      msg = `${caster.name} casts ${spell.name} and recovers ${healAmt} HP — now at ${caster.hp}/${caster.maxHp}.`;
      cls = 'heal';
    } else if (spell.type === 'shield'){
      caster.shield = true;
      setShieldUI(casterKey, true);
      msg = `${caster.name} casts ${spell.name} — a shimmering shield forms, ready to absorb the next strike.`;
      cls = 'shield';
    }

    if (spell.cooldown > 0){
      caster.cooldowns[spell.name] = spell.cooldown;
    }

    addLog(msg, cls, source);

    if (opp.hp <= 0){
      endGame(caster.key, opp);
      return;
    }

    startTurn(oppKey);
  }

  function hitEffect(key){
    const duelist = key === 'a' ? leftDuelist : rightDuelist;
    const fx = key === 'a' ? leftFx : rightFx;
    duelist.classList.remove('shake');
    fx.classList.remove('play');
    // force reflow so the animation can replay
    void duelist.offsetWidth;
    duelist.classList.add('shake');
    fx.classList.add('play');
    setTimeout(() => {
      duelist.classList.remove('shake');
      fx.classList.remove('play');
    }, 650);
  }

  function setHpUI(key, hp, maxHp){
    const pct = Math.max(0, (hp / maxHp) * 100);
    const color = pct > 55 ? 'var(--emerald-bright)' : pct > 25 ? 'var(--gold)' : 'var(--maroon-bright)';
    const fill = key === 'a' ? leftHpFill : rightHpFill;
    const num  = key === 'a' ? leftHpNum  : rightHpNum;
    fill.style.width = pct + '%';
    fill.style.background = color;
    num.textContent = `${hp} / ${maxHp} HP`;
  }

  function setShieldUI(key, on){
    const badge = key === 'a' ? leftShield : rightShield;
    badge.classList.toggle('on', on);
  }

  function setActiveDuelist(key){
    leftDuelist.classList.toggle('active', key === 'a');
    rightDuelist.classList.toggle('active', key === 'b');
  }

  // ---------------- Chronicle log ----------------
  const MAX_LOG_ENTRIES = 4;

  function addLog(msg, cls, source){
    const entry = document.createElement('div');
    entry.className = 'log-entry logpop' + (cls ? ` ${cls}` : '');
    entry.innerHTML = msg + (source ? ` <span class="src">${source}</span>` : '');
    logList.appendChild(entry);

    const entries = Array.from(logList.children);
    if (entries.length > MAX_LOG_ENTRIES){
      const oldest = entries[0];
      oldest.classList.add('logout');
      oldest.addEventListener('animationend', () => oldest.remove(), { once:true });
    }
  }

  // ---------------- Game over ----------------
  function endGame(winnerKey, loser){
    game.gameOver = true;
    const winner = game.players[winnerKey];
    addLog(`${loser.name} has fallen. ${winner.name} wins the duel!`, 'attack', 'spectator');
    turnBanner.textContent = 'Duel concluded';
    spellgrid.style.display = 'none';
    agentWaiting.style.display = 'none';
    winnerBanner.textContent = `🏆 ${winner.name} wins!`;
    gameOverBar.style.display = 'flex';
  }
});