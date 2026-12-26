import { puzzles, initial, swap, solved, suggest } from './puzzles.js';

const $ = id => document.getElementById(id);
const key = 'hanzi-repair:2';
const dialog = document.querySelector('dialog');
const chapters = [
  { title: '初识', start: 0 },
  { title: '辨形', start: 12 },
  { title: '巧手', start: 36 },
];
const chapterOf = i => chapters.findLast(c => i >= c.start);
const number = n => String(n + 1).padStart(2, '0');
let saved;
try {
  saved = JSON.parse(localStorage.getItem(key));
  if (!saved) {
    const old = JSON.parse(localStorage.getItem('hanzi-repair:1'));
    // The old two-word scores are unbeatable on the new boards. Keep the original save intact.
    if (old) saved = { ...old, best: Object.fromEntries(
      Object.entries(old.best || {}).filter(([i]) => i >= chapters[1].start && i < puzzles.length)
    ) };
  }
} catch {}
let level = Number.isInteger(saved?.level) && puzzles[saved.level] ? saved.level : 0;
let best = saved?.best && typeof saved.best === 'object' ? saved.best : {};
let sound = saved?.sound !== false;
let history = [], order = initial(level), moves = 0;
let selected = -1, hint = null, audio;
const valid = value => Array.isArray(value) && [...value].sort().join() === [...order].sort().join();
if (valid(saved?.order)) {
  order = saved.order;
  history = Array.isArray(saved.history) ? saved.history.filter(valid) : [];
  moves = Number.isInteger(saved.moves) ? saved.moves : history.length;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ level, best, sound, order, moves, history }));
  } catch {}
}
function tap(freq = 490) {
  if (!sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const tone = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
    tone.frequency.value = freq;
    gain.gain.setValueAtTime(.06, now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .22);
    tone.connect(gain).connect(audio.destination);
    tone.start(); tone.stop(now + .23);
  } catch {}
}
function show(title, html, label, action) {
  $('subtitle').textContent = title;
  $('content').innerHTML = html;
  $('primary').hidden = !label;
  $('primary').textContent = label || '';
  $('primary').onclick = () => { dialog.close(); action?.(); };
  if (!dialog.open) dialog.showModal();
  $('content').scrollTop = 0;
  if (label) $('primary').focus();
}
function choose() {
  let html = '<p class="summary">已修好 ' + Object.keys(best).length + ' / ' + puzzles.length + ' 关 · 红点表示已完成</p>';
  for (const chapter of chapters) {
    html += '<b>' + chapter.title + ' · ' + puzzles[chapter.start].length + ' 个词</b><div class="levels">';
    puzzles.forEach((_, i) => {
      if (chapterOf(i) === chapter) html += '<button data-level="' + i + '" class="' +
        (i === level ? 'current ' : '') + (best[i] ? 'done' : '') +
        '" aria-label="第' + (i+1) + '关' + (best[i] ? '，最佳' + best[i] + '步' : '') + '">' + number(i) + '</button>';
    });
    html += '</div>';
  }
  show('选择关卡', html);
  $('content').querySelector('.current').scrollIntoView({ block: 'nearest' });
}
$('content').onclick = e => {
  if (e.target.dataset.level === undefined) return;
  dialog.close();
  const next = Number(e.target.dataset.level);
  if (next !== level || solved(order)) start(next);
};
function start(n) {
  level = n;
  order = initial(n); history = []; moves = 0;
  selected = -1; hint = null;
  save(); render();
}
function complete() {
  const last = level === puzzles.length-1;
  const next = puzzles.findIndex((_,i) => !best[i]);
  const target = last ? next : level + 1;
  const html = '<p class="summary">第 ' + number(level) + ' 关 · 用了 ' + moves + ' 步 · 最佳 ' + best[level] + ' 步</p>' +
    puzzles[level].map(({word,clue}) => '<div class="definition"><b>' + word + '</b><span>' + clue + '</span></div>').join('');
  show(next === -1 ? '全册修复完成' : '修好啦！', html, target === -1 ? '回到选关' : last ? '去第 ' + number(next) + ' 关' : '下一关',
    () => target === -1 ? choose() : start(target));
}
function render() {
  const rows = puzzles[level], won = solved(order);
  $('stage').textContent = chapterOf(level).title + ' · 第 ' + number(level) + ' 关';
  $('moves').textContent = moves + ' 步';
  $('board').dataset.count = rows.length;
  $('board').innerHTML = rows.map(({ word, index }, i) => {
    const { char, radical } = rows[order[i]];
    const fixed = won || (rows.length === 4 && order[i] === i), active = selected === i;
    const letters = [...word]; letters[index] = char;
    return '<button data-index="' + i + '" class="row ' +
      (fixed ? 'fixed' : active ? 'chosen' : hint?.includes(i) ? 'suggest' : '') +
      '" aria-label="' + letters.join('') + '，偏旁' + radical + (fixed ? '，已修好' : '') +
      '" aria-pressed="' + active + '"' + (fixed ? ' disabled' : '') + '>' +
      '<span class="piece">' + radical + '</span><span class="word">' +
      letters.map((c,k) => '<span class="' + (k === index ? 'change' : '') + '">' + c + '</span>').join('') +
      '</span><span class="mark">' + (fixed ? '正' : active ? '✓' : '·') + '</span></button>';
  }).join('');
  $('back').disabled = !history.length;
  $('clue').innerHTML = '<svg><use href="#hint"/></svg>' + (won ? '释义' : '提示');
  if (won) $('tip').textContent = '全部修好，点「释义」查看词义并继续';
  else if (hint) $('tip').textContent = '第 ' + (hint[0]+1) + ' 行 · ' + rows[hint[0]].clue + '，试试交换标出的两行';
  else if (selected !== -1) $('tip').textContent = '已选「' + rows[order[selected]].radical + '」，再点一行交换';
  else $('tip').innerHTML = '<span>依次点两行交换<b>偏旁</b>，' + (rows.length === 3 ? '三个词全对才盖印' : '修好一个锁定一个') + '</span>';
  soundIcon();
}
function soundIcon() {
  $('audio').setAttribute('aria-pressed', String(sound));
  $('audio').firstChild.firstChild.setAttribute('href', sound ? '#sound' : '#mute');
}
$('board').onclick = e => {
  const row = e.target.closest('button');
  if (!row || row.disabled) return;
  const i = Number(row.dataset.index);
  const keyboard = e.detail === 0;
  if (selected === -1 || selected === i) {
    selected = selected === i ? -1 : i;
    if (hint && !hint.includes(i)) hint = null;
    tap(); render();
  } else {
    history.push(order);
    if (history.length > 100) history.shift();
    order = swap(order, selected, i);
    moves++;
    const won = solved(order), fixed = order[i] === i || order[selected] === selected;
    tap(won ? 990 : order.length === 3 ? 490 : fixed ? 740 : 310);
    if (won) best[level] = Math.min(moves, best[level] || Infinity);
    selected = -1; hint = null;
    save(); render();
    if (won) return complete();
    if (order.length === 4 && !fixed) $('tip').textContent = '还有词没对上，换一组偏旁试试';
  }
  if (keyboard) ($('board').children[i].disabled ? $('board').querySelector(':enabled') : $('board').children[i])?.focus();
};
$('back').onclick = () => {
  if (!history.length) return;
  order = history.pop(); moves--; hint = null; selected = -1;
  tap(); save(); render();
};
$('again').onclick = () => { tap(); start(level); };
$('clue').onclick = () => {
  if (solved(order)) return complete();
  hint = suggest(order, selected);
  if (!hint.includes(selected)) selected = -1;
  tap(); render();
};
$('audio').onclick = () => { sound = !sound; soundIcon(); tap(); save(); };
$('levels').onclick = choose;
$('guide').onclick = () => show('修字手册',
  '<p>每行左边的小方块，是红字的左偏旁。每关的红字都有相同的右半边。</p>' +
  '<p>依次点两行交换偏旁，再点已选行可以取消。例如把「请天、晴水、清问」修成「晴天、清水、请问」。</p>' +
  '<p>三词关全部修对才盖印。四词关每修好一个词就盖印锁定。点「提示」看词义和建议，点「撤销」退回上一步。</p>' +
  '<p class="summary">进度自动保存在本机。所有关卡都可以自由选择。</p>', '开始修字');
$('close').onclick = () => dialog.close();
render();
if (solved(order)) complete();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
