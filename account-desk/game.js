(() => {
  const $ = id => document.getElementById(id);
  const shift = $('shift');
  const lobby = $('lobby');
  const dialog = $('credit-dialog');
  let files = [];
  let results = [];
  let difficulty = 'easy';
  let transcript = [];
  let decided = false;

  function shuffled(items) {
    const list = [...items];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  function rows(data) {
    return '<dl>' + data.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('') + '</dl>';
  }
  function renderQuestions() {
    const file = files[results.length];
    const count = transcript.length;
    $('rounds').textContent = count + '/2 asked';
    $('transcript').innerHTML = transcript.map(({topic, offset}) =>
      '<p class="exchange"><b>' + file.interview[topic][offset] + '</b>' + file.interview[topic][offset + 1] + '</p>'
    ).join('');
    const box = $('questions');
    box.replaceChildren();
    if (count === 2) return;
    file.interview.forEach((branch, topic) => {
      const offset = transcript.some(turn => turn.topic === topic) ? 2 : 0;
      const button = document.createElement('button');
      button.className = 'question';
      button.textContent = branch[offset];
      button.onclick = () => {
        if (decided || transcript.length !== count) return;
        transcript.push({topic, offset});
        renderQuestions();
      };
      box.append(button);
    });
  }
  function openFile() {
    const index = results.length;
    const file = files[index];
    decided = false;
    transcript = [];
    shift.innerHTML = `
      <p class="folio"><span>${difficulty} shift</span><span>File ${index + 1} / ${files.length}</span></p>
      <article class="file">
        <p class="tag">Account file ${file.id}</p><h2 tabindex="-1">Declared location</h2>
        <strong>${file.claim}</strong><blockquote>“${file.quote}”</blockquote>
        <div class="two"><section class="exhibit"><h3>Session record</h3>${rows(file.evidence)}</section>
        <section class="exhibit"><h3>Desk reference</h3>${rows(file.reference)}</section></div>
        <section class="interview"><h3>Interview <span id="rounds"></span></h3><div id="transcript" aria-live="polite"></div><div id="questions"></div></section>
        <div class="actions"><button class="stamp" id="allow">✓ Allow</button><button class="stamp ban" id="ban">× Ban account</button></div>
      </article><section id="finding" hidden></section>`;
    renderQuestions();
    $('allow').onclick = () => judge(false);
    $('ban').onclick = () => judge(true);
    shift.querySelector('h2').focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  function judge(ban) {
    if (decided) return;
    decided = true;
    const file = files[results.length];
    const correct = ban === file.ban;
    results.push({file, correct, ban});
    shift.querySelector('.actions').hidden = true;
    $('questions').replaceChildren();
    const finding = $('finding');
    finding.className = 'review' + (correct ? '' : ' incorrect');
    finding.hidden = false;
    finding.innerHTML = `<h3 tabindex="-1">${correct ? 'Correct ruling' : 'Ruling overturned'} · ${file.ban ? 'Ban' : 'Allow'}</h3>
      <p>${file.reason}</p><button id="next" class="primary">${results.length === files.length ? 'Finish shift' : 'Next file'} →</button>`;
    $('next').onclick = results.length === files.length ? finish : openFile;
    finding.querySelector('h3').focus({preventScroll:true});
    finding.scrollIntoView({block:'nearest'});
  }
  function finish() {
    const correct = results.filter(result => result.correct).length;
    shift.innerHTML = `<div class="summary"><p class="tag">${difficulty} shift · filed</p><h2 tabindex="-1">Shift complete.</h2>
      <p><strong>${correct} of ${files.length} correct rulings</strong></p>
      <ol>${results.map(({file, correct, ban}) => '<li><strong>' + file.id + '</strong> · ' + (ban ? 'Ban' : 'Allow') + ' · ' + (correct ? 'upheld' : 'overturned') + '</li>').join('')}</ol>
      <button id="again" class="primary">Choose another shift →</button></div>`;
    $('again').onclick = () => { shift.hidden = true; lobby.hidden = false; $('start').focus({preventScroll:true}); window.scrollTo(0, 0); };
    shift.querySelector('h2').focus();
    window.scrollTo(0, 0);
  }
  $('start').onclick = () => {
    difficulty = document.querySelector('input[name=level]:checked').value;
    const all = casebook[difficulty];
    files = shuffled([true, false].flatMap(ban => shuffled(all.filter(file => file.ban === ban)).slice(0, 2)));
    results = [];
    lobby.hidden = true;
    shift.hidden = false;
    openFile();
  };
  $('credits').onclick = () => dialog.showModal();
})();
