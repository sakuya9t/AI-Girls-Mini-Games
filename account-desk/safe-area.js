// B站 App 里全屏显示，状态栏和右上角的胶囊按钮会压住页面，四边留多少以 SDK 给的 safeArea 为准。
// 普通网页没有容器，这几个调用会报错，那就沿用 style.css 里的默认值。
(() => {
  const root = document.documentElement, sdk = document.querySelector('script[src*="toy-sdk"]');
  function fit(state) {
    if (!state || !state.safeArea) return;
    for (const side of ['top', 'right', 'bottom', 'left']) root.style.setProperty('--' + side, Math.max(0, Number(state.safeArea[side]) || 0) + 'px');
    dispatchEvent(new Event('safearea'));
  }
  async function read() {
    try { fit(await window.toy.getContainerState()); } catch { /* 不在 App 里 */ }
  }
  function start() {
    if (!window.toy) return;
    read();
    try { window.toy.onContainerChange(fit); } catch { /* 不在 App 里 */ }
    addEventListener('resize', read); // 旧客户端可能不通知变化，转屏后再读一次
  }
  if (window.toy) start(); else if (sdk) sdk.addEventListener('load', start);
})();
