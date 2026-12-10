(() => {
  const $ = id => document.getElementById(id);
  const home = $('home');
  const study = $('study');
  const previous = new Map();
  let course, cards, answers, locked;

  function shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function catalog() {
    for (const item of courses) {
      const button = document.createElement('button');
      button.className = 'course ' + item.color;
      button.innerHTML = `<span class="icon"><svg aria-hidden="true"><use href="#${item.icon}"/></svg></span>
        <span><strong>${item.name}</strong><small>${item.topic}</small></span><span class="arrow" aria-hidden="true">→</span>`;
      button.onclick = () => start(item);
      $('catalog').append(button);
    }
  }
  function start(item) {
    course = item;
    const lastSet = previous.get(item) || [];
    const unseen = shuffled(item.claims.filter(claim => !lastSet.includes(claim)));
    cards = shuffled([...unseen, ...shuffled(lastSet)].slice(0, 5));
    previous.set(item, cards);
    answers = [];
    home.hidden = true;
    study.hidden = false;
    study.className = item.color;
    showCard();
  }
  function showHome() {
    study.hidden = true;
    home.hidden = false;
    $('catalog').children[courses.indexOf(course)].focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  function progress() {
    return cards.map((card, i) => {
      const state = i < answers.length ? (answers[i] === card[1] ? 'done' : 'wrong') : i === answers.length ? 'current' : '';
      return '<i class="' + state + '"></i>';
    }).join('');
  }
  function showCard() {
    locked = false;
    const i = answers.length;
    study.innerHTML = `<div class="meta"><button class="link" id="back">← 返回选课</button><strong>第 ${i + 1} 题，共 ${cards.length} 题</strong></div>
      <div class="track" aria-hidden="true">${progress()}</div>
      <article class="claim-card">
        <div class="speaker"><span class="avatar"><img src="assets/grok.webp" alt=""></span>Grok 娘 · ${course.name}</div>
        <div class="paper"><small>这是真的吗？</small><h2 tabindex="-1">${cards[i][0]}</h2></div>
        <div class="answers"><button class="choice" id="yes">✓ 对</button><button class="choice" id="no">× 错</button></div>
        <section class="feedback" hidden></section></article>`;
    $('back').onclick = showHome;
    $('yes').onclick = () => answer(true);
    $('no').onclick = () => answer(false);
    study.querySelector('h2').focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  function answer(value) {
    if (locked) return;
    locked = true;
    const [, truth, why] = cards[answers.length];
    answers.push(value);
    study.querySelector('.answers').hidden = true;
    study.querySelector('.track').innerHTML = progress();
    const feedback = study.querySelector('.feedback');
    feedback.hidden = false;
    const verdict = truth ? '对' : '错';
    feedback.innerHTML = `<h3 tabindex="-1">${truth === value ? '答对了' : '答错了'}，这个说法是${verdict}的。</h3><p>${why}</p>
      <button class="primary" id="next">${answers.length === cards.length ? '查看成绩' : '下一题'} →</button>`;
    $('next').onclick = answers.length === cards.length ? finish : showCard;
    feedback.querySelector('h3').focus({preventScroll:true});
    feedback.scrollIntoView({block:'nearest'});
  }
  function finish() {
    const total = answers.filter((value, i) => value === cards[i][1]).length;
    study.innerHTML = `<article class="result-card"><small>${course.name}</small><h2 tabindex="-1">本组答题完成</h2>
      <p class="score">${total}<small> / ${cards.length} 题答对</small></p>
      <details><summary>回顾本组答题</summary><ol>${cards.map(([claim, truth, why], i) =>
        '<li><b>' + claim + '</b><p>你的判断：' + (answers[i] ? '对' : '错') + '。<strong>' + (answers[i] === truth ? '答对了。' : '答错了。') + '</strong> ' + why + '</p></li>'
      ).join('')}</ol></details><div class="actions"><button class="primary" id="again">再来一组 →</button><button class="secondary" id="courses">重新选课</button></div></article>`;
    $('again').onclick = () => start(course);
    $('courses').onclick = showHome;
    study.querySelector('h2').focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  catalog();
  $('credits').onclick = () => $('credit-dialog').showModal();
})();
