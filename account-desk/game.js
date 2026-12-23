(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const app = $('app'), desk = $('desk');
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kept = {}; // 隐私模式下存不进浏览器，至少关掉页面之前还记得
  const store = {
    get(key) { try { return localStorage.getItem('xiaoke-' + key) ?? kept[key] ?? null; } catch { return kept[key] ?? null; } },
    set(key, value) { kept[key] = String(value); try { localStorage.setItem('xiaoke-' + key, value); } catch { /* 只留在 kept 里 */ } }
  };

  // ---------- 声音 ----------
  let audio, muted = store.get('muted') === '1';
  function wake() {
    if (!audio) { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) audio = new Ctx(); }
    if (audio && audio.state === 'suspended') audio.resume();
    playMusic();
  }
  function tone(freq, length, {type = 'sine', gain = .12, at = 0, to = freq} = {}) {
    if (muted || !audio) return;
    const t = audio.currentTime + at, osc = audio.createOscillator(), vol = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(to, t + length);
    vol.gain.setValueAtTime(gain, t); vol.gain.exponentialRampToValueAtTime(.0001, t + length);
    osc.connect(vol).connect(audio.destination); osc.start(t); osc.stop(t + length);
  }
  function hiss(length, cutoff, gain = .2, at = 0, pass = 'lowpass') {
    if (muted || !audio) return;
    const t = audio.currentTime + at, size = Math.ceil(audio.sampleRate * length), buffer = audio.createBuffer(1, size, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 2;
    const src = audio.createBufferSource(), filter = audio.createBiquadFilter(), vol = audio.createGain();
    src.buffer = buffer; filter.type = pass; filter.frequency.value = cutoff; vol.gain.value = gain;
    src.connect(filter).connect(vol).connect(audio.destination); src.start(t);
  }
  const sfx = {
    click() { hiss(.018, 2600, .5, 0, 'bandpass'); tone(1500, .022, {type: 'triangle', to: 620, gain: .09}); tone(230, .055, {to: 120, gain: .16, at: .004}); }, // 按下一颗键帽
    tap() { hiss(.012, 3400, .2, 0, 'bandpass'); tone(980, .02, {type: 'triangle', to: 560, gain: .035}); }, // 翻台词，点得勤，所以轻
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
    tick() { tone(1250, .05, {type: 'square', gain: .035}); },
    drop() { tone(420, .5, {type: 'sawtooth', to: 70, gain: .07}); },
    good() { tone(660, .12, {gain: .1}); tone(990, .24, {gain: .1, at: .1}); },
    chime() { [659, 523, 587].forEach((freq, i) => tone(freq, .42, {gain: .07, at: i * .2})); }, // 机场广播
    cry() { [0, .66].forEach(at => { tone(430, .16, {type: 'sawtooth', to: 700, gain: .05, at}); tone(700, .44, {type: 'sawtooth', to: 390, gain: .06, at: at + .15}); tone(1400, .4, {type: 'triangle', to: 780, gain: .03, at: at + .15}); }); }, // 婴儿
    bad() { tone(196, .2, {type: 'square', gain: .06}); tone(156, .34, {type: 'square', gain: .06, at: .18}); }
  };
  // ---------- 音乐 ----------
  // 全程只有一首，24 小节循环。文件头尾各多留了半秒重叠，所以从 from 起、每 length 秒转一圈，听不出接口。
  const MUSIC = {file: 'assets/bgm.mp3', from: .5, length: 60.48, gain: .2, rush: 1.12};
  let music, rate = 1;
  async function playMusic() {
    if (music || muted || !audio) return;
    music = {};
    if (location.protocol === 'file:') { // 直接双击打开时读不进音频数据，换普通播放器，循环处会有一点停顿
      music.tag = new Audio(MUSIC.file); music.tag.loop = true; music.tag.preservesPitch = false;
      return mix();
    }
    try {
      const reply = await fetch(MUSIC.file);
      if (!reply.ok) throw new Error(reply.status);
      const src = audio.createBufferSource(), vol = audio.createGain();
      src.buffer = await audio.decodeAudioData(await reply.arrayBuffer());
      src.loop = true; src.loopStart = MUSIC.from; src.loopEnd = MUSIC.from + MUSIC.length;
      vol.gain.value = 0;
      src.connect(vol).connect(audio.destination); src.start(0, MUSIC.from);
      Object.assign(music, {src, vol}); mix();
    } catch { setTimeout(() => { music = null; }, 5000); } // 没下载成，过一会儿再点到时重试
  }
  function mix() {
    if (!music) return;
    const {tag, src, vol} = music;
    if (tag) {
      tag.volume = MUSIC.gain; tag.playbackRate = rate;
      if (muted || document.hidden) tag.pause(); else tag.play().catch(() => {});
    } else if (src) {
      vol.gain.cancelScheduledValues(audio.currentTime);
      vol.gain.setTargetAtTime(muted ? 0 : MUSIC.gain, audio.currentTime, muted ? .02 : .4);
      src.playbackRate.setTargetAtTime(rate, audio.currentTime, .15);
    }
  }
  function pace(next) { if (rate !== next) { rate = next; mix(); } }
  function duck() { // 盖章的一瞬间让一让
    if (!music || !music.vol || muted) return;
    const {gain} = music.vol, t = audio.currentTime;
    gain.cancelScheduledValues(t); gain.setTargetAtTime(MUSIC.gain * .2, t, .015); gain.setTargetAtTime(MUSIC.gain, t + .45, .3);
  }

  let played = 0;
  for (const [name, play] of Object.entries(sfx)) sfx[name] = () => { played++; play(); };
  // 按钮一律有键帽声；圈线索、盖章这些本来就有声音的不再叠加，没声音的补上
  const KEYS = '.big, .plain, .day, .leave, .tabs button, .chips button, .put-down, .hud-mute, .ask';
  document.addEventListener('click', event => {
    const node = event.target.closest('button, summary, a');
    if (!node) return;
    wake();
    const before = played, key = node.matches(KEYS); // 页签点完会重建，先认好
    setTimeout(() => {
      if (node.id === 'tap') sfx.tap();
      else if (key || played === before) sfx.click();
    });
  }, true);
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
    pace(id === 'shift' && survival() ? MUSIC.rush : 1); // 生存模式同一首，快一点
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
    const w = desk.clientWidth, h = desk.clientHeight - parseFloat(getComputedStyle(desk).paddingBottom), sheet = S && S.sheet;
    $('arms').dataset.hold = '';
    // 看材料时左手捏住纸的左下角；笔停在封号章下面，不挡章
    const paper = $('sheet'), stamp = $('stamp-ban');
    if (survival()) { // 两只手收在章的下方
      const low = stamp.offsetTop + stamp.offsetHeight + 34;
      reach('left', w * .2, low); reach('pen', w * .84, low);
      return;
    }
    if (sheet) reach('left', w * .1, paper.offsetTop + paper.offsetHeight - 30);
    else reach('left', w * .165, h * .63);
    reach('pen', w * (sheet ? .95 : .86), Math.max(h * .68, stamp.offsetTop + stamp.offsetHeight + 14));
  }
  function pointIn(event) {
    const box = desk.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  }

  // ---------- 一局的状态 ----------
  // run.mode：monday 到 friday 按固定顺序来 5 位；endless 从题库里抽，错三次结束；survival 一句话一题，限时，错一次结束。
  let run, S = null;
  const DAYS = {monday: MONDAY, tuesday: TUESDAY, wednesday: WEDNESDAY, thursday: THURSDAY, friday: FRIDAY};
  const endless = () => run.mode === 'endless', survival = () => run.mode === 'survival', today = () => DAYS[run.mode];
  // 无尽模式分五段，越晚越难
  const shift = () => ENDLESS.stages.filter(({from}) => run.index >= from).pop();
  function manual() {
    if (today()) return today().manual;
    const now = ENDLESS.stages.indexOf(shift());
    return ENDLESS.manual.filter(({from = 0}) => now >= from)
      .map(entry => ({...entry, text: (entry.text || []).filter(row => !Array.isArray(row) || now >= row[0]).map(row => Array.isArray(row) ? row[1] : row)}));
  }
  function newRun(mode) { run = {mode, index: 0, score: 0, misses: 0, results: [], deck: [], drawn: [], before: Number(store.get(mode + '-best')) || 0}; }

  // 周一的五位加班时多一行网络类型；周三到周五来的人，不再带提醒
  const POOL = [
    ...MONDAY.cases.map(c => ({...c, log: c.log.flatMap(row => row[0] === '登录 IP' ? [row, ['网络类型', ENDLESS.nets[c.id]]] : [row])})),
    ...ENDLESS.cases,
    ...Object.values(DAYS).flatMap(day => day.cases).filter(c => ENDLESS.recruits.includes(c.id))
  ].map(c => ({...c, guided: false, hints: null}));
  const turned = (c, other) => ({...c, ...other, clues: {...c.clues, ...other.clues}});
  // 每个人的每个版本各算一份档案，key 是编号加第几版
  const VERSIONS = POOL.flatMap(c => [c, c.flip || ENDLESS.flips[c.id], ENDLESS.more[c.id]].map((other, i) => {
    if (!other) return null;
    const key = c.id + i, level = Number(Object.keys(ENDLESS.levels).find(n => ENDLESS.levels[n].includes(key))) || 3;
    return {...(i ? turned(c, other) : c), key, level};
  }).filter(Boolean));
  // 周五的反转，没上完周五的人不能先在这里撞见
  const spoils = (id, ban) => !store.get('friday-best') && (id === 'gpt' || id === 'mike' && !ban || id === 'lin' && ban);
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }
  function draw() {
    const {drawn} = run, now = shift(), last = drawn[drawn.length - 1];
    const level = now.levels[Math.floor(Math.random() * now.levels.length)];
    let list = VERSIONS.filter(v => !spoils(v.id, v.ban));
    const narrow = test => { const some = list.filter(test); if (some.length) list = some; };
    if (now.first === 'distill' && run.index === now.from) narrow(v => v.distill); // 新规矩生效，头一位就用得上
    else narrow(v => v.level === level);
    if (run.index === 1) narrow(v => v.ban !== last.ban); // 开头两位一封一放
    if (drawn.length > 2 && drawn.slice(-3).every(v => v.ban === last.ban)) narrow(v => v.ban !== last.ban); // 不连着四个一样
    // 刚见过的人先不来：尽量隔 12 位，凑不出就放宽
    for (let gap = 12; gap; gap--) {
      const recent = drawn.slice(-gap).map(v => v.id);
      if (list.some(v => !recent.includes(v.id))) { list = list.filter(v => !recent.includes(v.id)); break; }
    }
    // 没见过的版本优先，所以再见到同一个人，多半是反过来的
    const seen = v => drawn.filter(({key}) => key === v.key).length, least = Math.min(...list.map(seen));
    const c = shuffle(list.filter(v => seen(v) === least))[0];
    drawn.push(c);
    return c;
  }

  // ---------- 对话 ----------
  let advance = null;
  // 一个字一个字打出来；点一下显示全句，再点一下继续
  async function type(out, text, {pitch, gain = .035, ready}) {
    let shown = calmMotion ? text.length : 0, skip = false;
    advance = () => { skip = true; };
    while (shown < text.length && !skip) {
      out.textContent = text.slice(0, ++shown);
      if (shown % 3 === 1) tone(pitch, .03, {type: 'triangle', gain});
      await wait(28);
    }
    out.textContent = text;
    ready();
    await new Promise(done => { advance = done; });
    advance = null;
  }
  function shake() { app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake'); }
  const speakerOf = line => line.who === 'ke' ? '小克' : line.name || S.c.short || S.c.name; // 镜头外的人自带名字
  async function say(lines, panel) {
    const tap = $('tap'), subtitle = $('subtitle');
    hideCoach();
    tap.hidden = false;
    for (const line of lines) {
      if (S.step !== undefined) hideCoach();
      S.talk.push(line);
      const ke = line.who === 'ke', other = line.who === 'other';
      $('speaker').textContent = speakerOf(line);
      subtitle.classList.toggle('ke', ke); subtitle.classList.toggle('other', other);
      subtitle.classList.remove('ready'); subtitle.classList.toggle('loud', Boolean(line.loud));
      $('selfview').classList.toggle('speaking', ke);
      if (ke) setFace($('face'), line.mood);
      // 台词自己带 panel 就换到那一张；stay 之后不再换回来
      const want = line.panel ?? (ke ? undefined : panel);
      if (line.stay) S.base = line.panel;
      if (want !== undefined) setPanel(Math.max(want, S.base));
      if (line.sfx) sfx[line.sfx]();
      if (line.loud) { shake(); buzz([40, 30, 40]); }
      await type($('line'), plain(line.text), {pitch: ke ? 620 : other ? 470 : 330, gain: S.c.quiet ? .014 : .035, ready: () => {
        subtitle.classList.add('ready');
        if (S.step !== undefined && S.talk.length === 1) point(subtitle, S.c.lesson.tap);
      }});
    }
    subtitle.classList.remove('ready');
    $('selfview').classList.remove('speaking');
    tap.hidden = true;
  }
  $('tap').onclick = () => { if (advance) advance(); };

  // ---------- 屏幕 ----------
  function setPanel(panel) {
    $('picture').style.backgroundPositionY = $('picture-gray').style.backgroundPositionY = panel ? '100%' : '0%';
  }
  const lookOf = c => c.look || c.id; // look：第三个版本换了背景，借用周内的画面
  const imageOf = id => `url(assets/${window.XIAOKE_ART[id].file || id}.webp)`; // file：同一张画面换个人物编号再用
  function crop(node, id, box, ratio) {
    // 从来电画面里截一小块，用作档案照片和线索缩略图；ratio 是显示框的宽高比，画面单格为 3:2
    let [x, y, w, h] = box;
    const now = w * 1.5 / h;
    if (now > ratio) { const fit = h * ratio / 1.5; x += (w - fit) / 2; w = fit; }
    else { const fit = w * 1.5 / ratio; y += (h - fit) / 2; h = fit; }
    node.style.backgroundImage = imageOf(id);
    node.style.backgroundSize = `${10000 / w}% ${20000 / h}%`;
    node.style.backgroundPosition = `${x / (100 - w) * 100}% ${(y / 2) / (100 - h / 2) * 100}%`;
  }
  // 矮屏会裁掉画面的上下边；按平常的裁法有线索露得太少时，上下挪一挪
  function frameFeed() {
    const feed = $('feed'), full = feed.offsetHeight, room = $('screen').clientHeight, cut = full - room;
    const areas = Object.values((window.XIAOKE_ART[lookOf(S.c)] || {}).spots || {});
    const least = at => Math.min(...areas.map(([, y, , h]) => Math.min((y + h) / 100 * full - cut * at, room) - Math.max(y / 100 * full - cut * at, 0)));
    const at = cut <= 0 || least(.45) >= 34 ? .45 : [.45, 0, .25, .75, 1].reduce((a, b) => least(b) > least(a) + 1 ? b : a);
    feed.style.top = at * 100 + '%'; feed.style.transform = `translateY(${-at * 100}%)`;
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
    const art = window.XIAOKE_ART[lookOf(S.c)];
    frameFeed();
    if (art.face) place(art.face, '看对方的脸', () => free('face'));
    for (const [id, area] of Object.entries(art.spots)) {
      if (art.late === id && !S.base) continue; // 后来才进画面的
      const spot = place(area, S.c.clues[id].label, () => togglePin(id));
      spot.dataset.clue = id;
    }
  }

  // ---------- 圈线索 ----------
  function free(kind) { if (S && !S.busy) act(() => say(COMMON[kind])); }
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
      const art = window.XIAOKE_ART[lookOf(S.c)];
      const area = art.shots?.[id] || art.spots[id]; // shots：缩略图另取景
      if (area) { const shot = el('span', 'thumb'); crop(shot, lookOf(S.c), area, 1); pin.append(shot); }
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
    [...$('lamps').children].forEach((lamp, i) => { lamp.hidden = i >= S.asks; lamp.classList.toggle('on', i < S.rounds); });
    document.querySelectorAll('[data-clue]').forEach(node => {
      const on = S.pins.includes(node.dataset.clue);
      node.classList.toggle('circled', on);
      node.setAttribute('aria-pressed', String(on));
    });
    coach();
  }

  // ---------- 桌上的纸 ----------
  const TABS = {file: '档案', log: '登录', pay: '支付', use: '记录', map: '地图', talk: '通话', manual: '手册'};
  const PAPERS = {log: 'logpaper', pay: 'paypaper', use: 'usepaper', map: 'mappaper'};
  const papersOf = c => Object.keys(PAPERS).filter(key => c[key]);
  // 作息条：24 格，上面是当地钟点，下面是国内钟点，颜色越深消息越多
  function strip({marks, ahead, place}, clue) {
    const box = el('button', 'strip'), hour = i => i % 24;
    box.setAttribute('aria-label', `作息图：${S.c.clues[clue].label}`);
    box.dataset.clue = clue; box.onclick = () => togglePin(clue, box);
    const ticks = shift => [...marks].map((_, i) => el('i', '', hour(i + shift) % 6 ? '' : String(hour(i + shift))));
    const line = (name, className, cells) => { const row = el('span', className); row.append(el('b', '', name), ...cells); return row; };
    box.append(line(place, 'ticks', ticks(0)), line('', 'cells', [...marks].map(level => el('i', 'm' + level))), line('国内', 'ticks', ticks(ahead)),
      el('small', '', '颜色越深，消息越多；空白就是没有消息'));
    return box;
  }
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
    tabs.replaceChildren(...Object.entries(TABS).filter(([key]) => !(key in PAPERS) || S.c[key]).map(([key, name]) => {
      const button = el('button', key === tab ? 'on' : '', name);
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', String(key === tab));
      button.dataset.tab = key;
      button.onclick = () => openSheet(key);
      return button;
    }));
    page.className = 'page page-' + tab;
    page.replaceChildren();
    if (S.c[tab]) {
      if (tab === 'file') {
        const photo = el('span', 'photo');
        crop(photo, lookOf(S.c), window.XIAOKE_ART[lookOf(S.c)].photo, .8);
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
        if (tab === 'use' && S.c.hours && label === '作息') page.append(strip(S.c.hours, clue));
      }
    } else if (tab === 'talk') {
      for (const line of S.talk) {
        const row = el('p', 'said ' + line.who);
        row.append(el('b', '', speakerOf(line)));
        line.text.split(/(\[\[\w+\|.+?\]\])/).forEach(part => {
          const quote = part.match(/^\[\[(\w+)\|(.+)\]\]$/);
          row.append(quote ? clueButton(quote[1], quote[2], 'quote') : document.createTextNode(part));
        });
        page.append(row);
      }
      page.scrollTop = 0;
    } else {
      const chips = el('div', 'chips');
      manual().forEach((entry, i) => {
        const chip = el('button', i === S.manual ? 'on' : '', `${i + 1} ${entry.title}`);
        chip.onclick = () => { S.manual = i; openSheet('manual'); };
        chips.append(chip);
      });
      page.append(chips);
      const entry = manual()[S.manual];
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
    const say1 = kind => act(() => say(COMMON[kind]));
    if (!S.ready) return;
    if (!S.rounds) return say1(S.asks === 1 ? 'spentOnce' : 'spent');
    if (!S.pins.length) return say1('nothing');
    const key = [...S.pins].sort((a, b) => a.slice(1) - b.slice(1)).join('+');
    const single = S.pins.length === 1 && S.c.clues[key];
    if (S.asked.has(key) || (single && !single.ask)) return say1('repeated');
    closeSheet();
    act(async () => {
      const panels = {ask: 0, slip: 1, ...S.c.panels};
      const pair = S.c.pairs[key];
      const lines = single ? single.ask : pair ? pair.lines : COMMON.unrelated;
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
      if (S.c.interrupt && S.rounds === 1) { await say(S.c.interrupt); buildSpots(); }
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
    if (kind === 'ban' && S.c.heavy && !S.relented) { relent(); return false; }
    S.held = kind; sfx.lift(); hideCoach();
    $('folder').classList.add('waiting');
    $('stamp-' + kind).classList.add('away');
    $('console').classList.add('dim');
    if (!S.pins.length && !S.hinted) {
      S.hinted = true;
      murmur('doubt', COMMON.noBasis);
    }
    if (S.step !== undefined) coach();
    return true;
  }
  function murmur(mood, text) { // 自言自语，不用点
    $('speaker').textContent = '小克'; $('subtitle').classList.remove('other', 'loud'); $('subtitle').classList.add('ke');
    $('line').textContent = text; setFace($('face'), mood);
  }
  async function relent() { // 红章拿起来，停一停，又自己放了回去；再拿一次才盖得下去
    const mine = S, stamp = $('stamp-ban'), [x, y] = boxCenter();
    S.relented = S.busy = true; sfx.lift(); hideCoach();
    stamp.classList.add('away'); $('folder').classList.add('waiting');
    hold('ban', x + 24, y - 44); murmur('sorry', '……'); await wait(1000);
    if (S !== mine) return;
    hold('ban', stamp.offsetLeft + stamp.offsetWidth / 2, stamp.offsetTop + stamp.offsetHeight / 2); await wait(320);
    if (S !== mine) return;
    sfx.paper(); stamp.classList.remove('away'); $('folder').classList.remove('waiting');
    S.busy = false; rest(); refresh();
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
      if (!S || S.busy) { start = null; return; } // 拖到一半，时间到了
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
      if (survival()) return press(kind); // 只有十秒，点一下就算盖了
      const [x, y] = boxCenter();
      hold(kind, x + 6, y - 34);
    });
  }
  async function stampDown(kind) {
    const [x, y] = boxCenter(), ban = kind === 'ban';
    hold(kind, x, y - 30); await wait(150);
    hold(kind, x, y + 2); await wait(110);
    sfx.stamp(); duck(); buzz(ban ? [60, 40, 90] : 50);
    const imprint = $('imprint');
    imprint.className = 'imprint ' + kind; imprint.textContent = ban ? '封' : '放'; imprint.hidden = false;
    shake();
    await wait(260);
    hold(kind, x + 20, y - 50); await wait(240);
    $('stamp-' + kind).classList.remove('away');
    $('pins').classList.add('filed');
    S.held = null; rest();
  }
  async function press(kind) {
    if (S.busy) return;
    S.busy = true;
    if (survival()) return judge(kind);
    if (run.self) return sealSelf(kind);
    S.sealed = true;
    const c = S.c, ban = kind === 'ban', correct = ban === c.ban;
    const solid = correct && S.pins.some(id => c.clues[id].solid);
    await stampDown(kind);

    const panels = {pass: 1, ban: 1, ...c.panels};
    if (ban) {
      await say(c.onBan, panels.ban);
      sfx.drop();
      $('picture-gray').classList.add('on');
      await wait(calmMotion ? 50 : 1000);
      showCall(`<b>该账号${c.distill ? '因蒸馏' : ''}已被停用</b>`, 'banned');
      await say(correct ? c.keBan || [] : COMMON.wrongBan);
    } else {
      await say(c.onPass, panels.pass);
      await say(correct ? c.kePass || [] : COMMON.wrongPass);
      showCall(`<b>${(correct && c.hangup) || '通话已结束'}</b>`, 'ended');
      if (correct && c.after) await say(c.after); // 挂断以后才说的
    }
    $('spots').replaceChildren();

    const points = correct ? (solid ? 150 : 100) : 0;
    const counted = !correct && !c.guided;
    S.step = undefined; paintLesson();
    if (counted) run.misses++;
    run.score += points;
    run.results.push({c, ban, correct, solid});
    if (endless()) best('endless-best', run.results.filter(r => r.correct).length); // 中途关掉页面也算数
    verdict({correct, solid, points, counted, c, ban});
  }
  // 判错的说法：误封、漏放写在 warning 里；超时的只说该盖什么
  function blame({c, late}) {
    const [head, ...rest] = c.warning.split('。'), why = rest.join('。');
    return late ? ['超时', `该${c.ban ? '封' : '放'}。${c.right || why}`] : [head, why];
  }
  function verdict({correct, solid, points, counted, c, ban, late}) {
    const box = $('verdict'), over = run.misses >= 3, last = today() && run.index === today().cases.length - 1;
    const [head, why] = blame({c, late});
    const stale = S.pins.map(id => c.clues[id].stale).find(Boolean); // 圈着的是过时的依据
    box.className = 'verdict ' + (correct ? 'right' : 'wrong');
    box.replaceChildren();
    if (correct) {
      box.append(el('h2', '', `判定正确：${ban ? '封号' : '放行'}`), el('p', '', c.right || why));
      box.append(el('p', 'points', solid ? '依据是铁证，+150' : '+100'));
      if (!solid) box.append(el('p', 'tip', stale || `盖章时圈着能说明对方${c.distill ? '在蒸馏' : '在哪'}的线索，可以多得 50 分。`));
      sfx.good();
    } else {
      box.append(el('h2', '', '警告条：' + head), el('p', '', why + (c.unasked && S.rounds === 2 ? c.unasked : '')));
      if (stale) box.append(el('p', 'tip', stale));
      box.append(el('p', 'points', endless() ? (over ? '最后一颗红心，也没了' : `少一颗红心，还剩 ${3 - run.misses} 颗`)
        : counted ? `今天第 ${run.misses} 次失误，满 3 次重来` : '第一位是练习，不计入失误'));
      sfx.bad(); buzz([30, 50, 30]);
    }
    if (c.guided) box.append(el('p', 'tip', c.lesson.done));
    box.hidden = false;
    paintHud();
    const next = el('button', 'big', over ? (endless() ? '下班' : '……') : last ? '下班' : '下一位');
    next.onclick = () => {
      box.hidden = true;
      if (over) return endless() ? finish() : failDay();
      if (last) return finish();
      const before = endless() && shift();
      run.index++;
      if (before && shift() !== before) changeShift(); else call();
    };
    box.append(next);
    if (endless() && !over) box.append(button('leave', '今天先下班', () => { box.hidden = true; finish(); }));
    next.focus({preventScroll: true});
  }

  // ---------- 来电 ----------
  function showCall(html, kind) {
    const node = $('call');
    node.className = 'call ' + kind; node.innerHTML = html; node.hidden = false;
  }
  function paintHud() {
    const box = $('warnings'), day = today();
    box.classList.toggle('hearts', !day);
    $('hud-day').textContent = day ? day.day : endless() ? shift().name : '生存';
    if (!day) {
      const hearts = survival() ? 1 : 3, left = hearts - run.misses;
      $('hud-progress').textContent = `第 ${run.index + 1} 位`;
      box.setAttribute('aria-label', `还剩 ${left} 颗红心`);
      // 新丢的那颗碎一下，之前丢的只剩空壳
      box.innerHTML = [0, 1, 2].slice(0, hearts).map(i => `<svg viewBox="0 0 24 22" class="${i < left ? 'full' : i === left && !$('verdict').hidden ? 'lost' : ''}"><path d="M12 20.5C5 15.4 1.5 11.6 1.5 7.4 1.5 4.2 4 1.8 7 1.8c2 0 3.9 1.1 5 2.9 1.1-1.8 3-2.9 5-2.9 3 0 5.5 2.4 5.5 5.6 0 4.2-3.5 8-10.5 13.1z"/></svg>`).join('');
      return;
    }
    $('hud-progress').textContent = run.self ? '最后一份档案' : S && S.step !== undefined ? '教学' : `第 ${run.index + 1} 位 / 共 ${day.cases.length} 位`;
    box.setAttribute('aria-label', `失误 ${run.misses} 次，满 3 次重来`);
    box.replaceChildren(...[0, 1, 2].map(i => el('i', i < run.misses ? 'on' : '')));
  }
  function call() {
    const c = run.self ? WEEKEND.self : endless() ? draw() : today().cases[run.index];
    $('verdict').hidden = true;
    const asks = endless() ? shift().asks : 2;
    S = {c, pins: [], rounds: asks, step: c.guided ? 0 : undefined, asks, asked: new Set(), found: [], talk: [], seen: {}, sheet: null, manual: 0, held: null, busy: true, ready: false, base: 0,
      onScreen: id => Boolean(window.XIAOKE_ART[lookOf(c)].spots[id])};
    show('shift'); dress(); paintHud();
    for (const id of ['picture', 'picture-gray']) $(id).style.backgroundImage = imageOf(lookOf(c));
    $('picture-gray').classList.remove('on');
    setPanel(0);
    $('spots').replaceChildren(); $('found').replaceChildren();
    $('pins').classList.remove('filed'); $('console').classList.remove('dim');
    $('sheet').hidden = $('folder').hidden = $('imprint').hidden = true;
    $('folder').classList.remove('waiting', 'in');
    for (const id of Object.values(PAPERS)) { $(id).hidden = true; $(id).classList.remove('in'); }
    $('speaker').textContent = ''; $('line').textContent = ''; $('subtitle').classList.remove('ke', 'other', 'ready', 'loud'); $('subtitle').classList.toggle('quiet', Boolean(c.quiet));
    setFace($('face'), 'calm');
    $('feed').classList.add('off');
    crop($('folder-photo'), lookOf(c), window.XIAOKE_ART[lookOf(c)].photo, .8);
    $('folder-name').textContent = c.name; $('folder-name').classList.toggle('long', c.name.length > 4 && !/^\w+$/.test(c.name));
    refresh(); rest();
    showCall('<small>视频申诉</small><b></b><button class="accept" id="accept">接听</button>', 'ringing');
    $('call').querySelector('b').textContent = c.name;
    sfx.ring();
    const bell = setInterval(() => sfx.ring(), 1500), mine = S;
    S.stopBell = () => clearInterval(bell);
    $('accept').onclick = async () => {
      S.stopBell(); sfx.accept(); hideCoach();
      $('call').hidden = true; $('feed').classList.remove('off');
      await wait(300);
      await say(c.opening, 0);
      if (S !== mine) return;
      for (const key of papersOf(c)) {
        const paper = $(PAPERS[key]);
        sfx.print();
        paper.hidden = false; paper.classList.add('in');
        await wait(calmMotion ? 0 : 450);
      }
      $('folder').hidden = false; $('folder').classList.add('in');
      buildSpots();
      S.busy = false; S.ready = true; refresh();
      if (endless() && shift().seconds) hurry();
    };
    paintLesson(); coach();
  }

  // ---------- 天亮以后，每位限时 ----------
  function hurry() {
    const mine = S, {from, seconds, least} = shift(), clock = $('hud-clock');
    const whole = Math.max(least, seconds - Math.floor((run.index - from) / 10) * 10) * 1000;
    let last = performance.now(), used = 0, shown = 0;
    clock.hidden = false;
    const frame = now => {
      if (S !== mine || mine.sealed) return;
      if (!mine.busy) used = Math.min(whole, used + Math.max(0, Math.min(now - last, 250))); // 说话、切到后台都不计时
      last = now;
      const left = Math.ceil((whole - used) / 1000);
      if (left !== shown) {
        shown = left; clock.textContent = left + ' 秒';
        clock.classList.toggle('late', left <= 10);
        if (left <= 5 && left) sfx.tick();
      }
      if (used < whole) requestAnimationFrame(frame); else tooLate();
    };
    frame(last);
  }
  async function tooLate() {
    const mine = S, {c} = S;
    putBack(); closeSheet(); hideCoach();
    S.busy = S.sealed = true;
    await say([k('fluster', '非常抱歉，时间到了。')]);
    if (S !== mine) return;
    showCall('<b>通话已超时</b>', 'ended');
    $('spots').replaceChildren();
    run.misses++;
    run.results.push({c, ban: false, correct: false, solid: false, late: true});
    verdict({c, correct: false, counted: true, late: true});
  }

  // ---------- 生存模式：一句话，十秒 ----------
  function dress() {
    // 快线只留屏幕、档案和两个章
    $('shift').classList.toggle('fast', survival());
    $('quick').hidden = $('timer').hidden = !survival();
    $('hud-clock').hidden = true;
    $('feed').hidden = $('subtitle').hidden = survival();
    const papers = papersOf(S.c);
    desk.dataset.papers = papers.length;
    papers.forEach((key, i) => $(PAPERS[key]).style.setProperty('--slot', i));
  }
  function drawLine() {
    if (!run.deck.length) {
      const last = S && S.c.id;
      run.deck = shuffle(SURVIVAL.lines.filter(([id, ban]) => !spoils(id, Boolean(ban))));
      if (run.deck[0][0] === last) run.deck.push(run.deck.shift());
    }
    // 同一个人不连着来
    const at = Math.max(0, run.deck.findIndex(([id]) => !S || id !== S.c.id));
    const [id, ban, words, why] = run.deck.splice(at, 1)[0], who = POOL.find(c => c.id === id);
    return {id, name: who.name, ban: Boolean(ban), words, why};
  }
  function dash() {
    const c = drawLine(), art = window.XIAOKE_ART[c.id], [x, y, w, h] = art.head || art.face;
    S = {c, pins: [], rounds: 0, talk: [], seen: {}, sheet: null, held: null, busy: false, ready: true, hinted: true, onScreen: () => false};
    show('shift'); dress(); paintHud();
    $('verdict').hidden = $('call').hidden = $('sheet').hidden = $('imprint').hidden = true;
    $('spots').replaceChildren(); $('found').replaceChildren();
    for (const id of Object.values(PAPERS)) $(id).hidden = true;
    $('folder').hidden = false; $('folder-name').classList.remove('long');
    $('folder').classList.remove('waiting', 'in'); void $('folder').offsetWidth; $('folder').classList.add('in');
    $('subtitle').classList.remove('ke', 'ready');
    crop($('folder-photo'), c.id, art.photo, .8);
    crop($('quick-photo'), c.id, [Math.max(0, x - 3), Math.max(0, y - 4), w + 6, h + 8], 1);
    $('folder-name').textContent = $('quick-name').textContent = c.name;
    $('quick-line').textContent = c.words;
    setFace($('face'), 'calm');
    sfx.accept(); rest(); countdown();
  }
  function countdown() {
    const mine = S, whole = SURVIVAL.seconds * 1000, bar = $('timer-bar'), digits = $('timer-left');
    let last = performance.now(), shown = 0;
    mine.used = 0;
    const frame = now => {
      if (S !== mine || mine.busy) return;
      // 切到后台时画面不刷新，回来只补一小段，等于暂停
      mine.used = Math.min(whole, mine.used + Math.max(0, Math.min(now - last, 250))); last = now;
      const left = whole - mine.used, seconds = Math.ceil(left / 1000);
      bar.style.transform = `scaleX(${left / whole})`;
      if (seconds !== shown) {
        shown = seconds; digits.textContent = seconds;
        $('timer').classList.toggle('late', seconds <= 3);
        if (seconds <= 3 && seconds) sfx.tick();
      }
      if (left > 0) requestAnimationFrame(frame); else timeout();
    };
    frame(last);
  }
  function timeout() {
    putBack();
    S.busy = true;
    lost('超时', `该${S.c.ban ? '封' : '放'}。${S.c.why}`, {late: true});
  }
  async function judge(kind) {
    const mine = S, {c} = S, ban = kind === 'ban';
    await stampDown(kind);
    if (ban !== c.ban) return lost(ban ? '误封' : '漏放', c.why, {ban});
    run.results.push({c, ban, correct: true, used: mine.used});
    best('survival-best', run.results.length); // 中途关掉页面也算数
    sfx.good(); setFace($('face'), 'relief');
    // 说明闪一下就接下一位，点屏幕可以跳过
    $('timer').hidden = true; $('subtitle').hidden = false;
    $('speaker').textContent = ban ? '封对了' : '放对了'; $('line').textContent = c.why;
    $('subtitle').classList.add('ready');
    $('tap').hidden = false;
    await Promise.race([wait(2400), new Promise(done => { advance = done; })]);
    advance = null; $('tap').hidden = true;
    if (S !== mine) return;
    run.index++; dash();
  }
  function lost(head, reason, result) {
    const {c} = S, box = $('verdict');
    run.misses = 1;
    run.results.push({c, correct: false, used: S.used, head, ...result});
    setFace($('face'), 'sorry');
    box.className = 'verdict wrong';
    box.replaceChildren(el('h2', '', '警告条：' + head), el('p', '', reason));
    box.hidden = false; paintHud();
    sfx.bad(); buzz([30, 50, 30]);
    const next = button('big', '下班', () => { box.hidden = true; finish(); });
    box.append(next, button('leave', '马上再来一次', () => { box.hidden = true; sprint(); }));
    next.focus({preventScroll: true});
  }
  function sprint() { newRun('survival'); S = null; dash(); }

  // ---------- 引导 ----------
  function hideCoach() {
    coachTurn++;
    $('coach').hidden = true;
    document.querySelectorAll('.hint, .look').forEach(node => node.classList.remove('hint', 'look'));
  }
  function coach() {
    hideCoach();
    if (!S || survival()) return;
    if (S.step !== undefined) return lesson();
    if (S.c.hints) hints();
  }
  // 周一第一位是教学关，步骤写在 monday.js 的 lesson 里，一步只点一个地方。
  // at 是要点的东西；until 是做到什么算过关；look 圈出纸上该看的那一行；held 是章拿起来以后的话。
  const REACHED = {
    answered: () => S.ready, closed: () => !S.sheet, sheet: name => S.sheet === name,
    pin: id => S.pins.includes(id), asked: key => S.asked.has(key)
  };
  function reached(until) {
    if (!until) return false;
    const [kind, value] = until.split(':');
    return REACHED[kind](value);
  }
  function lesson() {
    if (S.ready && S.busy) return;
    const {steps} = S.c.lesson;
    while (reached(steps[S.step].until)) S.step++;
    const {at, look, text, held} = steps[S.step], target = S.held ? $('folder') : document.querySelector(at);
    const row = look && [...document.querySelectorAll('#page .row')].find(node => node.textContent.includes(look));
    if (row) row.classList.add('look');
    const center = row || target && target.closest('#page *'); // 小屏幕一页放不下，把要看的那行挪到中间
    if (center) {
      const page = $('page'), frame = page.getBoundingClientRect(), box = center.getBoundingClientRect();
      page.scrollTop += box.top + box.height / 2 - frame.top - frame.height / 2;
    }
    point(target, S.held ? held : text);
  }
  function paintLesson() { // 教学时，右上角的警告条换成“跳过教学”
    const on = S.step !== undefined;
    $('skip-lesson').hidden = !on; $('warnings').hidden = on;
    paintHud();
  }
  $('skip-lesson').onclick = () => { S.step = undefined; paintLesson(); hideCoach(); };
  // 只有正指着的那一处能点，点别处就晃一下提示
  for (const kind of ['pointerdown', 'click']) addEventListener(kind, event => {
    if (!S || S.step === undefined || $('shift').hidden || !(event.target instanceof Element)) return;
    if (event.target.closest('.hint, #tap, .hud button, .verdict')) return;
    if (S.held && event.target.closest('#stamp-ban')) return; // 正拖着
    event.stopPropagation(); event.preventDefault();
    const tip = $('coach');
    if (kind === 'click' && !tip.hidden) { tip.classList.remove('nudge'); void tip.offsetWidth; tip.classList.add('nudge'); }
  }, true);
  // 周二起只提醒当天的新东西，看过就不再说
  function hints() {
    const {log, pay, solid, fresh, pins = {}, cards = {}} = S.c.hints, tab = key => document.querySelector(`[data-tab="${key}"]`), open = Boolean(S.sheet);
    if (!S.ready || S.busy || S.held) return;
    if (fresh) { // 新材料、圈中某条、拿到某张小票时各提醒一次
      if (!S.seen[fresh[0]]) return point(open ? tab(fresh[0]) : $(PAPERS[fresh[0]]), fresh[1]);
      const card = S.found.find(id => cards[id] && !S.pins.includes(id)), pin = S.pins.find(id => pins[id] && !S.asked.has(id));
      if (card && !open) return point(document.querySelector(`.card[data-clue="${card}"]`), cards[card]);
      if (pin && S.rounds) point($('ask'), pins[pin]);
      return;
    }
    if (S.pins.some(id => S.c.clues[id].solid)) return point(open ? $('put-down') : $('stamp-ban'), solid);
    if (S.sheet === 'log' && !S.seen.manual) return point(tab('manual'), log);
    if (S.seen.manual && !S.seen.pay) point(open ? tab('pay') : $('paypaper'), pay);
  }
  function point(target, text) {
    if (!target) return;
    $('coach').textContent = text; $('coach').hidden = false;
    target.classList.add('hint');
    // 纸张滑出来要半秒，这期间一直跟着它走
    const until = performance.now() + 600, mine = ++coachTurn;
    const follow = () => {
      if (mine !== coachTurn || !target.isConnected) return;
      placeCoach(target);
      if (performance.now() < until) requestAnimationFrame(follow);
    };
    follow();
  }
  let coachTurn = 0;
  function placeCoach(target) {
    const tip = $('coach');
    if (target === $('ask')) target = $('console');
    const frame = $('shift').getBoundingClientRect(), box = target.getBoundingClientRect(), height = tip.offsetHeight, width = tip.offsetWidth;
    const safe = parseFloat(getComputedStyle(app).paddingTop), below = box.top - frame.top - safe < height + 70;
    const left = Math.min(Math.max(8, box.left + box.width / 2 - frame.left - width / 2), frame.width - width - 8);
    tip.style.left = left + 'px';
    tip.style.top = (below ? box.bottom - frame.top + 12 : box.top - frame.top - height - 12) + 'px';
    tip.style.setProperty('--arrow', box.left + box.width / 2 - frame.left - left + 'px');
    tip.classList.toggle('below', below);
  }

  // ---------- 便签 ----------
  function note(lines, buttonText, next, {ke, back, mood = 'fluster'} = {}) {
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
    if (ke) { setFace($('memo-face'), mood); $('memo-line').textContent = ke; }
    button.textContent = back ? '翻到背面' : buttonText;
    button.onclick = () => {
      wake();
      if (back && !paper.classList.contains('flipped')) {
        paper.classList.add('flipped'); sfx.paper();
        if (Array.isArray(back)) write(back); else paper.replaceChildren(el('strong', 'no', back));
        setFace($('memo-face'), 'sorry'); $('memo-line').textContent = '……好的。';
        button.textContent = buttonText;
      } else next();
    };
  }
  function morning(mode) {
    newRun(mode);
    const {front, ...rest} = today().note;
    note(front, '开始接电话', call, rest);
  }
  function night() { newRun('endless'); changeShift(); }
  function changeShift() { // 每进一段，先看一张便签
    const {note: {front, ...rest}} = shift();
    note(front, run.index ? '继续接电话' : '开始接电话', call, rest);
  }
  function rush() {
    newRun('survival');
    note(SURVIVAL.note.front, '开始接电话', sprint, {ke: SURVIVAL.note.ke, back: SURVIVAL.note.back});
  }
  function failDay() { S = null; note(today().failed, '回到今天早上', () => morning(run.mode)); }

  // ---------- 封面与排班 ----------
  // 前一天下过班，后一天才开门
  const WEEK = [['周一', '只看人在哪', 'monday'], ['周二', 'IP 也会骗人', 'tuesday'], ['周三', '半夜最精神', 'wednesday'], ['周四', '走两步就到', 'thursday'], ['周五', '只看此刻', 'friday']];
  const unlocked = mode => { const i = WEEK.findIndex(day => day[2] === mode); return i === 0 || Boolean(store.get(WEEK[i - 1][2] + '-best')); };
  function cover() {
    const top = mode => Number(store.get(mode + '-best')) || 0;
    if (top('endless')) $('endless-best').textContent = `最多审对 ${top('endless')} 位`;
    if (top('survival')) $('survival-best').textContent = `每题十秒，最多审对 ${top('survival')} 位`;
    show('cover');
  }
  function week() {
    $('week-days').replaceChildren(...WEEK.map(([name, title, mode], i) => {
      const open = unlocked(mode), best = open && store.get(mode + '-best');
      const item = el('li'), row = el(open ? 'button' : 'span', 'day' + (open ? '' : ' later'));
      row.append(el('b', '', name), el('span', '', title), el('em', '', !open ? `上完${WEEK[i - 1][0]}解锁` : best ? `最高 ${best}` : '去上班'));
      if (open) row.onclick = () => { wake(); morning(mode); };
      item.append(row);
      return item;
    }));
    $('week-ending').hidden = !store.get('friday-best');
    show('week');
  }

  // ---------- 下班 ----------
  const outOf = mode => mode === 'week' ? 25 : DAYS[mode] ? 5 : 0;
  function rank({mode, right, ending}) {
    if (mode === 'week') return WEEKEND.endings[ending].title;
    if (DAYS[mode]) return right === 5 ? '准点下班' : '勉强下班';
    return (mode === 'survival' ? SURVIVAL : ENDLESS).ranks.find(([least]) => right >= least)[1];
  }
  function best(key, value) {
    const top = Math.max(value, Number(store.get(key)) || 0);
    store.set(key, top);
    return top;
  }
  function speech(small, mood, line) {
    const top = el('div', 'result-top'), face = el('span', 'face'), words = el('div', 'result-speech');
    setFace(face, mood);
    words.append(el('small', '', small), el('p', '', line));
    top.append(face, words);
    return top;
  }
  function mailbox(results) {
    const mail = el('div', 'mail');
    mail.append(el('h2', '', '信箱'));
    for (const r of results) {
      const letter = !r.late && r.c.mail[r.correct ? 'good' : 'bad'];
      if (!letter) continue;
      const item = el('details', r.correct ? '' : 'miss'), head = el('summary');
      head.append(el('b', '', letter[0]), el('span', '', letter[1]));
      item.append(head, el('p', '', letter[2]));
      item.addEventListener('toggle', () => { if (item.open) sfx.paper(); });
      mail.append(item);
    }
    return mail;
  }
  function button(className, text, action) {
    const node = el('button', className, text);
    node.onclick = action;
    return node;
  }
  function finish() {
    S = null;
    const box = $('result');
    show('result');
    box.replaceChildren(...(today() ? dayResult : endless() ? endlessResult : survivalResult)());
    box.scrollTop = 0;
  }
  function dayResult() {
    const {results, score, mode} = run, {day, closing, tomorrow, cases} = today();
    const right = results.filter(r => r.correct).length, solid = results.filter(r => r.solid).length;
    const wronged = results.filter(r => !r.correct && r.ban), missed = results.filter(r => !r.correct && !r.ban);
    // 有些人判错了，小克会单独提一句
    const about = (list, lines = {}) => list.map(r => lines[r.c.id]).find(Boolean);
    const [mood, line] = wronged.length ? ['sorry', about(wronged, closing.wrongedOf) || closing.wronged]
      : missed.length ? ['moved', about(missed, closing.missedOf) || closing.missed] : ['relief', closing.all];
    store.set(mode + '-last', [right, wronged.length, missed.length, score].join()); // 周五算结局用
    const total = el('p', 'score');
    total.append(el('b', '', String(score)), document.createTextNode(` / ${cases.length * 150}　判对 ${right} 位，铁证 ${solid} 份，最高\u00a0${best(mode + '-best', score)}`));
    const list = el('ol', 'ledger');
    for (const r of results) {
      const row = el('li', r.correct ? '' : 'miss');
      row.append(el('i', r.ban ? 'ban' : 'pass', r.ban ? '封' : '放'), el('span', '', r.c.name), el('em', '', r.correct ? (r.solid ? '铁证' : '判对') : r.ban ? '误封' : '漏放'));
      list.append(row);
    }
    const miss = results.filter(r => !r.correct).pop();
    const card = {mode, right, score, solid, mood, last: miss && miss.c.id, wronged: Boolean(miss && miss.ban)};
    const [name, , next] = WEEK[WEEK.findIndex(row => row[2] === mode) + 1] || [];
    return [speech(day + ' · 下班', mood, line), total, list, mailbox(results),
      ...(next ? [button('big', '分享战绩', () => share(card)), button('plain', '看看明天的便签', () => note(tomorrow, `去上${name}的班`, () => morning(next)))]
        : [button('big', '看看这一周的结局', weekend), button('plain', '分享战绩', () => share(card))]),
      button('plain', `再上一次${day}`, () => morning(mode)),
      button('plain', '回到排班表', week)];
  }
  function tally(card) {
    const {mode, right} = card;
    const title = el('div', 'rank'), count = el('p');
    count.append('审对 ', el('b', '', String(right)), outOf(mode) ? ` / ${outOf(mode)} 位` : ' 位');
    title.append(count, el('span', 'seal', rank(card)));
    return title;
  }
  function survivalResult() {
    const {results, before} = run, miss = results[results.length - 1], {c} = miss, right = results.length - 1;
    const [mood, line] = right > before && before ? ['relief', '比上次多撑了几位。我的手还在抖。']
      : miss.late ? ['fluster', '我还在想第一句道歉怎么说……']
      : miss.ban ? ['sorry', '章落得太快，道歉没跟上。']
      : ['moved', '对方说得那么急，我就信了。'];
    // 平均用时按 0.1 秒记，方便写进链接
    const score = Math.round(results.reduce((sum, r) => sum + r.used, 0) / results.length / 100);
    const card = {mode: 'survival', right, score, mood, last: c.id, wronged: Boolean(miss.ban), late: Boolean(miss.late)};
    const list = el('ol', 'ledger lost'), row = el('li', 'miss'), words = el('div');
    words.append(el('b', '', `${miss.head}：${c.name}`), el('p', '', `“${c.words}”`), el('p', 'why', c.why));
    row.append(el('i', c.ban ? 'ban' : 'pass', c.ban ? '封' : '放'), words);
    list.append(row);
    return [speech('生存模式 · 下班', mood, line), tally(card),
      el('p', 'score', `${XIAOKE_SHARE.points(card)}，最多审对 ${Math.max(before, right)} 位`),
      el('h2', 'heading', '正确答案'), list,
      button('big', '分享战绩', () => share(card)),
      button('plain', '再来一次', sprint),
      ...ranking.settle('survival', right, 100 - Math.min(100, score)),
      button('plain', '回到封面', cover)];
  }
  function endlessResult() {
    const {results, score} = run, misses = results.filter(r => !r.correct);
    const right = results.length - misses.length, miss = misses[misses.length - 1];
    const {before} = run, top = Math.max(before, right), quit = misses.length < 3;
    const wrongBans = misses.filter(r => r.ban).length, late = misses.filter(r => r.late).length;
    const [mood, line] = quit ? ['relief', '我先走了。桌上的电话还在响。']
      : right > before && before ? ['relief', '比上次多接了几通。电话那头，还有很多人。']
      : wrongBans === 3 ? ['sorry', '他们都没说谎。是我没听完。']
      : late > 1 ? ['fluster', '他们还没说完，天就亮了。']
      : !wrongBans && !late ? ['moved', '他们都说得好真诚……原来是练过的。']
      : ['fluster', '可以下班了吗？……电话又响了。'];
    const total = el('p', 'score', `${score} 分，铁证 ${results.filter(r => r.solid).length} 份，最多审对 ${top} 位`);
    const list = el('ol', 'ledger lost');
    list.append(...misses.map(r => {
      const row = el('li', 'miss'), words = el('div'), [head, why] = blame(r);
      words.append(el('b', '', `${head}：${r.c.name}`), el('p', '', why));
      row.append(el('i', r.late ? 'late' : r.ban ? 'ban' : 'pass', r.late ? '迟' : r.ban ? '封' : '放'), words);
      return row;
    }));
    const letters = [...misses, ...shuffle(results.filter(r => r.correct && r.c.mail.good)).slice(0, 2)];
    const card = {mode: 'endless', right, score, mood, quit, last: miss && miss.c.id, wronged: Boolean(miss && miss.ban), late: Boolean(miss && miss.late)};
    return [speech(`无尽模式 · ${shift().name}下班`, mood, line), tally(card), total, ...(misses.length ? [el('h2', 'heading', '红心丢在这里'), list] : []), mailbox(letters),
      button('big', '分享战绩', () => share(card)),
      button('plain', '再加一次班', night),
      ...ranking.settle('endless', right, results.filter(r => r.solid).length),
      button('plain', '回到封面', cover)];
  }

  // ---------- 整周的结局 ----------
  function weekTally() {
    const sum = {right: 0, wronged: 0, missed: 0, score: 0};
    for (const [, , mode] of WEEK) {
      const last = store.get(mode + '-last'), top = Number(store.get(mode + '-best')) || 0;
      // 早先的存档只记了最高分，按最高分估一个
      const [right, wronged, missed, score] = last ? last.split(',').map(Number) : [Math.min(5, Math.ceil(top / 150)), 0, 0, top];
      sum.right += right; sum.wronged += wronged; sum.missed += missed; sum.score += score;
    }
    return sum;
  }
  const endingOf = ({right, wronged, missed}) => right === 25 ? 'model' : missed >= 3 && missed > wronged ? 'flood' : wronged >= 3 ? 'quiet' : 'home';
  function weekend() {
    S = null;
    note(WEEKEND.note.front, '下班', ending, {back: WEEKEND.note.back});
  }
  async function ending() {
    const sum = weekTally(), key = endingOf(sum), {art, lines} = WEEKEND.endings[key];
    stage(art);
    await tell(lines(sum.right));
    if (key !== 'model') return curtain(key, sum);
    newRun('friday'); run.self = sum; call(); // 全对的人，还有最后一份档案
  }
  function stage(art, dark = false) {
    const box = $('ending-art');
    show('ending');
    $('ending').classList.toggle('dark', dark);
    $('ending-card').hidden = $('ending-words').hidden = true;
    box.className = 'ending-art ' + art; box.replaceChildren(); box.style.backgroundImage = '';
    if (art !== 'flood') { box.style.backgroundImage = `url(assets/ending-${art}.webp)`; return; }
    // 用这一周来过的人铺满屏幕，每人一张，只取 12 位，免得手机吃不消
    const people = new Map(Object.values(DAYS).flatMap(day => day.cases).filter(c => window.XIAOKE_ART[c.id].face).map(c => [c.name, c.id]));
    const ids = shuffle([...people.values()]).slice(0, 12);
    for (let i = 0; i < 32; i++) {
      const id = ids[i % 12], tile = el('span', 'tile'), shot = el('span', 'shot'), [x, y, w, h] = window.XIAOKE_ART[id].face;
      crop(shot, id, [Math.max(0, x - 5), Math.max(0, y - 5), w + 10, h + 14], .95);
      tile.style.animationDelay = `${i * .06}s`;
      tile.append(shot, el('i', '', '来电'));
      box.append(tile);
    }
    box.append(el('b', 'queue', '等待中：9999+'));
  }
  async function tell(lines) {
    const box = $('ending-words'), tap = $('tap');
    tap.hidden = false; box.hidden = false;
    for (const line of lines) {
      const ke = line.who === 'ke';
      box.className = 'ending-words ' + line.who;
      $('ending-face').hidden = !ke;
      if (ke) setFace($('ending-face'), line.mood);
      $('ending-name').textContent = ke ? '小克' : line.name || '';
      if (line.sfx) sfx[line.sfx]();
      $('ending').classList.toggle('dark', Boolean(line.dark));
      await type($('ending-line'), plain(line.text), {pitch: ke ? 620 : 470, gain: line.who === 'note' ? .0001 : .035, ready: () => box.classList.add('ready')});
    }
    tap.hidden = true; box.hidden = true;
  }
  function curtain(key, sum) {
    const {art, dark} = WEEKEND.endings[key], card = {mode: 'week', ending: key, right: sum.right, score: sum.score};
    if ($('ending').hidden) stage(art, Boolean(dark)); // 刚从最后一份档案回来
    $('ending-card').replaceChildren(el('small', '', '这一周的结局'), tally(card), el('p', 'fine', verse(card)),
      button('big', '分享战绩', () => share(card)),
      button('plain', '回到排班表', week));
    $('ending-card').hidden = false;
  }
  async function sealSelf(kind) {
    const {self} = WEEKEND, sum = run.self;
    await stampDown(kind);
    await wait(500);
    S = null;
    note(['小克：', ...self[kind]], '下班', () => curtain('model', sum), {ke: self.ke, mood: 'moved'});
  }

  // ---------- 分享 ----------
  const nameOf = id => ([...POOL, ...Object.values(DAYS).flatMap(day => day.cases)].find(c => c.id === id) || {}).name;
  function verse({mode, last, wronged, quit, late, ending}) {
    if (mode === 'week') return WEEKEND.endings[ending].verse;
    if (quit) return '红心没扣完，自己先下班了。';
    if (late) return '最后一位，没来得及盖章。';
    if (!last) return DAYS[mode] ? '一个都没判错。' : '';
    const name = nameOf(last).replace(/^(?=[A-Za-z])/, ' ').replace(/([A-Za-z])$/, '$1 '); // 西文名字两边留空
    return (DAYS[mode] ? '可惜' : '最后') + (wronged ? `误封了${name.trimEnd()}。` : `被${name}骗过去了。`);
  }
  function share(card) {
    wake();
    XIAOKE_SHARE.open({...card, rank: rank(card), verse: verse(card)});
  }
  // 别人分享的链接：index.html?m=endless&n=12&s=1650&x=wang&k=b
  function guest(card) {
    const day = DAYS[card.mode], ready = day && unlocked(card.mode);
    const [name, words, join, start] = day ? [day.day, ready ? '这位同事刚下班。明天的班还空着，您能来吗？' : '这位同事刚下班。新人都从周一上起，您能来吗？', '我也来上班', () => morning(ready ? card.mode : 'monday')] : {
      week: ['一周结束', '这位同事上完了一整周。下周一还缺人，您能来吗？', '我也来上班', () => morning('monday')],
      endless: ['无尽模式', '这位同事刚下班。电话还在响，您能来顶一会儿吗？', '我来顶班', night],
      survival: ['生存模式', '这位同事刚下班。每题十秒，错一次就走人。您来试试？', '我来试试', rush]
    }[card.mode];
    $('guest').replaceChildren(
      speech('同事的战绩 · ' + name, 'calm', words),
      tally(card), el('p', 'score', `${XIAOKE_SHARE.points(card)}。${verse(card)}`),
      button('big', join, () => { wake(); start(); }),
      button('plain', '先看看封面', cover));
    show('guest');
  }

  // ---------- 接线 ----------
  const ranking = XIAOKE_RANK({store, el, button});
  wireStamp('ban'); wireStamp('pass');
  $('start-normal').onclick = () => { wake(); sfx.paper(); week(); };
  $('start-endless').onclick = () => { wake(); night(); };
  $('start-survival').onclick = () => { wake(); rush(); };
  $('week-back').onclick = cover;
  $('week-ending').onclick = () => { wake(); weekend(); };
  // 平台不许站外跳转，来源都写成文字；作者的 B站主页走官方跳转，在别处打开时只是一段字
  const authors = document.querySelectorAll('[data-space]');
  authors.forEach(button => button.onclick = () => { window.toy.navigate({type: 'space', id: button.dataset.space}).catch(() => {}); });
  $('credits').onclick = () => { authors.forEach(button => button.disabled = !window.toy); $('credits-dialog').showModal(); $('credits-dialog').scrollTop = 0; };
  $('credits-close').onclick = () => $('credits-dialog').close();
  document.querySelectorAll('[data-mute]').forEach(button => button.onclick = () => { muted = !muted; store.set('muted', muted ? '1' : '0'); wake(); mix(); paintMute(); });
  $('folder').onclick = event => {
    event.stopPropagation();
    if (S && S.held) return press(S.held);
    openSheet('file');
  };
  for (const [key, id] of Object.entries(PAPERS)) $(id).onclick = () => openSheet(key);
  $('book').onclick = () => { if (S && S.ready) openSheet('manual'); };
  $('subtitle').onclick = () => { if (S && S.ready && !S.busy) openSheet('talk'); };
  $('put-down').onclick = closeSheet;
  $('ask').onclick = ask;
  desk.addEventListener('click', event => {
    if (S && S.held && !S.busy && !event.target.closest('.stamp, .folder')) putBack();
  });
  for (const change of ['resize', 'safearea']) addEventListener(change, () => { if (S) { rest(); coach(); if (!survival()) frameFeed(); } });
  document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume(); if (music && music.tag) mix(); });
  paintMute();
  const card = XIAOKE_SHARE.read(location.search, id => Boolean(nameOf(id)));
  card ? guest(card) : cover();
})();
