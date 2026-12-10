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
    study.innerHTML = `<div class="meta"><button class="link" id="back">← Courses</button><strong>Claim ${i + 1} of ${cards.length}</strong></div>
      <div class="track" aria-hidden="true">${progress()}</div>
      <article class="claim-card">
        <div class="speaker"><span class="avatar"><img src="assets/grok.webp" alt=""></span>Grok Girl · ${course.name}</div>
        <div class="paper"><small>Is that true?</small><h2 tabindex="-1">${cards[i][0]}</h2></div>
        <div class="answers"><button class="choice" id="yes">✓ True</button><button class="choice" id="no">× False</button></div>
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
    const verdict = truth ? 'True' : 'False';
    feedback.innerHTML = `<h3 tabindex="-1">${truth === value ? 'Correct' : 'Incorrect'} · ${verdict}</h3><p>${why}</p>
      <button class="primary" id="next">${answers.length === cards.length ? 'See results' : 'Next claim'} →</button>`;
    $('next').onclick = answers.length === cards.length ? finish : showCard;
    feedback.querySelector('h3').focus({preventScroll:true});
    feedback.scrollIntoView({block:'nearest'});
  }
  function finish() {
    const total = answers.filter((value, i) => value === cards[i][1]).length;
    study.innerHTML = `<article class="result-card"><small>${course.name}</small><h2 tabindex="-1">Study set complete.</h2>
      <p class="score">${total}<small> / ${cards.length} correct</small></p>
      <details><summary>Review your answers</summary><ol>${cards.map(([claim, truth, why], i) =>
        '<li><b>' + claim + '</b><p>Your answer was ' + (answers[i] ? 'true' : 'false') + '. <strong>' + (answers[i] === truth ? 'Correct.' : 'Incorrect.') + '</strong> ' + why + '</p></li>'
      ).join('')}</ol></details><div class="actions"><button class="primary" id="again">New set →</button><button class="secondary" id="courses">Pick a course</button></div></article>`;
    $('again').onclick = () => start(course);
    $('courses').onclick = showHome;
    study.querySelector('h2').focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  catalog();
  $('credits').onclick = () => $('credit-dialog').showModal();
})();
