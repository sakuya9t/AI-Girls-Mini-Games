// 无尽、生存两个模式的排行榜，用 B站 Toy SDK 的官方榜位；没有 SDK 的地方不显示入口。
// 榜上只能存一个整数，按高低排，所以把两件事拼成一个数：先比审对几位，一样多时无尽比铁证，生存比手速。
// 所有玩家共用一份请求额度：成绩只在下班时交，榜单看过一分钟内不重取，遇到 307044 隔几秒再试。
const XIAOKE_RANK = ({store, el, button}) => {
  const $ = id => document.getElementById(id);
  const MOST = 16777215, FRESH = 60000, CROWDED = 307044;
  const BOARDS = {
    endless: {board: 1, name: '无尽模式', step: 10000, side: low => `铁证 ${low} 份`},
    survival: {board: 2, name: '生存模式', step: 1000, side: low => `平均 ${(Math.max(0, 100 - low) / 10).toFixed(1)} 秒`}
  };
  const pack = ({step}, right, low) => Math.min(right, Math.floor(MOST / step) - 1) * step + Math.min(Math.max(0, low), step - 1);
  const unpack = ({step, side}, score) => { const right = Math.max(0, Math.floor(score / step)); return [right, side(Math.max(0, score - right * step))]; };

  const top = mode => Number(store.get('rank-' + mode)) || 0;
  const unsent = mode => top(mode) > (Number(store.get(`rank-${mode}-sent`)) || 0);
  const joined = () => store.get('rank-joined') === '1';
  const pages = {}, dialog = $('rank-dialog'), list = $('rank-list'), join = $('rank-join');
  const tip = text => { $('rank-tip').textContent = text; };
  let turn = 0, now = 'endless';

  const within = (job, ms) => Promise.race([job, new Promise((_, fail) => setTimeout(() => fail(new Error('timeout')), ms))]);
  async function patient(job, busy = () => {}) {
    for (const pause of [2000, 5000, 0]) {
      try { return await job(); } catch (error) {
        if (!pause || !error || error.code !== CROWDED) throw error;
        busy(); await new Promise(done => setTimeout(done, pause));
      }
    }
  }
  function reason(error, other) {
    if (error && error.code === CROWDED) return '排行榜现在人太多，请过一会儿再来。';
    return {not_logged_in: '登录 B站以后才能上榜。', user_denied: '您没有同意，成绩就没有交。', unsupported: '这里打不开排行榜，请到 B站 App 里看。'}[error && error.type] || other;
  }
  async function submit(mode) {
    const score = top(mode);
    await window.toy.submitScore({board: BOARDS[mode].board, score});
    store.set(`rank-${mode}-sent`, score); store.set('rank-joined', '1');
    delete pages[mode];
  }
  const myRank = mode => within(window.toy.getMyRank({board: BOARDS[mode].board}), 10000);

  function line(mode, row, me) {
    const item = el('li', me && me.ranked && me.rank === row.rank ? 'me' : ''), face = new Image(), mark = el('em');
    const [right, side] = unpack(BOARDS[mode], row.score);
    face.alt = ''; face.loading = 'lazy'; face.referrerPolicy = 'no-referrer';
    face.onerror = () => face.removeAttribute('src'); // 头像没取到就留一个圆点
    if (/^(https?:)?\/\//.test(row.avatar)) face.src = row.avatar.replace(/^(https?:)?/, 'https:');
    mark.append(el('strong', '', right + ' 位'), el('small', '', side));
    item.append(el('b', '', String(row.rank)), face, el('span', '', row.nickname || '匿名同事'), mark);
    return item;
  }
  async function fetchPage(mode, busy) {
    const rows = await patient(() => within(window.toy.getRankList({board: BOARDS[mode].board, limit: 50}), 10000), busy);
    const me = joined() ? await patient(() => myRank(mode), busy).catch(() => null) : null;
    return pages[mode] = {at: Date.now(), rows: Array.isArray(rows) ? rows : [], me};
  }
  async function show(mode) {
    const mine = ++turn, gone = () => mine !== turn || !dialog.open, {name} = BOARDS[mode], best = top(mode);
    now = mode;
    for (const tab of dialog.querySelectorAll('[data-board]')) {
      const on = tab.dataset.board === mode;
      tab.classList.toggle('on', on); tab.setAttribute('aria-selected', String(on));
    }
    list.replaceChildren(); join.hidden = true;
    if (!dialog.open) dialog.showModal();
    let page = pages[mode];
    if (!page || Date.now() - page.at > FRESH) {
      tip('正在取榜单……');
      try { page = await fetchPage(mode, () => { if (!gone()) tip('看榜的人有点多，正在重试……'); }); } catch (error) {
        if (!gone()) tip(reason(error, '榜单没有取到，请稍后再试。'));
        return;
      }
      if (gone()) return;
    }
    const {rows, me} = page;
    list.replaceChildren(...(rows.length ? rows.map(row => line(mode, row, me)) : [el('li', 'nobody', '还没有人上榜。第一名的位置空着。')]));
    list.scrollTop = 0;
    join.hidden = !unsent(mode);
    join.textContent = `交上我的成绩：审对 ${unpack(BOARDS[mode], best)[0]} 位`;
    tip(me && me.ranked ? `我是第 ${me.rank} 名，审对 ${unpack(BOARDS[mode], me.score).join(' 位，')}`
      : unsent(mode) ? '上榜以后，大家会看到您的 B站昵称和头像。'
      : best ? '' : `上完一次${name}的班，就能上榜。`);
  }
  const scene = () => document.querySelector('.scene:not([hidden])');
  async function handIn() {
    const mode = now, from = scene();
    dialog.close(); // 平台的确认框画在页面里，弹窗开着会把它挡住
    let words = '';
    try { await submit(mode); } catch (error) { words = reason(error, '成绩没有交上去，请稍后再试。'); }
    if (scene() !== from) return; // 已经去干别的了，不再弹出来
    await show(mode);
    if (words && now === mode) tip(words);
  }

  // 下班时调用：记下最好成绩；上过榜的人自动交，返回要放进结算页的按钮
  function settle(mode, right, low) {
    const score = pack(BOARDS[mode], right, low);
    if (right && score > top(mode)) store.set('rank-' + mode, score);
    if (!window.toy) return [];
    const open = button('plain', '排行榜', () => show(mode));
    if (joined() && unsent(mode)) {
      open.textContent = '排行榜 · 正在交成绩';
      patient(() => submit(mode)).then(() => myRank(mode))
        .then(me => { open.textContent = me && me.ranked ? `排行榜 · 我是第 ${me.rank} 名` : '排行榜'; }, () => { open.textContent = '排行榜'; });
    }
    return [open];
  }

  const reveal = () => { $('ranking').hidden = !window.toy; }, sdk = document.querySelector('script[src*="toy-sdk"]');
  reveal(); if (sdk) sdk.addEventListener('load', reveal);
  $('ranking').onclick = () => show(now);
  $('rank-close').onclick = () => dialog.close();
  join.onclick = handIn;
  for (const tab of dialog.querySelectorAll('[data-board]')) tab.onclick = () => show(tab.dataset.board);
  return {settle};
};
