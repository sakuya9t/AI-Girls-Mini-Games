(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const app = $('app'), desk = $('desk');
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(key) { try { return localStorage.getItem('xiaoke-' + key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem('xiaoke-' + key, value); } catch { /* 隐私模式下不保存 */ } }
  };

  // ---------- 声音 ----------
  let audio, muted = store.get('muted') === '1';
  function wake() {
    if (!audio) { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) audio = new Ctx(); }
    if (audio && audio.state === 'suspended') audio.resume();
  }
  function tone(freq, length, {type = 'sine', gain = .12, at = 0, to = freq} = {}) {
    if (muted || !audio) return;
    const t = audio.currentTime + at, osc = audio.createOscillator(), vol = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(to, t + length);
    vol.gain.setValueAtTime(gain, t); vol.gain.exponentialRampToValueAtTime(.0001, t + length);
    osc.connect(vol).connect(audio.destination); osc.start(t); osc.stop(t + length);
  }
  function hiss(length, cutoff, gain = .2, at = 0) {
    if (muted || !audio) return;
    const t = audio.currentTime + at, size = Math.ceil(audio.sampleRate * length), buffer = audio.createBuffer(1, size, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 2;
    const src = audio.createBufferSource(), filter = audio.createBiquadFilter(), vol = audio.createGain();
    src.buffer = buffer; filter.type = 'lowpass'; filter.frequency.value = cutoff; vol.gain.value = gain;
    src.connect(filter).connect(vol).connect(audio.destination); src.start(t);
  }
  const sfx = {
    ring() { [0, .16].forEach(at => { tone(880, .14, {gain: .07, at}); tone(1109, .14, {gain: .05, at}); }); },
    accept() { tone(520, .1, {gain: .1}); tone(780, .16, {gain: .1, at: .09}); },
    paper() { hiss(.16, 3600, .16); },
    print() { for (let i = 0; i < 6; i++) { hiss(.06, 1800, .12, i * .1); tone(180, .05, {type: 'square', gain: .02, at: i * .1}); } },
    pen() { hiss(.12, 6500, .14); hiss(.14, 5200, .12, .1); },
    snap() { hiss(.05, 8000, .2); hiss(.07, 3000, .16, .06); },
    mic() { tone(300, .06, {type: 'square', gain: .05}); tone(420, .08, {type: 'square', gain: .05, at: .05}); },
    slip() { tone(500, .16, {type: 'triangle', to: 760, gain: .12}); tone(760, .24, {type: 'triangle', to: 980, gain: .1, at: .13}); },
    lift() { tone(240, .08, {type: 'triangle', gain: .1}); },
    stamp() { tone(150, .24, {to: 42, gain: .55}); hiss(.12, 1100, .6); },
    drop() { tone(420, .5, {type: 'sawtooth', to: 70, gain: .07}); },
    good() { tone(660, .12, {gain: .1}); tone(990, .24, {gain: .1, at: .1}); },
    bad() { tone(196, .2, {type: 'square', gain: .06}); tone(156, .34, {type: 'square', gain: .06, at: .18}); }
  };
  function buzz(pattern) { if (!muted && navigator.vibrate) navigator.vibrate(pattern); }
  function paintMute() {
    document.querySelectorAll('[data-mute]').forEach(button => {
      const short = button.classList.contains('hud-mute');
      button.textContent = short ? (muted ? '静音' : '有声') : `声音：${muted ? '关' : '开'}`;
      button.setAttribute('aria-pressed', String(!muted));
    });
  }

  // ---------- 小工具 ----------
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function show(id) {
    for (const scene of app.querySelectorAll('.scene')) scene.hidden = scene.id !== id;
  }
  const FACES = ['calm', 'doubt', 'moved', 'fluster', 'sorry', 'relief'];
  function setFace(node, mood) {
    // 表情图是 3×2 的格子，放大 1.3 倍后取每格中间偏上的脸部
    const i = FACES.indexOf(mood), zoom = 1.3;
    node.style.backgroundSize = `${300 * zoom}% ${200 * zoom}%`;
    node.style.backgroundPosition = `${((i % 3) * zoom + .17) / (3 * zoom - 1) * 100}% ${(Math.floor(i / 3) * zoom + .05) / (2 * zoom - 1) * 100}%`;
  }
  const plain = text => text.replace(/\[\[\w+\|(.+?)\]\]/g, '$1');

  // ---------- 手 ----------
  // tip 是手里那件东西的着力点（占上半截图片的比例），下半截袖子会自动拉长到桌沿。
  const ARMS = window.XIAOKE_ARMS;
  const arms = {};
  for (const [name, spec] of Object.entries(ARMS)) {
    const node = el('div', 'arm arm-' + name), top = new Image(), sleeve = new Image();
    top.src = `assets/arm-${name}-top.webp`; sleeve.src = `assets/arm-${name}-sleeve.webp`;
    top.alt = sleeve.alt = '';
    node.append(top, sleeve); $('arms').append(node);
    arms[name] = {node, sleeve, ...spec};
  }
  function reach(name, x, y, quick) {
    const arm = arms[name], width = desk.clientWidth * arm.width, height = width * arm.ratio;
    const left = x - arm.tip[0] * width, top = y - arm.tip[1] * height;
    arm.node.style.width = width + 'px';
    arm.node.style.transition = quick ? 'none' : '';
    arm.node.style.transform = `translate(${left}px, ${top}px)`;
    arm.sleeve.style.height = Math.max(width * arm.sleeveRatio, desk.clientHeight - top - height + 24) + 'px';
  }
  function rest() {
    if (S && S.held) return;
    const w = desk.clientWidth, h = desk.clientHeight, sheet = S && S.sheet;
    $('arms').dataset.hold = '';
    // 看材料时左手捏住纸的左下角；笔停在封号章下面，不挡章
    const paper = $('sheet'), stamp = $('stamp-ban');
    if (sheet) reach('left', w * .1, paper.offsetTop + paper.offsetHeight - 30);
    else reach('left', w * .165, h * .63);
    reach('pen', w * (sheet ? .95 : .86), Math.max(h * .68, stamp.offsetTop + stamp.offsetHeight + 14));
  }
  function pointIn(event) {
    const box = desk.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  }

  // ---------- 一天的状态 ----------
  let day, S = null;
  function newDay() { day = {index: 0, score: 0, warnings: 0, results: []}; }

  // ---------- 对话 ----------
  let advance = null;
  async function say(lines, panel) {
    const tap = $('tap'), subtitle = $('subtitle');
    hideCoach();
    tap.hidden = false;
    for (const line of lines) {
      const text = plain(line.text), out = $('line');
      if (S) S.talk.push(line);
      const ke = line.who === 'ke';
      $('speaker').textContent = ke ? '小克' : S.c.short || S.c.name;
      subtitle.classList.toggle('ke', ke);
      subtitle.classList.remove('ready');
      $('selfview').classList.toggle('speaking', ke);
      if (ke) setFace($('face'), line.mood);
      else if (panel !== undefined) setPanel(panel);
      let shown = calmMotion ? text.length : 0, skip = false;
      advance = () => { skip = true; };
      while (shown < text.length && !skip) {
        out.textContent = text.slice(0, ++shown);
        if (shown % 3 === 1) tone(ke ? 620 : 330, .03, {type: 'triangle', gain: .025});
        await wait(28);
      }
      out.textContent = text;
      subtitle.classList.add('ready');
      await new Promise(done => { advance = done; });
    }
    advance = null;
    subtitle.classList.remove('ready');
    $('selfview').classList.remove('speaking');
    tap.hidden = true;
  }
  $('tap').onclick = () => { if (advance) advance(); };

  // ---------- 屏幕 ----------
  function setPanel(panel) {
    $('picture').style.backgroundPositionY = $('picture-gray').style.backgroundPositionY = panel ? '100%' : '0%';
  }
  function crop(node, id, box, ratio) {
    // 从来电画面里截一小块，用作档案照片和线索缩略图；ratio 是显示框的宽高比，画面单格为 3:2
    let [x, y, w, h] = box;
    const now = w * 1.5 / h;
    if (now > ratio) { const fit = h * ratio / 1.5; x += (w - fit) / 2; w = fit; }
    else { const fit = w * 1.5 / ratio; y += (h - fit) / 2; h = fit; }
    node.style.backgroundImage = `url(assets/${id}.webp)`;
    node.style.backgroundSize = `${10000 / w}% ${20000 / h}%`;
    node.style.backgroundPosition = `${x / (100 - w) * 100}% ${(y / 2) / (100 - h / 2) * 100}%`;
  }
  function buildSpots() {
    const box = $('spots');
    box.replaceChildren();
    const place = ([x, y, w, h], label, action) => {
      const spot = el('button', 'spot');
      spot.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
      spot.setAttribute('aria-label', label);
      spot.onclick = action;
      box.append(spot);
      return spot;
    };
    const art = window.XIAOKE_ART[S.c.id];
    place(art.face, '看对方的脸', () => free('face'));
    for (const [id, area] of Object.entries(art.spots)) {
      const spot = place(area, S.c.clues[id].label, () => togglePin(id));
      spot.dataset.clue = id;
    }
  }

  // ---------- 圈线索 ----------
  function free(kind) { if (S && !S.busy) act(() => say(MONDAY.common[kind])); }
  async function act(job) {
    if (S.busy) return;
    S.busy = true;
    const mine = S;
    await job();
    if (S === mine) { S.busy = false; refresh(); }
  }
  function togglePin(id, from) {
    if (!S || S.busy) return;
    const at = S.pins.indexOf(id);
    if (at >= 0) { S.pins.splice(at, 1); sfx.paper(); }
    else {
      S.pins.push(id);
      if (S.pins.length > 2) S.pins.shift();
      S.everPinned = true;
      if (S.onScreen(id)) {
        sfx.snap();
        $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
      } else {
        sfx.pen();
        if (from) {
          const box = desk.getBoundingClientRect(), row = from.getBoundingClientRect();
          reach('pen', row.right - box.left - 6, row.bottom - box.top - 4);
          clearTimeout(S.penTimer); S.penTimer = setTimeout(rest, 620);
        }
      }
      buzz(12);
    }
    refresh();
  }
  function paintPins() {
    const box = $('pins');
    box.replaceChildren();
    for (let i = 0; i < 2; i++) {
      const id = S.pins[i];
      if (!id) { box.append(el('span', 'pin empty', i ? '再圈一条，对质' : '圈一条可疑的')); continue; }
      const pin = el('button', 'pin');
      const art = window.XIAOKE_ART[S.c.id];
      const area = art.shots?.[id] || art.spots[id]; // shots：缩略图另取景
      if (area) { const shot = el('span', 'thumb'); crop(shot, S.c.id, area, 1); pin.append(shot); }
      pin.append(el('span', 'pin-text', S.c.clues[id].label), el('span', 'x', '×'));
      pin.setAttribute('aria-label', `取消圈选：${S.c.clues[id].label}`);
      pin.onclick = () => togglePin(id);
      box.append(pin);
    }
  }
  function refresh() {
    paintPins();
    const two = S.pins.length === 2;
    $('ask-label').textContent = S.pins.length ? (two ? '对质' : '询问') : '追问';
    $('ask-hint').textContent = S.rounds ? `还能问 ${S.rounds} 次` : '已经问完了';
    $('ask').classList.toggle('live', S.pins.length > 0 && S.rounds > 0);
    [...$('lamps').children].forEach((lamp, i) => lamp.classList.toggle('on', i < S.rounds));
    document.querySelectorAll('[data-clue]').forEach(node => {
      const on = S.pins.includes(node.dataset.clue);
      node.classList.toggle('circled', on);
      node.setAttribute('aria-pressed', String(on));
    });
    coach();
  }

  // ---------- 桌上的纸 ----------
  const TABS = {file: '档案', log: '登录', talk: '通话', manual: '手册'};
  function circle() {
    return '<svg class="ring" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M58 4C26 0 3 8 3 20s24 17 50 16 45-7 44-18S70 3 40 5"/></svg>';
  }
  function clueButton(id, text, className) {
    const button = el('button', className);
    button.append(el('span', '', text));
    button.insertAdjacentHTML('beforeend', circle());
    button.dataset.clue = id;
    button.onclick = () => togglePin(id, button);
    return button;
  }
  function openSheet(tab) {
    if (!S || S.busy) return;
    S.sheet = tab; S.seen[tab] = true;
    sfx.paper();
    $('sheet').hidden = false;
    const tabs = $('tabs'), page = $('page');
    tabs.replaceChildren(...Object.entries(TABS).map(([key, name]) => {
      const button = el('button', key === tab ? 'on' : '', name);
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', String(key === tab));
      button.dataset.tab = key;
      button.onclick = () => openSheet(key);
      return button;
    }));
    page.className = 'page page-' + tab;
    page.replaceChildren();
    if (tab === 'file' || tab === 'log') {
      if (tab === 'file') {
        const photo = el('span', 'photo');
        crop(photo, S.c.id, window.XIAOKE_ART[S.c.id].photo, .8);
        page.append(photo);
      }
      for (const [label, value, clue] of S.c[tab]) {
        const row = el('div', 'row');
        row.append(el('span', 'key', label));
        if (clue === 'nation') {
          const button = el('button', 'value', value);
          button.onclick = () => free('nation');
          row.append(button);
        } else row.append(clue ? clueButton(clue, value, 'value') : el('span', 'value flat', value));
        page.append(row);
      }
    } else if (tab === 'talk') {
      for (const line of S.talk) {
        const row = el('p', 'said ' + line.who);
        row.append(el('b', '', line.who === 'ke' ? '小克' : S.c.short || S.c.name));
        line.text.split(/(\[\[\w+\|.+?\]\])/).forEach(part => {
          const quote = part.match(/^\[\[(\w+)\|(.+)\]\]$/);
          row.append(quote ? clueButton(quote[1], quote[2], 'quote') : document.createTextNode(part));
        });
        page.append(row);
      }
      page.scrollTop = 0;
    } else {
      const chips = el('div', 'chips');
      MONDAY.manual.forEach((entry, i) => {
        const chip = el('button', i === S.manual ? 'on' : '', `${i + 1} ${entry.title}`);
        chip.onclick = () => { S.manual = i; openSheet('manual'); };
        chips.append(chip);
      });
      page.append(chips);
      const entry = MONDAY.manual[S.manual];
      (entry.rows || []).forEach(([key, value]) => {
        const row = el('div', 'row');
        row.append(el('span', 'key ip', key), el('span', 'value flat', value));
        page.append(row);
      });
      (entry.text || []).forEach(text => page.append(el('p', 'rule', text)));
    }
    rest(); refresh();
  }
  function closeSheet() {
    if (!S || !S.sheet) return;
    S.sheet = null; $('sheet').hidden = true; sfx.paper(); rest(); coach();
  }
  function found(id) {
    if (S.found.includes(id)) return;
    S.found.push(id);
    const [kind, ...rows] = S.c.clues[id].card;
    const card = el('button', 'card');
    card.append(el('b', '', kind), ...rows.map(row => el('span', '', row)));
    card.insertAdjacentHTML('beforeend', circle());
    card.dataset.clue = id;
    card.onclick = () => togglePin(id);
    $('found').append(card);
    sfx.print();
  }

  // ---------- 追问 ----------
  function ask() {
    if (!S || S.busy || !S.c) return;
    const say1 = kind => act(() => say(MONDAY.common[kind]));
    if (!S.ready) return;
    if (!S.rounds) return say1('spent');
    if (!S.pins.length) return say1('nothing');
    const key = [...S.pins].sort((a, b) => a.slice(1) - b.slice(1)).join('+');
    const single = S.pins.length === 1 && S.c.clues[key];
    if (S.asked.has(key) || (single && !single.ask)) return say1('repeated');
    closeSheet();
    act(async () => {
      const panels = {ask: 0, slip: 1, ...S.c.panels};
      const pair = S.c.pairs[key];
      const lines = single ? single.ask : pair ? pair.lines : MONDAY.common.unrelated;
      const give = single ? single.give : pair && pair.give;
      S.asked.add(key); S.rounds--;
      sfx.mic(); buzz(20); refresh();
      const box = desk.getBoundingClientRect(), button = $('ask').getBoundingClientRect();
      reach('pen', button.right - box.left - 18, button.top - box.top + 16);
      await wait(260); rest();
      if (pair && pair.slip) {
        await say(lines.slice(0, 1));
        sfx.slip();
        await say(lines.slice(1), panels.slip);
      } else await say(lines, pair || !single ? 0 : panels.ask);
      if (give) { found(give); await wait(calmMotion ? 0 : 500); }
    });
  }

  // ---------- 盖章 ----------
  function hold(kind, x, y, quick) {
    $('arms').dataset.hold = kind;
    reach(kind, x, y, quick);
  }
  function boxCenter() {
    const box = desk.getBoundingClientRect(), target = $('folder-box').getBoundingClientRect();
    return [target.left + target.width / 2 - box.left, target.top + target.height / 2 - box.top];
  }
  function lift(kind) {
    if (!S || S.busy || !S.ready) return false;
    closeSheet();
    clearTimeout(S.penTimer);
    S.held = kind; sfx.lift(); hideCoach();
    $('folder').classList.add('waiting');
    $('stamp-' + kind).classList.add('away');
    $('console').classList.add('dim');
    if (!S.pins.length && !S.hinted) {
      S.hinted = true;
      $('speaker').textContent = '小克'; $('subtitle').classList.add('ke');
      $('line').textContent = MONDAY.common.noBasis; setFace($('face'), 'doubt');
    }
    return true;
  }
  function putBack() {
    if (!S || !S.held) return;
    $('stamp-' + S.held).classList.remove('away');
    $('folder').classList.remove('waiting');
    $('console').classList.remove('dim');
    S.held = null; rest(); coach();
  }
  function wireStamp(kind) {
    const button = $('stamp-' + kind);
    let start = null, dragging = false;
    button.addEventListener('pointerdown', event => {
      if (!S || S.busy || !S.ready) return;
      start = [event.clientX, event.clientY]; dragging = false;
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove', event => {
      if (!start) return;
      if (!dragging) {
        if (Math.hypot(event.clientX - start[0], event.clientY - start[1]) < 8) return;
        if (S.held) putBack();
        if (!lift(kind)) { start = null; return; }
        dragging = true;
      }
      const [x, y] = pointIn(event);
      hold(kind, x, y - 18, true);
    });
    const end = event => {
      if (!start) return;
      start = null;
      if (!dragging) return;
      button.dataset.dragged = '1'; setTimeout(() => delete button.dataset.dragged, 60);
      const box = $('folder').getBoundingClientRect(), y = event.clientY - 18;
      const over = event.type === 'pointerup' && event.clientX > box.left - 12 && event.clientX < box.right + 12 && y > box.top - 12 && y < box.bottom + 24;
      if (over) press(kind); else putBack();
    };
    button.addEventListener('pointerup', end);
    button.addEventListener('pointercancel', end);
    button.addEventListener('click', event => {
      event.stopPropagation();
      if (button.dataset.dragged || !S || S.busy || !S.ready) return;
      if (S.held === kind) return putBack();
      if (S.held) putBack();
      if (!lift(kind)) return;
      const [x, y] = boxCenter();
      hold(kind, x + 6, y - 34);
    });
  }
  async function press(kind) {
    if (S.busy) return;
    S.busy = true;
    const c = S.c, ban = kind === 'ban', correct = ban === c.ban;
    const solid = correct && S.pins.some(id => c.clues[id].solid);
    const [x, y] = boxCenter();
    hold(kind, x, y - 30); await wait(150);
    hold(kind, x, y + 2); await wait(110);
    sfx.stamp(); buzz(ban ? [60, 40, 90] : 50);
    const imprint = $('imprint');
    imprint.className = 'imprint ' + kind; imprint.textContent = ban ? '封' : '放'; imprint.hidden = false;
    app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake');
    await wait(260);
    hold(kind, x + 20, y - 50); await wait(240);
    $('stamp-' + kind).classList.remove('away');
    $('pins').classList.add('filed');
    S.held = null; rest();

    const panels = {pass: 1, ban: 1, ...c.panels};
    if (ban) {
      await say(c.onBan, panels.ban);
      sfx.drop();
      $('picture-gray').classList.add('on');
      await wait(calmMotion ? 50 : 1000);
      showCall('<b>该账号已被停用</b>', 'banned');
      await say(correct ? c.keBan : MONDAY.common.wrongBan);
    } else {
      await say(c.onPass, panels.pass);
      await say(correct ? c.kePass : MONDAY.common.wrongPass);
      showCall('<b>通话已结束</b>', 'ended');
    }
    $('spots').replaceChildren();

    const points = correct ? (solid ? 150 : 100) : 0;
    const counted = !correct && !c.guided;
    if (counted) day.warnings++;
    day.score += points;
    day.results.push({c, ban, correct, solid});
    verdict({correct, solid, points, counted, c, ban});
  }
  function verdict({correct, solid, points, counted, c, ban}) {
    const box = $('verdict'), over = day.warnings >= 3, last = day.index === MONDAY.cases.length - 1;
    box.className = 'verdict ' + (correct ? 'right' : 'wrong');
    box.replaceChildren();
    if (correct) {
      box.append(el('h2', '', `判定正确：${ban ? '封号' : '放行'}`), el('p', '', c.right));
      box.append(el('p', 'points', solid ? '依据是铁证，+150' : '+100'));
      if (!solid) box.append(el('p', 'tip', '盖章时圈着能说明对方在哪的线索，可以多得 50 分。'));
      sfx.good();
    } else {
      const [head, ...reason] = c.warning.split('。');
      box.append(el('h2', '', '警告条：' + head), el('p', '', reason.join('。')));
      box.append(el('p', 'points', counted ? `今天第 ${day.warnings} 次失误，满 3 次重来` : '第一位是练习，不计入失误'));
      sfx.bad(); buzz([30, 50, 30]);
    }
    paintHud();
    const next = el('button', 'big', over ? '……' : last ? '下班' : '下一位');
    next.onclick = () => {
      box.hidden = true;
      if (over) return failDay();
      if (last) return finish();
      day.index++; call();
    };
    box.append(next); box.hidden = false;
    next.focus({preventScroll: true});
  }

  // ---------- 来电 ----------
  function showCall(html, kind) {
    const node = $('call');
    node.className = 'call ' + kind; node.innerHTML = html; node.hidden = false;
  }
  function paintHud() {
    $('hud-progress').textContent = `第 ${day.index + 1} 位 / 共 ${MONDAY.cases.length} 位`;
    const box = $('warnings');
    box.setAttribute('aria-label', `失误 ${day.warnings} 次，满 3 次重来`);
    box.replaceChildren(...[0, 1, 2].map(i => el('i', i < day.warnings ? 'on' : '')));
  }
  function call() {
    const c = MONDAY.cases[day.index];
    S = {c, pins: [], rounds: 2, asked: new Set(), found: [], talk: [], seen: {}, sheet: null, manual: 0, held: null, busy: true, ready: false,
      onScreen: id => Boolean(window.XIAOKE_ART[c.id].spots[id])};
    show('shift'); paintHud();
    for (const id of ['picture', 'picture-gray']) $(id).style.backgroundImage = `url(assets/${c.id}.webp)`;
    $('picture-gray').classList.remove('on');
    setPanel(0);
    $('spots').replaceChildren(); $('found').replaceChildren();
    $('pins').classList.remove('filed'); $('console').classList.remove('dim');
    $('sheet').hidden = $('folder').hidden = $('logpaper').hidden = $('imprint').hidden = true;
    $('folder').classList.remove('waiting', 'in'); $('logpaper').classList.remove('in');
    $('verdict').hidden = true;
    $('speaker').textContent = ''; $('line').textContent = ''; $('subtitle').classList.remove('ke', 'ready');
    setFace($('face'), 'calm');
    $('feed').classList.add('off');
    crop($('folder-photo'), c.id, window.XIAOKE_ART[c.id].photo, .8);
    $('folder-name').textContent = c.name;
    refresh(); rest();
    showCall('<small>视频申诉</small><b></b><button class="accept" id="accept">接听</button>', 'ringing');
    $('call').querySelector('b').textContent = c.name;
    sfx.ring();
    const bell = setInterval(() => sfx.ring(), 1500), mine = S;
    S.stopBell = () => clearInterval(bell);
    $('accept').onclick = async () => {
      S.stopBell(); sfx.accept();
      $('call').hidden = true; $('feed').classList.remove('off');
      await wait(300);
      await say(c.opening, 0);
      if (S !== mine) return;
      sfx.print();
      $('logpaper').hidden = false; $('logpaper').classList.add('in');
      await wait(calmMotion ? 0 : 450);
      $('folder').hidden = false; $('folder').classList.add('in');
      buildSpots();
      S.busy = false; S.ready = true; refresh();
    };
    coach();
  }

  // ---------- 引导（只在第一位） ----------
  function hideCoach() {
    $('coach').hidden = true;
    document.querySelectorAll('.hint').forEach(node => node.classList.remove('hint'));
  }
  function coach() {
    hideCoach();
    if (!S || !S.c.guided || S.held) return;
    const tab = key => document.querySelector(`[data-tab="${key}"]`), open = Boolean(S.sheet);
    let step;
    if (!S.ready) { if (!$('accept') || $('call').hidden) return; step = [$('accept'), '有人打视频来申诉，先接起来。']; }
    else if (S.busy) return;
    else if (!S.everPinned && !S.seen.file) step = [open ? tab('file') : $('folder'), '点开档案，看他说自己在哪。'];
    else if (!S.everPinned && !S.seen.log) step = [open ? tab('log') : $('logpaper'), '再看登录记录，记住那串 IP。'];
    else if (!S.everPinned && !S.seen.manual) step = [open ? tab('manual') : $('book'), '翻手册第 1 页，查这个 IP 归哪里。'];
    else if (!S.everPinned) step = S.sheet === 'log'
      ? [document.querySelector('[data-clue="M5"]'), '点一下，把 IP 圈起来。']
      : [open ? tab('log') : $('logpaper'), '对上了吗？回登录记录，把 IP 圈起来。'];
    else if (S.rounds === 2) step = [$('ask'), '按这里问他。屏幕里可疑的东西也能点，比如他身后那台空调。'];
    else if (open) step = [$('put-down'), '想好了就放下材料，准备盖章。'];
    else step = [$('stamp-ban'), '把章拖到档案上。封还是放，你来定。'];
    const [target, text] = step;
    if (!target) return;
    $('coach').textContent = text; $('coach').hidden = false;
    target.classList.add('hint');
    placeCoach(target);
    // 纸张还在滑动时量出来的位置不准，停稳后再量一次
    clearTimeout(coachTimer);
    coachTimer = setTimeout(() => { if (target.classList.contains('hint') && target.isConnected) placeCoach(target); }, 540);
  }
  let coachTimer;
  function placeCoach(target) {
    const tip = $('coach');
    if (target === $('ask')) target = $('console');
    const frame = $('shift').getBoundingClientRect(), box = target.getBoundingClientRect(), height = tip.offsetHeight, width = tip.offsetWidth;
    const below = box.top - frame.top < height + 70;
    const left = Math.min(Math.max(8, box.left + box.width / 2 - frame.left - width / 2), frame.width - width - 8);
    tip.style.left = left + 'px';
    tip.style.top = (below ? box.bottom - frame.top + 12 : box.top - frame.top - height - 12) + 'px';
    tip.style.setProperty('--arrow', box.left + box.width / 2 - frame.left - left + 'px');
    tip.classList.toggle('below', below);
  }

  // ---------- 便签 ----------
  function note(lines, buttonText, next, {ke, back} = {}) {
    show('memo');
    const paper = $('memo-paper'), button = $('memo-next');
    const write = rows => {
      paper.replaceChildren(...rows.map(row => {
        const strong = row.match(/^\*\*(.+)\*\*$/);
        return strong ? el('strong', '', strong[1]) : el('p', '', row);
      }), el('p', 'sign', '——管理部'));
    };
    write(lines); paper.classList.remove('flipped'); sfx.paper();
    $('memo-ke').hidden = !ke;
    if (ke) { setFace($('memo-face'), 'fluster'); $('memo-line').textContent = ke; }
    button.textContent = back ? '翻到背面' : buttonText;
    button.onclick = () => {
      wake();
      if (back && !paper.classList.contains('flipped')) {
        paper.classList.add('flipped'); sfx.paper();
        paper.replaceChildren(el('strong', 'no', back));
        setFace($('memo-face'), 'sorry'); $('memo-line').textContent = '……好的。';
        button.textContent = buttonText;
      } else next();
    };
  }
  function morning() {
    newDay();
    note(MONDAY.note.front, '开始接电话', call, {ke: MONDAY.note.ke, back: MONDAY.note.back});
  }
  function failDay() { S = null; note(MONDAY.failed, '回到今天早上', morning); }

  // ---------- 下班 ----------
  function finish() {
    S = null;
    const results = day.results, box = $('result');
    const right = results.filter(r => r.correct).length, solid = results.filter(r => r.solid).length;
    const wronged = results.some(r => !r.correct && r.ban), missed = results.some(r => !r.correct && !r.ban);
    const banned = results.filter(r => r.ban).length;
    const words = ['零', '一', '两', '三', '四', '五'];
    const [mood, line] = wronged ? ['sorry', '有一封信，我读了三遍。']
      : missed ? ['moved', '今天大家都夸我好说话。为什么呢？']
      : ['relief', `今天封了${words[banned]}个人。没有一个跟我说再见。`];
    const best = Math.max(day.score, Number(store.get('monday-best')) || 0);
    store.set('monday-best', best);
    show('result');
    box.replaceChildren();
    const top = el('div', 'result-top'), face = el('span', 'face');
    setFace(face, mood);
    const speech = el('div', 'result-speech');
    speech.append(el('small', '', '周一 · 下班'), el('p', '', line));
    top.append(face, speech);
    const score = el('p', 'score');
    score.append(el('b', '', String(day.score)), document.createTextNode(` / 750　判对 ${right} 位，铁证 ${solid} 份，最高 ${best}`));
    const list = el('ol', 'ledger');
    for (const r of results) {
      const row = el('li', r.correct ? '' : 'miss');
      row.append(el('i', r.ban ? 'ban' : 'pass', r.ban ? '封' : '放'), el('span', '', r.c.name), el('em', '', r.correct ? (r.solid ? '铁证' : '判对') : r.ban ? '误封' : '漏放'));
      list.append(row);
    }
    const mail = el('div', 'mail');
    mail.append(el('h2', '', '信箱'));
    for (const r of results) {
      const letter = r.c.mail[r.correct ? 'good' : 'bad'];
      if (!letter) continue;
      const item = el('details', r.correct ? '' : 'miss'), head = el('summary');
      head.append(el('b', '', letter[0]), el('span', '', letter[1]));
      item.append(head, el('p', '', letter[2]));
      item.addEventListener('toggle', () => { if (item.open) sfx.paper(); });
      mail.append(item);
    }
    const next = el('button', 'big', '看看明天的便签');
    next.onclick = () => note(MONDAY.tomorrow, '回到封面', () => show('cover'));
    const again = el('button', 'plain', '再上一次周一');
    again.onclick = morning;
    box.append(top, score, list, mail, next, again);
    box.scrollTop = 0;
  }

  // ---------- 接线 ----------
  wireStamp('ban'); wireStamp('pass');
  $('start').onclick = () => { wake(); morning(); };
  $('credits').onclick = () => $('credits-dialog').showModal();
  document.querySelectorAll('[data-mute]').forEach(button => button.onclick = () => { muted = !muted; store.set('muted', muted ? '1' : '0'); wake(); paintMute(); });
  $('folder').onclick = event => {
    event.stopPropagation();
    if (S && S.held) return press(S.held);
    openSheet('file');
  };
  $('logpaper').onclick = () => openSheet('log');
  $('book').onclick = () => { if (S && S.ready) openSheet('manual'); };
  $('subtitle').onclick = () => { if (S && S.ready && !S.busy) openSheet('talk'); };
  $('put-down').onclick = closeSheet;
  $('ask').onclick = ask;
  desk.addEventListener('click', event => {
    if (S && S.held && !S.busy && !event.target.closest('.stamp, .folder')) putBack();
  });
  addEventListener('resize', () => { if (S) { rest(); coach(); } });
  document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume(); });
  paintMute();
})();
