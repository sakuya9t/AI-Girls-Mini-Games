(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const field = byId('field');
  const player = byId('player');
  const drops = byId('drops');
  const panel = byId('panel');
  const action = byId('action');
  const preview = field.querySelector('.preview');
  const pauseButton = byId('pause-button');
  const audioButton = byId('audio');
  const credits = byId('credits');
  const hearts = [...byId('lives').children];
  const keys = new Set();
  const bowls = [];
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  function read(key) {
    try { return localStorage.getItem('ricefall.' + key); } catch { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem('ricefall.' + key, value); } catch { /* Storage is optional. */ }
  }

  let state = 'ready';
  let score = 0;
  let lives = hearts.length;
  let best = Math.max(0, Number(read('best')) || 0);
  let muted = read('mute') === 'true';
  let audioContext;
  let frame = 0;
  let previousTime = 0;
  let nextDrop = 0;
  let elapsed = 0;
  let playerX = 0.5;
  let pointer = null;
  let width, height, trayY, playerWidth, bowlWidth, bowlHeight;
  let missTimer;
  byId('best').textContent = best;

  function renderPlayer() {
    const margin = playerWidth / (2 * width);
    playerX = clamp(playerX, margin, 1 - margin);
    player.style.left = playerX * width + 'px';
  }

  function renderBowl(bowl) {
    const x = bowl.x * width - bowlWidth / 2;
    bowl.node.style.transform = 'translate(' + x + 'px,' + bowl.y * height + 'px) rotate(' + bowl.angle + 'deg)';
  }

  function measure() {
    width = field.clientWidth;
    height = field.clientHeight;
    playerWidth = player.offsetWidth;
    trayY = (player.offsetTop + player.offsetHeight * 0.04) / height;
    // Match the responsive sprite width used by .drop.
    const sample = document.createElement('img');
    sample.className = 'drop';
    drops.append(sample);
    bowlWidth = sample.getBoundingClientRect().width;
    bowlHeight = bowlWidth * 64 / 80;
    sample.remove();
    renderPlayer();
    bowls.forEach(renderBowl);
  }

  function updateSoundButton() {
    audioButton.querySelector('use').setAttribute('href', muted ? '#silent' : '#sound');
    audioButton.setAttribute('aria-label', muted ? 'Enable sound' : 'Mute sound');
  }

  function prepareAudio() {
    if (muted) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audioContext ||= new Audio();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    } catch { /* Audio is optional. */ }
  }

  function tone(frequency, duration, delay = 0) {
    if (muted || audioContext?.state !== 'running') return;
    const start = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.001, start);
    volume.gain.exponentialRampToValueAtTime(0.10, start + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(volume).connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  function updateScore() {
    byId('score').textContent = score;
    if (score > best) {
      best = score;
      byId('best').textContent = best;
      save('best', best);
    }
    hearts.forEach((heart, index) => heart.classList.toggle('lost', index >= lives));
    byId('lives').setAttribute('aria-label', lives + ' lives');
  }

  function pointEffect(x) {
    const label = document.createElement('span');
    label.className = 'points';
    label.textContent = '+1';
    label.style.left = x * width + 'px';
    label.style.top = trayY * height + 'px';
    drops.append(label);
    label.addEventListener('animationend', () => label.remove(), {once:true});
  }

  function spawnBowl() {
    const node = document.createElement('img');
    node.src = 'assets/bowl.svg';
    node.className = 'drop';
    node.alt = '';
    const margin = Math.max(bowlWidth, playerWidth) / (2 * width);
    const bowl = {
      node,
      x: margin + Math.random() * (1 - 2 * margin),
      y: -bowlHeight / height,
      speed: 0.25 + Math.min(0.19, elapsed * 0.002),
      angle: Math.random() * 24 - 12,
      spin: Math.random() * 12 - 6
    };
    bowls.push(bowl);
    drops.append(node);
    renderBowl(bowl);
  }

  function showPanel(title, message, button) {
    byId('title').textContent = title;
    byId('message').textContent = message;
    action.querySelector('span').textContent = button;
    panel.hidden = false;
    pauseButton.hidden = true;
    action.focus({preventScroll:true});
  }

  function stopRound(nextState) {
    cancelAnimationFrame(frame);
    state = nextState;
    keys.clear();
    pointer = null;
  }

  function pause() {
    if (state !== 'playing') return;
    stopRound('paused');
    showPanel('Paused', 'Resume to keep catching.', 'Resume');
  }

  function miss() {
    lives--;
    updateScore();
    field.classList.add('missed');
    clearTimeout(missTimer);
    missTimer = setTimeout(() => field.classList.remove('missed'), 200);
    tone(185, 0.16);
    if (lives === 0) {
      stopRound('over');
      drops.replaceChildren();
      bowls.length = 0;
      const result = 'You caught ' + score + (score === 1 ? ' bowl.' : ' bowls.');
      showPanel('Round over', result, 'Play again');
      byId('announcement').textContent = 'Round over. ' + result;
    } else {
      byId('announcement').textContent = lives + (lives === 1 ? ' life left.' : ' lives left.');
    }
  }

  function tick(now) {
    if (state !== 'playing') return;
    const dt = Math.min(0.05, Math.max(0, (now - previousTime) / 1000));
    previousTime = now;
    elapsed += dt;
    const direction = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
    if (direction) {
      playerX += direction * dt * 0.92;
      renderPlayer();
    }
    nextDrop -= dt;
    if (nextDrop <= 0) {
      spawnBowl();
      nextDrop = Math.max(0.91, 1.6 - elapsed * 0.008);
    }
    for (let i = bowls.length - 1; i >= 0; i--) {
      const bowl = bowls[i];
      const oldBottom = bowl.y + bowlHeight / height;
      bowl.y += bowl.speed * dt;
      bowl.angle += bowl.spin * dt;
      const crossed = oldBottom <= trayY && bowl.y + bowlHeight / height >= trayY;
      const aligned = Math.abs(bowl.x - playerX) * width <= playerWidth * 0.39 + bowlWidth * 0.23;
      if (crossed && aligned) {
        score++;
        updateScore();
        pointEffect(bowl.x);
        tone(659, 0.12);
        tone(880, 0.16, 0.07);
      } else if (bowl.y >= 1) {
        miss();
        if (state === 'over') return;
      } else {
        renderBowl(bowl);
        continue;
      }
      bowl.node.remove();
      bowls.splice(i, 1);
    }
    frame = requestAnimationFrame(tick);
  }

  function play() {
    if (state === 'playing') return;
    prepareAudio();
    if (state !== 'paused') {
      score = elapsed = 0;
      nextDrop = 0.15;
      lives = hearts.length;
      playerX = 0.5;
      bowls.length = 0;
      drops.replaceChildren();
      byId('announcement').textContent = '';
      updateScore();
    }
    state = 'playing';
    preview.hidden = panel.hidden = true;
    pauseButton.hidden = false;
    measure();
    previousTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function moveTo(event) {
    const bounds = field.getBoundingClientRect();
    playerX = (event.clientX - bounds.left - field.clientLeft) / width;
    renderPlayer();
  }
  field.addEventListener('pointerdown', event => {
    if (state !== 'playing' || pointer !== null || event.button !== 0 || event.target.closest('button')) return;
    pointer = event.pointerId;
    field.setPointerCapture(pointer);
    moveTo(event);
  });
  field.addEventListener('pointermove', event => {
    if (state === 'playing' && event.pointerId === pointer) moveTo(event);
  });
  field.addEventListener('lostpointercapture', event => {
    if (event.pointerId === pointer) pointer = null;
  });
  document.addEventListener('keydown', event => {
    if (credits.open || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      if (state === 'playing') pause();
      else if (state === 'paused' && !event.repeat) play();
    } else if (state === 'playing' && ['ArrowLeft','ArrowRight'].includes(event.key)) {
      event.preventDefault();
      keys.add(event.key);
    }
  });
  document.addEventListener('keyup', event => keys.delete(event.key));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);
  action.addEventListener('click', play);
  pauseButton.addEventListener('click', pause);
  audioButton.addEventListener('click', () => {
    muted = !muted;
    save('mute', muted);
    updateSoundButton();
    prepareAudio();
    tone(740, 0.12);
  });
  byId('credits-open').addEventListener('click', () => {
    pause();
    credits.showModal();
  });
  credits.addEventListener('close', () => { if (state === 'paused') action.focus(); });

  updateSoundButton();
  measure();
  new ResizeObserver(measure).observe(field);
})();
