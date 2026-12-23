// 战绩分享。B站 App 里走 Toy SDK（window.toy），别处退回浏览器自带的分享、下载和复制。
// 战绩写在链接的查询参数里：m 模式，n 审对几位，s 分数（生存模式记平均用时，单位 0.1 秒），t 铁证数，x 最后判错的人，k 怎么错的，e 整周的结局。
const XIAOKE_SHARE = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const MODES = {monday: {name: '普通模式 · 周一', most: 5}, tuesday: {name: '普通模式 · 周二', most: 5}, wednesday: {name: '普通模式 · 周三', most: 5},
    thursday: {name: '普通模式 · 周四', most: 5}, friday: {name: '普通模式 · 周五', most: 5}, week: {name: '普通模式 · 一整周', most: 25},
    endless: {name: '无尽模式', most: 999}, survival: {name: '生存模式', most: 999}};
  const KINDS = {b: 'ban', p: 'pass', q: 'quit', t: 'late'};
  const ENDINGS = ['home', 'flood', 'quiet', 'model'];
  const points = ({mode, score}) => mode === 'survival' ? `平均 ${(score / 10).toFixed(1)} 秒盖一个章` : `${score} 分`;

  function pathOf({mode, right, score, solid, last, wronged, quit, late, ending}) {
    const query = new URLSearchParams({m: mode, n: right, s: score});
    if (solid !== undefined) query.set('t', solid);
    if (ending) query.set('e', ending);
    if (quit) query.set('k', 'q');
    else if (last) { query.set('x', last); query.set('k', late ? 't' : wronged ? 'b' : 'p'); }
    return 'index.html?' + query;
  }
  // 链接谁都能改，所以只认数字和名单里的人，不认的一律丢掉
  function read(search, known) {
    const query = new URLSearchParams(search), mode = query.get('m');
    if (!Object.hasOwn(MODES, mode || '')) return null;
    const number = (key, most) => { const text = query.get(key) || ''; return /^\d{1,6}$/.test(text) ? Math.min(Number(text), most) : 0; };
    const right = number('n', MODES[mode].most), kind = KINDS[query.get('k')], last = query.get('x');
    return {mode, right, score: number('s', mode === 'survival' ? 100 : right * 150), last: last && kind && kind !== 'quit' && known(last) ? last : undefined, wronged: kind === 'ban', quit: kind === 'quit', late: kind === 'late',
      ending: mode === 'week' ? ENDINGS.find(name => name === query.get('e')) || ENDINGS[0] : undefined};
  }

  const within = (job, ms) => Promise.race([job, new Promise((_, fail) => setTimeout(() => fail(new Error('timeout')), ms))]);
  async function can(ability) {
    try { return Boolean(window.toy && await within(window.toy.isSupport(ability), 1500)); } catch { return false; }
  }
  async function qrcode(path) {
    try {
      if (!await can('getQrCode')) return null;
      return await within(window.toy.getQrCode({path, size: 400}), 5000);
    } catch { return null; }
  }
  const picture = src => new Promise((done, fail) => { const image = new Image(); image.onload = () => done(image); image.onerror = fail; image.src = src; });

  // ---------- 海报 ----------
  const W = 900, H = 1440, TOP = 1104;
  async function draw(card, code, art) {
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    canvas.width = W; canvas.height = H;
    const text = (words, x, y, size, color, {weight = 900, align = 'left', most} = {}) => {
      pen.font = `${weight} ${size}px Yuan, "PingFang SC", "Noto Sans CJK SC", sans-serif`;
      if (most) while (size > 20 && pen.measureText(words).width > most) pen.font = pen.font.replace(/\d+px/, `${size -= 2}px`);
      pen.fillStyle = color; pen.textAlign = align; pen.fillText(words, x, y);
      return pen.measureText(words).width;
    };
    pen.fillStyle = '#f7dfcb'; pen.fillRect(0, 0, W, H);
    if (art) pen.drawImage(art, 0, 345, 941, 1155, 0, 0, W, TOP);
    text('小克封号', 44, 112, 92, '#b3261e');
    text(MODES[card.mode].name, W - 44, 104, 36, '#7d5a48', {align: 'right'});

    // 职称盖在摊开的档案右页上
    pen.save();
    pen.translate(...(art ? [648, 1002] : [W / 2, 620])); pen.rotate(-.1);
    pen.font = '900 62px Yuan, sans-serif';
    const wide = pen.measureText(card.rank).width + 44, grow = art ? 1 : Math.min(2.2, 780 / wide); // 字多就小一点，别出了边
    pen.scale(grow, grow);
    pen.fillStyle = '#fff8eaee'; pen.fillRect(-wide / 2, -52, wide, 104);
    pen.strokeStyle = '#b3261e'; pen.lineWidth = 7; pen.strokeRect(-wide / 2, -52, wide, 104);
    text(card.rank, 0, 22, 62, '#b3261e', {align: 'center'});
    pen.restore();

    pen.fillStyle = '#fdf5e3'; pen.fillRect(0, TOP, W, H - TOP);
    pen.fillStyle = '#e06a32'; pen.fillRect(0, TOP, W, 10);
    const room = code ? 590 : W - 88;
    let x = 44;
    x += text('审对', x, TOP + 134, 50, '#3b2620') + 16;
    x += text(String(card.right), x, TOP + 142, 128, '#e06a32') + 16;
    text(MODES[card.mode].most < 999 ? `/ ${MODES[card.mode].most} 位` : '位', x, TOP + 134, 50, '#3b2620');
    text(card.verse, 44, TOP + 214, 40, '#3b2620', {most: room});
    text(points(card), 44, TOP + 268, 32, '#7d5a48');
    text('同人虚构作品', 44, H - 22, 22, '#a98a72', {weight: 500});
    if (code) {
      pen.imageSmoothingEnabled = false;
      pen.fillStyle = '#fff'; pen.fillRect(W - 268, TOP + 36, 228, 228);
      pen.drawImage(code, W - 260, TOP + 44, 212, 212);
      text('扫码来上班', W - 154, TOP + 304, 30, '#3b2620', {align: 'center'});
    }
    return canvas;
  }
  async function poster(card, qr) {
    await Promise.all([500, 900].map(weight => document.fonts.load(`${weight} 40px Yuan`, '小克封号').catch(() => {})));
    const [art, code] = await Promise.all([picture('assets/cover.webp').catch(() => null), qr ? picture(qr.base64).catch(() => null) : null]);
    // 直接双击打开文件时，浏览器不许导出带图的画布，这时退回纯文字版
    for (const image of [art, null]) {
      try { return (await draw(card, code, image)).toDataURL('image/jpeg', .88); } catch { /* 换下一种 */ }
    }
    return null;
  }
  function fileOf(data) {
    const raw = atob(data.split(',')[1]), bytes = Uint8Array.from(raw, char => char.charCodeAt(0));
    return new File([bytes], '小克封号-战绩.jpg', {type: 'image/jpeg'});
  }

  // ---------- 三个按钮 ----------
  const tip = words => { $('share-tip').textContent = words; };
  function attempt(job, done, failed) {
    return async () => {
      try { await job(); tip(done); }
      catch (error) {
        const kind = error && (error.saveReason || error.type || error.name);
        if (kind === 'user_cancelled' || kind === 'AbortError') return;
        tip(kind === 'permission_denied' ? '没有相册权限，请到系统设置里打开。' : failed);
      }
    };
  }
  async function copy(link) {
    try { await navigator.clipboard.writeText(link); return; } catch { /* 换老办法 */ }
    const box = document.createElement('textarea');
    box.value = link; box.style.cssText = 'position:fixed;opacity:0';
    $('share-dialog').append(box); box.select();
    const copied = document.execCommand('copy');
    box.remove();
    if (!copied) throw new Error('copy');
  }
  function download(file) {
    const link = document.createElement('a'), url = URL.createObjectURL(file);
    link.href = url; link.download = file.name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  let turn = 0;
  async function open(card) {
    const mine = ++turn, dialog = $('share-dialog'), image = $('poster'), actions = $('share-actions'), path = pathOf(card);
    actions.replaceChildren(); image.removeAttribute('src'); image.alt = '';
    tip('正在打印海报……');
    dialog.showModal();
    const [qr, toyPicture, toySave, toyLink] = await Promise.all([qrcode(path), can('sharePicture'), can('saveImageToAlbum'), can('share')]);
    const data = await poster(card, qr);
    if (mine !== turn || !dialog.open) return;
    // 网页上能发的链接：平台给的最准；自己托管时用当前地址；嵌在别处或本地文件就不提供
    const here = /^https?:$/.test(location.protocol) && window.top === window ? new URL(path, location.href).href : '';
    const link = (qr && qr.url) || here, words = `我在《小克封号》${MODES[card.mode].name}审对 ${card.right} 位，${card.verse}`;
    const add = (name, action) => {
      const button = document.createElement('button');
      button.className = actions.children.length ? 'plain' : 'big';
      button.textContent = name; button.onclick = action; actions.append(button);
    };
    if (data) {
      image.src = data;
      image.alt = `战绩海报：${MODES[card.mode].name}，审对 ${card.right} 位，${card.rank}。${card.verse}`;
      const file = fileOf(data), files = {files: [file]};
      if (toyPicture) add('分享图片', attempt(() => window.toy.sharePicture({base64Data: data}), '', '没有分享出去，请先保存图片。'));
      else if (navigator.canShare && navigator.canShare(files)) add('分享图片', attempt(() => navigator.share(files), '', '没有分享出去，请先保存图片。'));
      if (toySave) add('保存图片', attempt(() => window.toy.saveImageToAlbum({base64Data: data}), '存进相册了。', '没有存成，请截图保存。'));
      else add('保存图片', attempt(() => download(file), '已经开始下载。没有反应的话，请长按图片保存。', '没有存成，请长按图片保存。'));
    }
    if (toyLink) add('发链接', attempt(() => window.toy.share({path}), '', '没有发出去，请稍后再试。'));
    else if (link) add('复制链接', attempt(() => copy(`${words}\n${link}`), '链接已复制，去粘贴给朋友吧。', `没有复制成功，请手动复制：${link}`));
    tip(data ? '' : '海报没有打印出来。');
  }
  document.addEventListener('DOMContentLoaded', () => { $('share-close').onclick = () => $('share-dialog').close(); });
  return {open, read, pathOf, points};
})();
