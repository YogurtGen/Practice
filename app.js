import {topics,concepts,courses,sources,contentVersion,deepNotes,topicMatchesExam} from './content.js?v=20261205.1';
import {bank,eligibleQuestions,makeSession,submitAnswer,evaluateSession,retrySession,shuffle} from './engine.js?v=20261205.1';
import {EvaluationMusic} from './evaluation-music.js';
import {supportsQuizSound,playQuizSound,stopQuizSound} from './quiz-sound.js?v=20261204.2';
import {chooseReaction,defaultReaction,startRemedial,prepareRemedialQuestion,answerRemedial} from './quiz-session.js?v=20261205.1';
import {reactions} from './quiz-reactions.js?v=20261204.2';

const icons={
 book:'<path d="M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z"/><path d="M12 6v15"/>',
 home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',
 pen:'<path d="m4 16 12-12 4 4-12 12-5 1z"/><path d="m13 7 4 4"/>',
 cards:'<rect x="7" y="5" width="13" height="16" rx="2"/><path d="M16 3 5 2 3 18"/><path d="M11 10h5m-5 4h5"/>',
 chart:'<path d="M4 3v18h17M8 16v-4m5 4V8m5 8V5"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 cross:'<path d="m6 6 12 12M18 6 6 18"/>',
 sound:'<path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
 silent:'<path d="M11 5 6 9H3v6h3l5 4zM16 9l6 6m0-6-6 6"/>',
 streak:'<path d="M13 3c1 4-3 6-3 9 0 1 .5 2 1 2 2-1 3-3 4-5 2 2 4 4 4 7a7 7 0 0 1-14 0c0-3 2-6 4-8 0 3 1 4 2 4 0-5 2-7 2-9Z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 list:'<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/>',
 bulb:'<path d="M9 18h6m-6 3h6M8 15a7 7 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3z"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 flag:'<path d="M5 22V3m0 0h13l-3 5 3 5H5"/>',
 chevron:'<path d="m7 10 5 5 5-5"/>',
 moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
};
const icon=(name)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.book}</svg>`;
const esc=(value)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app=document.querySelector('#app');
const compactQuiz=matchMedia('(max-width: 1023px), (max-height: 619px)');
compactQuiz.addEventListener('change',placeAnswerFeedback);
let portraitsRequested=false;
const quizAnnouncement=document.createElement('div');
quizAnnouncement.className='quiz-announcement';
quizAnnouncement.setAttribute('role','status');
quizAnnouncement.setAttribute('aria-atomic','true');
app.after(quizAnnouncement);
const quizSoundKey='kawan-belajar-quiz-sound-v1';
let quizSoundEnabled=true;
try{quizSoundEnabled=localStorage.getItem(quizSoundKey)!=='off';}catch{}
const storageKey='kawan-belajar-v1';let storageError=false;
let saved={version:contentVersion,history:[],active:null,flashKnown:[],read:[]};
try{const raw=localStorage.getItem(storageKey);if(raw){const parsed=JSON.parse(raw);if(!parsed||!Array.isArray(parsed.history))throw new Error('Data tidak valid');saved={...saved,...parsed};if(parsed.version!==contentVersion){saved.active=null;saved.flashKnown=[];}}}catch{storageError=true;}
let route='home',selectedTopic=topics[0].id,librarySearch='',libraryExam='mix',courseSearch='',reviewOnlyWrong=true,flash=null,resultSession=null;
let closingCueTimer=null;
let flipTimer=null;
let config={courseId:courses[0].id,...courses[0].setup,cumulative:false,topicId:null};
let setupExpanded=false, countAdjusted=false, mapFilter='all';
const labels={home:'Beranda',setup:'Latihan',study:'Ruang belajar',flash:'Flip card',progress:'Riwayat latihan',sources:'Sumber & cakupan',quiz:'Latihan',results:'Evaluasi latihan'};
const examLabels={uts:'UTS',uas:'UAS',mix:'UTS + UAS'};
const topicExamLabel=topic=>examLabels[topic.alsoUas?'mix':topic.exam];
const difficultyLabels={easy:'Easy',medium:'Medium',hard:'Hard',mix:'Campuran'};
const modeCourses={setup:null,study:null,flash:null};
const pickerSearch={setup:'',study:'',flash:''};
const getCourse=id=>courses.find(c=>c.id===id);
const topicsFor=id=>topics.filter(t=>t.courseId===id);
const questionsFor=id=>bank.filter(q=>q.courseId===id);
const courseForSession=session=>getCourse(session.config.courseId)||courses[0];
function modeCourse(mode){return getCourse(modeCourses[mode]);}
let musicPreferences={enabled:true,volume:.20};
try{const stored=JSON.parse(localStorage.getItem('kawan-belajar-music-v1'));if(stored&&typeof stored.enabled==='boolean'&&typeof stored.volume==='number')musicPreferences=stored;}catch{}
const music=new EvaluationMusic({
  ...musicPreferences,
  createAudio:()=>{const element=document.createElement('audio');element.id='evaluation-audio';element.src='./audio/pajama-party.mp3';element.hidden=true;document.body.append(element);return element;},
  createContext:()=>{const AudioEngine=window.AudioContext||window.webkitAudioContext;if(!AudioEngine)throw new Error('Web Audio unavailable');return new AudioEngine();},
});
music.setVisible(!document.hidden);

function chooseCourse(courseId,mode){
  const course=getCourse(courseId);if(!course||!['setup','study','flash'].includes(mode)||!topicsFor(courseId).length)return;
  modeCourses[mode]=courseId;
  if(mode==='setup'){
    config={courseId,...course.setup,cumulative:false,topicId:null};
    setupExpanded=false;
    countAdjusted=false;
  }
  if(mode==='study'){librarySearch='';libraryExam='mix';selectedTopic=topicsFor(courseId)[0].id;}
  if(mode==='flash'){flash=null;startFlash(null,'mix',false,courseId);}
  navigate(mode);
}
function coursePickerCards(mode){
  const query=pickerSearch[mode].trim().toLowerCase();
  const available=courses.filter(c=>topicsFor(c.id).length&&`${c.title} ${c.description}`.toLowerCase().includes(query));
  if(!available.length)return `<div class="empty"><h2>Belum ada mata kuliah yang cocok.</h2><p>Coba cari dengan nama yang lebih singkat.</p>${button('Hapus pencarian','clear-picker','',`data-mode="${mode}"`)}</div>`;
  return available.map(course=>{const cardCount=concepts.filter(c=>c.courseId===course.id).length;const questionCount=questionsFor(course.id).length;return `<article class="course-panel"><div class="course-symbol">${icon('book')}</div><h2>${esc(course.title)}</h2><p class="description">${esc(course.description)}</p><div class="course-meta"><span>${topicsFor(course.id).length} topik</span><span>${mode==='setup'?questionCount+' soal':cardCount+(mode==='flash'?' kartu':' konsep')}</span></div>${button('Pilih '+esc(course.title),'choose-course','primary',`data-course="${course.id}" data-mode="${mode}"`)}</article>`;}).join('');
}
function coursePicker(mode){
  const descriptions={
    setup:'Pilih mata kuliah untuk pemanasan atau persiapan ujian.',
    study:'Buka ringkasan konsep dan contoh kasus sesuai mata kuliah.',
    flash:'Pilih mata kuliah untuk menguji ingatanmu.',
  };
  return `${pageTitle(mode==='setup'?'Pilih mata kuliah':labels[mode],descriptions[mode])}
    ${mode==='setup'&&saved.active?`<div class="notice">${activeSessionSummary()} ${button(resumeLabel(),'resume','link')}</div>`:''}
    <section class="course-picker">
      <label class="searchbox">${icon('search')}<input id="picker-search" type="search" data-mode="${mode}" value="${esc(pickerSearch[mode])}" aria-label="Cari mata kuliah" placeholder="Cari mata kuliah…"></label>
      <div class="course-picker-grid" id="picker-courses">${coursePickerCards(mode)}</div>
    </section>`;
}
function courseBar(mode){
  const course=modeCourse(mode);
  return `<div class="mode-course-bar"><strong>${esc(course.title)}</strong>${button('Ganti','change-course','link',`data-mode="${mode}" aria-label="Ganti mata kuliah"`)}</div>`;
}
const storageNotice='<div class="storage-error" role="status">Penyimpanan di browser tidak tersedia atau data lama tidak bisa dibaca. Kamu tetap bisa belajar selama halaman ini terbuka.</div>';
function persist(){
  saved.version=contentVersion;
  try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch{
    storageError=true;
    if(!app.querySelector('.storage-error'))app.insertAdjacentHTML('afterbegin',storageNotice);
  }
}
function button(text,action,cls='',data=''){return `<button class="button ${cls}" data-action="${action}" ${data}>${text}</button>`;}
function formatDate(value){return new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'}).format(new Date(value));}
function sourceLinks(keys){return `<div class="source-links">${keys.map(key=>`<a href="${esc(sources[key].url)}" target="_blank" rel="noopener noreferrer">${esc(sources[key].title)}</a>`).join('')}</div>`;}
function pageTitle(title,description){return `<div class="page-title"><h1>${title}</h1>${description?`<p>${description}</p>`:''}</div>`;}

function sessionScope({exam,cumulative}){
  return exam==='uas'&&cumulative?'UAS kumulatif':examLabels[exam]||exam;
}

function activeSessionSummary(){
  const {active}=saved;
  const progress=active.phase==='remedial'
    ? `Remidi · ${active.remedial.original.length-active.remedial.queue.length}/${active.remedial.original.length} diperbaiki`
    : `${Object.keys(active.answers).length}/${active.questions.length} dijawab`;
  return `${esc(courseForSession(active).title)} · ${esc(sessionScope(active.config))} · ${esc(difficultyLabels[active.config.difficulty]||active.config.difficulty)} · ${progress}`;
}

function resumeLabel(){return saved.active?.phase==='remedial'?'Lanjutkan remidi':'Lanjutkan latihan';}

function navigate(next){
  if(next==='quiz'&&!saved.active)next='setup';
  if(next==='results'&&!saved.history.length)next='progress';
  if(route==='quiz'&&next!=='quiz'){
    if(closingCueTimer===null)stopQuizSound();
  }
  if(next!=='results')clearClosingCue();
  if(route==='flash'&&next!=='flash'&&flash)flash.flipped=false;
  quizAnnouncement.textContent='';
  route=next;
  if(next==='flash'&&modeCourses.flash&&!flash)startFlash();
  if(location.hash.slice(1)!==next)history.pushState(null,'','#'+next);
  render();window.scrollTo({top:0,behavior:'instant'});
  document.querySelector('#main')?.focus({preventScroll:true});
}
function toast(message){document.querySelector('.toast')?.remove();const node=document.createElement('div');node.className='toast';node.role='status';node.textContent=message;document.body.append(node);setTimeout(()=>node.remove(),3500);}
function render(){
  try{
    if(flipTimer!==null){
      clearTimeout(flipTimer);
      flipTimer=null;
    }
    const isMode=['setup','study','flash'].includes(route);
    const content=isMode&&!modeCourse(route)?coursePicker(route):(isMode?courseBar(route):'')+({home:homeView,setup:setupView,quiz:quizView,results:resultsView,study:studyView,flash:flashView,progress:progressView,sources:sourcesView}[route]||homeView)();
    const links=[['home','home','Beranda'],['setup','pen','Latihan'],['study','book','Bacaan'],['flash','cards','Flip card'],['progress','chart','Riwayat']];
    const quiz=route==='quiz';
    app.innerHTML=`
      ${storageError?storageNotice:''}
      <div class="shell${quiz?' focus-shell':''}">
        ${quiz?'':`<aside class="sidebar">
          <a class="brand" href="#home" data-nav="home"><span class="brand-mark">${icon('book')}</span>Kawan Belajar</a>
          <nav class="nav" aria-label="Navigasi utama">
            ${links.map(([id,mark,label])=>`<a href="#${id}" data-nav="${id}" ${route===id||id==='setup'&&route==='results'?'aria-current="page"':''}>${icon(mark)}<span>${label}</span></a>`).join('')}
          </nav>
          <a class="sidebar-source" href="#sources" data-nav="sources">${icon('info')} Sumber & cakupan</a>
        </aside>`}
        <div class="main-wrap">
          <header class="topbar">
            <a class="${quiz?'quiz-home':'mobile-brand'}" href="#home" data-nav="home">${icon(quiz?'home':'book')} ${quiz?'Beranda':'Kawan Belajar'}</a>
            ${quiz?'<span class="local-label">Progres di browser ini</span>':`<span class="breadcrumb">${labels[route]||'Beranda'}</span><a class="icon-button top-source" href="#sources" data-nav="sources" aria-label="Buka sumber dan cakupan materi">${icon('info')}</a>`}
          </header>
          <main id="main" class="content" tabindex="-1">
            ${content}
            ${quiz?'':`<footer class="page-note"><span>Latihan psikologi berdasarkan RPS</span><a href="#sources" data-nav="sources">Sumber & cakupan materi</a></footer>`}
          </main>
          ${quiz?'<div class="quiz-feedback-dock"></div>':''}
        </div>
      </div>`;
    if(quiz){
      placeAnswerFeedback();
      if(!portraitsRequested){
        portraitsRequested=true;
        for(const name of Object.keys(reactions))new Image().src=`./avatars/${name}.webp`;
      }
    }
    if(closingCueTimer===null)music.setPage(route==='results'?(resultSession||saved.history.at(-1))?.id||null:null);
  }catch(error){console.error(error);app.innerHTML=`<main class="content"><h1>Ruang belajar belum bisa dibuka.</h1><p class="notice">Data atau tampilan mengalami masalah. Muat ulang halaman untuk mencoba lagi.</p>${button('Muat ulang halaman','reload','primary')}</main>`;}
}

function homeView(){
  const active=saved.active;
  return `<section class="welcome">
      <div class="welcome-copy">
        <h1>${active?'Lanjut dari soal terakhir':'Mau belajar apa hari ini?'}</h1>
        <p>${active?activeSessionSummary():'Pemanasan 10 soal atau persiapan UTS dan UAS. Pilih sesi yang cocok buat hari ini.'}</p>
        <div class="welcome-actions">
          ${button(active?resumeLabel():'Pilih mata kuliah',active?'resume':'open-setup','primary')}
          ${active?button('Pilih latihan lain','open-setup','link'):''}
        </div>
      </div>
      <div class="welcome-art-wrap"><img class="welcome-art" src="./study-friends.webp" alt="Tiga teman belajar membuka buku bersama." width="768" height="512"><span class="art-credit">Ilustrasi penggemar Chiikawa</span></div>
    </section>
    <section>
      <div class="section-head catalog-head"><h2>Mata kuliah</h2><label class="searchbox">${icon('search')}<input type="search" id="course-search" value="${esc(courseSearch)}" placeholder="Cari mata kuliah atau teori…" aria-label="Cari mata kuliah atau teori"></label></div>
      <div class="course-picker-grid" id="course-results">${courseResults()}</div>
    </section>
    <section class="history-link reading-strip"><div><h2>Riwayat latihan</h2><p>${saved.history.length?`${saved.history.length} sesi tersimpan di browser ini.`:'Hasil sesi akan muncul di sini setelah latihan selesai.'}</p></div>${button('Buka riwayat','open-progress','')}</section>`;
}
function courseResults(){
  const query=courseSearch.toLowerCase().trim();
  const matches=courses.filter(course=>[
    course.title,
    ...topicsFor(course.id).map(t=>t.title),
    ...concepts.filter(c=>c.courseId===course.id).map(c=>c.title),
  ].join(' ').toLowerCase().includes(query));
  if(!matches.length)return `<div class="empty"><h3>Materinya belum ada di rak.</h3><p>Coba cari nama mata kuliah atau topik, seperti “memori” atau “MBTI”.</p>${button('Tampilkan semua','clear-search')}</div>`;
  return matches.map(course=>{
    const courseTopics=topicsFor(course.id);
    const cardCount=concepts.filter(c=>c.courseId===course.id).length;
    return `<article class="course-panel">
      <div class="course-symbol">${icon('book')}</div>
      <h3>${esc(course.title)}</h3>
      <p class="description">${esc(course.description)}</p>
      <div class="course-meta"><span>${courseTopics.length} topik</span><span>${questionsFor(course.id).length} soal</span><span>${cardCount} flip card</span></div>
      <div class="course-bottom">
        ${button('Pilih latihan','open-setup','course-action',`data-course="${course.id}" aria-label="Pilih latihan ${esc(course.title)}"`)}
        ${button('Flip card','choose-course','link',`data-course="${course.id}" data-mode="flash" aria-label="Flip card ${esc(course.title)}"`)}
        ${button('Bacaan','choose-course','link',`data-course="${course.id}" data-mode="study" aria-label="Bacaan ${esc(course.title)}"`)}
      </div>
    </article>`;
  }).join('');
}

function choiceGroup(name,values,current){return `<div class="choices">${values.map(([value,label,disabled=false])=>`<label class="choice"><input type="radio" name="${name}" value="${value}" ${String(current)===String(value)?'checked':''} ${disabled?'disabled':''}>${label}</label>`).join('')}</div>`;}
function setupCounts(available){
  const previous=config.count;
  const total=questionsFor(config.courseId).length;
  const choices=[10,25,50,100,200].filter(n=>n<=total);
  const enabled=choices.filter(n=>n<=available);
  if(available&&!enabled.length){choices.unshift(available);enabled.push(available);}
  if(!enabled.includes(config.count))config.count=enabled.filter(n=>n<=config.count).at(-1)??enabled[0]??0;
  if(previous!==config.count)countAdjusted=true;
  return choices;
}

const presets=[
  {id:'warmup',title:'Pemanasan',exam:'mix',difficulty:'easy',count:10,icon:'bulb',description:'Ingat lagi konsep dasar'},
  {id:'uts',title:'Latihan UTS',exam:'uts',difficulty:'mix',count:100,icon:'book',description:'Materi pertemuan 1–7'},
  {id:'uas',title:'Latihan UAS',exam:'uas',difficulty:'mix',count:100,icon:'pen',description:'Materi pertemuan 9–15'},
];

function presetConfig(preset){
  return {...config,exam:preset.exam,difficulty:preset.difficulty,count:preset.count,topicId:null,cumulative:false};
}

function setupPresets(){
  const uasFocus=getCourse(config.courseId).syllabus.uasFocus;
  return `<fieldset class="preset-group">
    <legend class="quiz-announcement">Tujuan latihan</legend>
    ${presets.map(preset=>{
      const candidate=presetConfig(preset);
      const available=eligibleQuestions(candidate).length;
      const count=Math.min(available,preset.count);
      const selected=!config.topicId&&config.exam===candidate.exam&&config.difficulty===candidate.difficulty&&config.count===count&&(config.exam!=='uas'||!config.cumulative);
      return `<label class="preset">
        <input type="radio" name="preset" value="${preset.id}" ${selected?'checked':''} ${available?'':'disabled'}>
        <span class="preset-print"><span class="preset-icon">${icon(preset.icon)}</span><span><strong>${preset.title}</strong><small>${preset.id==='uas'&&uasFocus?'5 kelompok materi sesuai info UAS':preset.description}</small></span></span>
        <span class="preset-count">${count} soal</span>
      </label>`;
    }).join('')}
  </fieldset>`;
}

function setupView(){
  const course=getCourse(config.courseId);
  const eligible=eligibleQuestions(config);
  const available=eligible.length;
  const choices=setupCounts(available);
  const topic=config.topicId?topics.find(t=>t.id===config.topicId):null;
  const eligibleTopics=new Set(eligible.map(q=>q.topicId));
  const topicNames=topicsFor(course.id).filter(t=>eligibleTopics.has(t.id));
  const examples=topicNames.length>3?topicNames.slice(1,3):topicNames.slice(0,2);
  return `<div class="setup-layout">
    ${pageTitle(topic?esc(topic.title):'Mau latihan yang mana?')}
    ${topic?button('Kembali ke semua topik','all-topics','link'):''}
    ${saved.active?`<div class="notice"><p>${activeSessionSummary()}</p>${button(resumeLabel(),'resume','link')}</div>`:''}
    <form id="setup-form" class="setup-form">
      ${topic?'':setupPresets()}
      <details id="setup-options" class="setup-options" ${setupExpanded||topic?'open':''}>
        <summary>Atur sendiri</summary>
        <div class="setup-fields">
          <fieldset class="field-group"><legend>Cakupan ujian</legend>
            ${choiceGroup('exam',[['uts','UTS · minggu 1–7'],['uas',course.syllabus.uasFocus?'UAS · fokus ujian':'UAS · minggu 9–15'],['mix','Campuran · semua materi']],config.exam)}
          </fieldset>
          ${config.exam==='uas'?`<label class="checklabel"><input type="checkbox" name="cumulative" ${config.cumulative?'checked':''}><span>Latihan tambahan dengan materi UTS</span></label>`:''}
          <fieldset class="field-group"><legend>Tingkat kesulitan</legend>
            ${choiceGroup('difficulty',[['easy','Easy · konsep'],['medium','Medium · penerapan'],['hard','Hard · analisis'],['mix','Campuran']],config.difficulty)}
          </fieldset>
          <fieldset class="field-group"><legend>Jumlah soal</legend>
            ${choiceGroup('count',choices.map(n=>[n,`${n} soal`,n>available]),config.count)}
          </fieldset>
        </div>
      </details>
      <section class="setup-preview" aria-label="Ringkasan latihan">
        <p id="setup-summary" class="setup-summary"><strong>${sessionScope(config)} · ${difficultyLabels[config.difficulty]} · ${config.count} soal</strong>
          <span>${available} soal tersedia.${countAdjusted?' Jumlah disesuaikan dengan stok.':''}</span></p>
        ${config.exam==='uas'&&!config.cumulative&&!topic&&course.syllabus.uasFocus?`<p class="subtle">${esc(course.syllabus.uasFocus)}</p>`:''}
        ${examples.length?`<div class="preview-topics"><p>${topic?'Topik latihan':'Contoh topik di sesi ini'}</p><ul>${examples.map(t=>`<li>${esc(t.title)}</li>`).join('')}</ul></div>`:'<p class="field-help">Coba ubah tingkat atau cakupan untuk melihat soal yang tersedia.</p>'}
        <button type="submit" class="button primary wide start-button" ${available?'':'disabled'}>${available?`Mulai ${config.count} soal`:'Belum ada soal'} ${icon('arrow')}</button>
      </section>
    </form>
    <p class="subtle setup-note">Ketuk satu opsi untuk menjawab. Pembahasan lengkap dan kunci ada di evaluasi.</p>
  </div>`;
}

function quizSoundContent(){
  return `${icon(quizSoundEnabled?'sound':'silent')}<span>Suara</span>`;
}

function feedbackTitle(correct,milestone=0){
  if(!correct)return 'Belum tepat.';
  if(milestone>=10)return `Horay, ${milestone} benar beruntun!`;
  return milestone?`${milestone} benar beruntun!`:'Benar!';
}

function reactionBubble(reaction){
  const cast=reactions[reaction.character];
  const {expression,text}=cast.events[reaction.event][reaction.index];
  return `<div class="character-reaction">
    <span class="character-portrait portrait-${reaction.character}" style="--expression-x:${(expression%3)*50}%;--expression-y:${Math.floor(expression/3)*100}%" aria-hidden="true"></span>
    <p class="character-bubble"><strong>${cast.name}</strong>${esc(text)}</p>
  </div>`;
}

function answerFeedback(session,answer,question,options,motion=false){
  const remedial=session.phase==='remedial';
  const milestone=answer.milestone||0;
  const tone=answer.correct?'correct':'incorrect';
  const title=answer.correct&&remedial?'Berhasil diperbaiki.':feedbackTitle(answer.correct,milestone);
  const key='ABCD'[options.indexOf(question.correct)];
  return `<section id="answer-feedback" aria-label="Hasil jawaban" class="feedback feedback-${tone}${motion?' feedback-fresh':''}">
    <div class="feedback-heading">
      <strong>${icon(answer.correct?'check':'cross')}${title}</strong>
      ${answer.correct?'':button(`Baca jawaban ${key}`,'read-key','feedback-key','aria-haspopup="dialog"')}
    </div>
    ${reactionBubble(answer.reaction||defaultReaction(answer.correct?'correct':'incorrect'))}
    ${button(nextQuizLabel(session),'next-question','primary')}
  </section>`;
}

function answerFeedbackHost(){
  return app.querySelector(compactQuiz.matches?'.quiz-feedback-dock':'.quiz-feedback-rail');
}

function placeAnswerFeedback(){
  const panel=app.querySelector('#answer-feedback');
  const host=answerFeedbackHost();
  if(!panel||!host||panel.parentElement===host)return;
  const focused=panel.contains(document.activeElement)?document.activeElement:null;
  panel.classList.remove('feedback-fresh');
  host.append(panel);
  focused?.focus({preventScroll:true});
}

function answerOptions(options,correct,answer){
  return options.map((option,index)=>{
    const isKey=answer&&option===correct;
    const missed=answer&&!answer.correct&&option===answer.selected;
    const state=isKey?' correct':missed?' incorrect':'';
    const label=isKey?(answer.correct?'Pilihanmu benar':'Jawaban benar'):missed?'Pilihanmu':'';
    return `<button class="answer${state}" data-answer="${index}" ${answer?'disabled':''}>
      <span class="answer-letter">${'ABCD'[index]}</span>
      <span class="answer-text">${esc(option)}</span>
      ${label?`<span class="answer-result">${icon(isKey?'check':'cross')}${label}</span>`:''}
    </button>`;
  }).join('');
}

function nextQuizLabel(session){
  if(session.phase==='remedial')return session.remedial.queue.length?'Lanjut remidi':'Lihat hasil';
  if(session.index<session.questions.length-1)return 'Soal berikutnya';
  if(Object.keys(session.answers).length<session.questions.length)return 'Selesaikan putaran';
  const wrong=Object.values(session.answers).filter(answer=>!answer.correct).length;
  return wrong?`Mulai remidi (${wrong} soal)`:'Lihat hasil';
}

function mapView(){
  const session=saved.active;
  const readOnly=session.phase==='remedial';
  const questions=session.questions.map(({id},index)=>({index,marked:session.marked.includes(id),done:Boolean(session.answers[id])}));
  const answered=questions.filter(item=>item.done).length;
  const allAnswered=answered===questions.length;
  const items=questions.filter(item=>mapFilter==='all'||(mapFilter==='marked'?item.marked:!item.done));
  const filters=[['all','Semua soal'],['marked','Ditandai'],['unanswered','Belum dijawab']];
  const empty=mapFilter==='marked'?'Belum ada soal yang ditandai.':'Semua soal di putaran utama sudah dijawab.';
  return `<p class="map-summary">${allAnswered?icon('check'):''}${answered} dari ${questions.length} dijawab</p>
  <div class="map-filters" role="group" aria-label="Filter peta soal">
    ${filters.map(([value,label])=>`<button type="button" data-map-filter="${value}" aria-pressed="${mapFilter===value}">${label}</button>`).join('')}
  </div>
  <ol class="question-map" role="list" aria-label="${readOnly?'Status putaran utama':'Nomor soal'}" ${items.length?'':'hidden'}>
    ${items.map(({index,marked,done})=>{
      const current=index===session.index;
      const label=`Soal ${index+1}, ${done?'sudah dijawab':'belum dijawab'}${marked?', ditandai':''}`;
      const cell=`class="map-cell${done?' done':''}" ${current?'aria-current="step"':''}`;
      const number=`${index+1}${done&&!allAnswered?`<span class="map-check">${icon('check')}</span>`:''}${marked?`<span class="map-flag">${icon('flag')}</span>`:''}`;
      return readOnly?
        `<li ${cell}><span class="quiz-announcement">${label}</span><span aria-hidden="true">${number}</span></li>`:
        `<li><button type="button" ${cell} data-question="${index}" aria-label="${label}">${number}</button></li>`;
    }).join('')}
  </ol>
  ${items.length?'':`<p class="map-empty">${empty}</p>`}
  <div class="map-key"><span><i aria-hidden="true"></i>Soal aktif</span>${allAnswered?'':`<span>${icon('check')}Dijawab</span>`}<span>${icon('flag')}Ditandai</span></div>`;
}

function showQuizDialog(title,content,className){
  const dialog=document.createElement('dialog');
  dialog.className=`quiz-dialog ${className}`;
  dialog.setAttribute('aria-labelledby','quiz-dialog-title');
  dialog.innerHTML=`<div class="dialog-head"><h2 id="quiz-dialog-title">${title}</h2>${button('Tutup','close-quiz-dialog')}</div>${content}`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove());
  dialog.showModal();
  dialog.querySelector('[aria-current="step"]')?.scrollIntoView({block:'nearest'});
}

function showAnswerKey(){
  const session=saved.active;
  const question=session.questions[session.index];
  const options=session.phase==='remedial'?session.remedial.options:question.options;
  showQuizDialog(`Jawaban benar ${'ABCD'[options.indexOf(question.correct)]}`,`<p>${esc(question.correct)}</p>`,'answer-key-dialog');
}

function quizView(){
  const session=saved.active;
  if(!session)return setupView();
  const question=session.questions[session.index];
  const remedial=session.phase==='remedial'?session.remedial:null;
  const answer=remedial?remedial.answer:session.answers[question.id];
  const optionOrder=remedial?.options||question.options;
  const total=session.questions.length;
  const goal=remedial?.original.length||total;
  const answered=remedial?goal-remedial.queue.length:Object.keys(session.answers).length;
  const progressLabel=remedial?'Soal diperbaiki':'Soal dijawab';
  const mapLabel=remedial?'Peta putaran utama':'Peta soal';
  const topic=topics.find(t=>t.id===question.topicId);
  const rank=sessionScope(session.config);
  return `<div class="session-top">
    <div><h1>${esc(courseForSession(session).title)}</h1><p class="session-meta">${esc(rank)} · ${esc(difficultyLabels[question.difficulty]||question.difficulty)} · ${esc(question.kind)}</p></div>
    <div class="session-controls">${supportsQuizSound?`<button class="button quiz-sound" data-action="quiz-sound" aria-label="Suara jawaban" aria-pressed="${quizSoundEnabled}">${quizSoundContent()}</button>`:''}${remedial?button('Jeda remidi','pause-remedial','link'):button('Akhiri sesi','confirm-finish','link')}</div>
  </div>
  <div class="quiz-progress">
    <div class="quiz-progress-label"><span><strong>${answered}</strong> / ${goal} ${remedial?'diperbaiki':'dijawab'}</span>${remedial?'<strong>Remidi</strong>':`<span class="quiz-streak${session.streak?' streak-active':''}">${icon('streak')}<span><strong>${session.streak}</strong> benar beruntun</span></span>`}</div>
    <div class="progress-track quiz-progress-track" role="progressbar" aria-label="${progressLabel}" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${answered}">
      <div class="quiz-progress-fill" style="--quiz-progress:${answered/goal}"></div>
    </div>
  </div>
  <div class="quiz-layout">
    <section class="panel question-panel">
      <div class="question-context"><div><span class="question-position">${remedial?'Soal asal '+(session.index+1):'Soal '+(session.index+1)+' dari '+total}</span><span class="tag">${esc(topic.title)}</span></div>${button(icon('list')+'Peta soal','open-map','map-trigger','aria-haspopup="dialog"')}</div>
      <h2 id="question" tabindex="-1">${esc(question.prompt)}</h2>
      <div class="answers" role="group" aria-labelledby="question" aria-describedby="answer-instruction">
        <p id="answer-instruction" class="subtle">${answer?'Jawaban terkunci.':'Ketuk satu opsi untuk menjawab.'}</p>
        <div class="answer-options">${answerOptions(optionOrder,question.correct,answer)}</div>
      </div>
      ${remedial?'':`<div class="quiz-actions">${button(icon('flag')+(session.marked.includes(question.id)?'Ditandai':'Tandai'),'mark','mark-button',`aria-pressed="${session.marked.includes(question.id)}"`)}</div>`}
      ${remedial?'':`<div class="quiz-navigation">${button('Sebelumnya','previous-question','link',session.index===0?'disabled':'')}${button('Lewati sementara','skip-question','link',session.index===total-1?'disabled':'')}</div>`}
    </section>
    <aside class="quiz-aside"><div class="quiz-feedback-rail">${answer?answerFeedback(session,answer,question,optionOrder):''}</div><div class="aside-card">
      <h3>${mapLabel}</h3>
      <div data-map-content>${mapView()}</div>
    </div></aside>
  </div>`;
}

function resultsView(){
  const session=resultSession||saved.history.at(-1);
  if(!session)return progressView();
  const result=evaluateSession(session);
  const course=courseForSession(session);
  const priority=result.weak[0];
  const newFlow=session.phase==='complete';
  const repair=session.remedial;
  const reviewQuestions=session.questions.filter(q=>!reviewOnlyWrong||(session.answers[q.id]&&!session.answers[q.id].correct));
  return `${pageTitle('Evaluasi latihan',`${esc(course.title)} · ${esc(sessionScope(session.config))} · ${esc(difficultyLabels[session.config.difficulty]||session.config.difficulty)}`)}
    <section class="result-banner">
      <div><p class="result-label">${newFlow?'Skor latihan · percobaan pertama':'Akurasi sesi'}</p>
        <div class="result-score${result.accuracy===null?' result-no-score':''}">${result.accuracy===null?'Belum ada skor':`${result.accuracy}<small>${newFlow?'/100':'%'}</small>`}</div>
        <p>${result.correct} benar dari ${result.answered} soal yang dijawab${newFlow?' pada percobaan pertama':''}.</p>
      </div>
      <dl class="result-metrics">
        <div><dt>Salah</dt><dd>${result.wrong}</dd></div>
        <div><dt>Belum dijawab</dt><dd>${result.unanswered}</dd></div>
        <div><dt>Benar beruntun terbaik</dt><dd>${session.bestStreak}</dd></div>
      </dl>
    </section>
    ${repair?`<p class="remedial-result"><strong>${repair.original.length} dari ${repair.original.length} soal berhasil diperbaiki</strong> · ${repair.tries} percobaan remidi.</p>`:''}
    ${session.closingReaction?reactionBubble(session.closingReaction):''}
    <div class="result-layout">
      <aside class="aside-card next-steps">
        <h2>Langkah berikutnya</h2>
        <p>${priority?`Coba baca ulang ${esc(priority.title)}.`:result.answered?'Coba topik lain atau lanjutkan dengan flip card.':'Mulai lagi dengan sesi singkat.'}</p>
        ${result.wrong&&!newFlow?button(`Ulangi ${result.wrong} jawaban salah`,'retry','primary wide'):''}
        ${result.wrong&&newFlow?'<a class="button primary wide" href="#pembahasan" data-review-link>Lihat pembahasan</a>':''}
        ${priority?button('Buka materi prioritas','learn-topic','wide',`data-topic="${priority.topicId}"`):button('Buka ruang belajar','open-study',result.answered?'primary wide':'wide')}
        ${button('Atur latihan baru','open-setup',result.answered?'link wide':'primary wide',`data-course="${course.id}"`)}
      </aside>
      <section class="panel topic-results">
        <h2>Hasil per topik</h2>
        <p class="subtle">Akurasi dihitung dari soal yang dijawab. Topik dengan kurang dari 5 jawaban diberi tanda sampel sedikit.</p>
        ${result.byTopic.sort((a,b)=>(a.accuracy??101)-(b.accuracy??101)).map(t=>`<div class="topic-result">
          <div><h3>${esc(t.title)}</h3><p>${t.accuracy===null?'Belum ada jawaban':`${t.correct}/${t.answered} benar · ${t.accuracy}%${t.answered<5?' · sampel sedikit':''}`}</p>
            ${t.accuracy===null?'':`<div class="progress-track" aria-hidden="true"><div style="width:${t.accuracy}%"></div></div>`}
          </div>${button('Baca materi','learn-topic','link',`data-topic="${t.topicId}" aria-label="Baca materi ${esc(t.title)}"`)}
        </div>`).join('')}
      </section>
    </div>
    <section id="pembahasan" class="panel review-panel" tabindex="-1">
      <div class="section-head"><h2>Pembahasan soal</h2>${button(reviewOnlyWrong?'Tampilkan semua':'Hanya yang salah','toggle-review')}</div>
      ${reviewQuestions.map(q=>{
        const answer=session.answers[q.id];
        const concept=concepts.find(c=>c.id===q.conceptId);
        const status=answer?(answer.correct?'Benar':'Perlu diulang'):'Belum dijawab';
        return `<details class="review-item"><summary>${status} · ${esc(concept?.title||q.kind)}</summary>
          <p>${esc(q.prompt)}</p>
          <p class="${answer?(answer.correct?'correct-text':'incorrect-text'):''}"><strong>Jawabanmu</strong> · ${answer?esc(answer.selected):'belum dijawab'}</p>
          <p class="correct-text"><strong>Jawaban tepat</strong> · ${esc(q.correct)}</p>
          <p>${esc(q.explanation)}</p>${sourceLinks(q.sources)}
          ${concept?button('Baca konsep ini','learn-concept','link',`data-concept="${concept.id}"`):''}
        </details>`;
      }).join('')||'<p class="subtle">Tidak ada jawaban salah pada sesi ini.</p>'}
    </section>`;
}

function filteredTopics(){const query=librarySearch.toLowerCase().trim();return topicsFor(modeCourses.study).filter(t=>topicMatchesExam(t,libraryExam)&&(!query||`${t.title} ${t.coverage.join(' ')} ${concepts.filter(c=>c.topicId===t.id).map(c=>c.title+' '+c.text).join(' ')}`.toLowerCase().includes(query)));}
function studyView(){
  return `${pageTitle('Ruang belajar','Baca konsep, lihat contoh, lalu coba latihan topik.')}
    <div class="filter-bar">
      <label class="searchbox">${icon('search')}<input type="search" id="library-search" value="${esc(librarySearch)}" placeholder="Cari teori, tokoh, atau konsep…" aria-label="Cari materi"></label>
      <select id="library-exam" aria-label="Filter materi ujian">
        <option value="mix" ${libraryExam==='mix'?'selected':''}>Semua materi</option>
        <option value="uts" ${libraryExam==='uts'?'selected':''}>Materi UTS</option>
        <option value="uas" ${libraryExam==='uas'?'selected':''}>Materi UAS</option>
      </select>
    </div><div id="library-content">${studyContent()}</div>`;
}

function studyContent(){
  const filtered=filteredTopics();
  if(!filtered.length)return `<div class="empty"><h2>Konsep belum ketemu</h2><p>Coba kata yang lebih singkat atau ubah filter ujian.</p>${button('Hapus pencarian','clear-library')}</div>`;
  if(!filtered.some(t=>t.id===selectedTopic))selectedTopic=filtered[0].id;
  const topic=filtered.find(t=>t.id===selectedTopic);
  const cards=concepts.filter(c=>c.topicId===selectedTopic);
  return `<div class="library-layout">
    <label class="mobile-topic">Topik<select id="library-topic">${filtered.map(t=>`<option value="${t.id}" ${t.id===selectedTopic?'selected':''}>${t.week}. ${esc(t.title)}</option>`).join('')}</select></label>
    <nav class="topic-list" aria-label="Daftar topik">${filtered.map(t=>`<button data-topic-select="${t.id}" ${t.id===selectedTopic?'aria-current="page"':''}>
      <span class="topic-index">${String(t.week).padStart(2,'0')}</span><span>${esc(t.title)}<br><small>${topicExamLabel(t)} · ${t.items.length} konsep</small></span>
      ${saved.read.includes(t.id)?`<span class="read-icon" aria-label="Sudah dibaca">${icon('check')}</span>`:''}
    </button>`).join('')}</nav>
    <article class="panel article">
      <span class="subtle">Pertemuan ${topic.week} · ${topicExamLabel(topic)} · RPS${topic.pages?' halaman '+esc(topic.pages):''}</span>
      <h2>${esc(topic.title)}</h2><p class="article-intro">${esc(topic.intro)}</p>
      <p class="subtle">Cakupan RPS · ${topic.coverage.map(esc).join(' · ')}</p>
      ${cards.map(c=>`<section class="concept" id="${c.id}" tabindex="-1"><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p><p class="example"><strong>Contoh</strong> · ${esc(c.scenario)} ${esc(c.conclusion)}</p></section>`).join('')}
      ${(deepNotes[topic.id]||[]).map(([title,body])=>`<section class="concept"><h3>${esc(title)}</h3><p>${esc(body)}</p></section>`).join('')}
      <section class="concept"><h3>Baca lebih jauh</h3>${sourceLinks(topic.sources)}<p class="subtle">Ringkasan, contoh kasus, dan soal disusun untuk latihan.</p></section>
      <div class="article-tools">
        ${button(saved.read.includes(topic.id)?'Sudah dibaca':'Tandai sudah dibaca','mark-read','',`data-topic="${topic.id}" aria-pressed="${saved.read.includes(topic.id)}"`)}
        ${button('Flip card topik ini','flash-topic','',`data-topic="${topic.id}"`)}
        ${button('Latih topik ini','practice-topic','primary',`data-topic="${topic.id}"`)}
      </div>
    </article>
  </div>`;
}

function startFlash(topicId=null,exam='mix',onlyUnknown=false,courseId=modeCourses.flash){
  const matchingTopics=new Set(topicsFor(courseId).filter(t=>topicMatchesExam(t,exam)).map(t=>t.id));
  const eligible=concepts.filter(c=>matchingTopics.has(c.topicId)&&(!topicId||c.topicId===topicId)&&(!onlyUnknown||!saved.flashKnown.includes(c.id)));
  flash={cards:shuffle(eligible),index:0,flipped:false,known:0,again:[],topicId,exam,onlyUnknown,courseId,complete:false};
}
function flashView(){
  if(!flash)startFlash();
  const topic=topics.find(t=>t.id===flash.topicId);
  return `${pageTitle('Flip card','Coba ingat konsepnya, balik kartunya, lalu nilai ingatanmu.')}
    <section class="flash-filters" aria-label="Filter flip card">
      <fieldset class="flash-exam">
        <legend>Cakupan</legend>
        <div class="exam-segments">${Object.entries({mix:'UTS + UAS',uts:'UTS',uas:'UAS'}).map(([value,label])=>`<label class="exam-segment">
          <input class="quiz-announcement" type="radio" name="flash-exam" value="${value}" ${flash.exam===value?'checked':''}>
          <span>${label}</span>
        </label>`).join('')}</div>
      </fieldset>
      <div class="flash-topic-field">
        <p id="flash-topic-label">Topik</p>
        <button class="flash-topic-trigger" data-action="open-flash-topics" aria-haspopup="dialog" aria-labelledby="flash-topic-label flash-topic-name">
          <span id="flash-topic-name">${esc(topic?.title||'Semua topik')}</span>${icon('chevron')}
        </button>
      </div>
      <label class="checklabel flash-unknown"><input type="checkbox" id="flash-unknown" ${flash.onlyUnknown?'checked':''}> Hanya yang belum ingat</label>
    </section>
    <div class="flash-container">${flashCardView()}</div>`;
}

function showFlashTopics(){
  const courseTopics=topicsFor(flash.courseId).filter(t=>topicMatchesExam(t,flash.exam));
  const options=[{id:'',title:'Semua topik'},...courseTopics];
  const dialog=document.createElement('dialog');
  dialog.className='flash-topic-dialog';
  dialog.setAttribute('aria-labelledby','flash-topics-title');
  dialog.innerHTML=`<div class="dialog-head"><h2 id="flash-topics-title">Pilih topik</h2>${button('Tutup','close-flash-topics','link')}</div>
    <ul class="flash-topic-list">${options.map(option=>{
      const current=(flash.topicId||'')===option.id;
      return `<li><button data-action="select-flash-topic" data-topic="${option.id}" ${current?'aria-current="true"':''}>
        <span>${esc(option.title)}${option.exam?`<small>${topicExamLabel(option)} · Pertemuan ${option.week}</small>`:''}</span>
        ${current?icon('check'):''}
      </button></li>`;
    }).join('')}</ul>`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if(route==='flash')app.querySelector('[data-action="open-flash-topics"]')?.focus({preventScroll:true});
  });
  dialog.showModal();
  dialog.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
}

function flashCardView(){
  if(!flash.cards.length)return `<div class="empty"><h2>Semua kartu pilihan ini sudah kamu tandai ingat</h2><p>Kamu bisa mengulang semua kartu atau memilih topik lain.</p>${button('Tampilkan semua kartu','flash-all','primary')}</div>`;
  if(flash.complete)return `<div class="panel flash-complete" tabindex="-1"><h2>Putaran kartu selesai</h2>
    <p>${flash.known} ditandai ingat · ${flash.again.length} perlu diulang</p>
    <p class="subtle">Hasil ini berdasarkan penilaian ingatanmu sendiri.</p>
    <div class="flash-controls">${flash.again.length?button('Ulang kartu yang belum ingat','flash-repeat','primary'):''}${button('Acak putaran baru','flash-restart',flash.again.length?'':'primary')}</div>
  </div>`;
  const card=flash.cards[flash.index];
  const topic=topics.find(t=>t.id===card.topicId);
  return `<div class="flash-status"><strong>${flash.index+1} dari ${flash.cards.length} kartu</strong><span>${esc(topic.title)}</span></div>
    <div class="progress-track" aria-hidden="true"><div style="width:${flash.index/flash.cards.length*100}%"></div></div>
    <button class="flashcard" data-action="flip" data-back="${flash.flipped}" aria-pressed="${flash.flipped}">
      <span class="flash-inner">
        <span class="flash-face flash-front" aria-hidden="${flash.flipped}">
          <span class="tag">Coba ingat</span>
          <span class="flash-term">${esc(card.title)}</span>
          <span class="flash-turn">${icon('cards')} Balik kartu</span>
        </span>
        <span class="flash-face flash-back" aria-hidden="${!flash.flipped}">
          <span class="tag">Jawaban</span>
          <span class="flash-term">${esc(card.title)}</span>
          <span class="flash-definition">${esc(card.text)}</span><span class="flash-example">${esc(card.conclusion)}</span>
          <span class="flash-turn">${icon('cards')} Lihat sisi depan</span>
        </span>
      </span>
    </button>
    <div class="flash-controls">
      ${button('Belum ingat','flash-again','',flash.flipped?'':'disabled')}
      ${button('Sudah ingat','flash-known','primary',flash.flipped?'':'disabled')}
    </div>
    <div class="flash-reading">${button('Baca penjelasan lengkap','learn-concept','link',`data-concept="${card.id}"`)}</div>`;
}

function progressView(){
  return `${pageTitle('Riwayat latihan','Progres belajar tersimpan di browser ini.')}
    <section class="panel history-panel">
      ${saved.history.length?`<h2>Sesi terakhir</h2>${[...saved.history].reverse().map(session=>{
        const result=evaluateSession(session);
        return `<div class="history-row">
          <div><h3>${esc(courseForSession(session).title)}</h3>
            <p>${esc(sessionScope(session.config))} · ${esc(difficultyLabels[session.config.difficulty]||session.config.difficulty)}${session.config.retry?' · Ulang salah':''}</p>
            <p>${result.answered}/${result.assigned} dijawab · ${formatDate(session.finishedAt)}</p>
          </div>
          <span class="history-score">${result.accuracy===null?'Belum ada skor':result.accuracy+'%'}</span>
          ${button('Lihat evaluasi','history-result','',`data-session="${session.id}"`)}
        </div>`;
      }).join('')}<p class="subtle history-note">Menampilkan hingga 20 sesi terakhir.</p>`:`<div class="empty"><h2>Belum ada sesi selesai</h2><p>Hasil dan pembahasan muncul setelah latihan.</p>${button('Pilih latihan','open-setup','primary')}</div>`}
    </section>
    <section class="reading-strip"><div><h2>Catatan belajar</h2><p>${saved.read.length} topik ditandai dibaca · ${saved.flashKnown.length} kartu ditandai ingat</p></div>${button('Buka ruang belajar','open-study','link')}</section>
    ${saved.history.length||saved.active||saved.flashKnown.length||saved.read.length?button('Hapus progres perangkat ini','confirm-clear','link'):''}`;
}

function sourcesView(){
  const coverage=courses.map(course=>{
    const courseQuestions=questionsFor(course.id);
    const rows=topicsFor(course.id).map(topic=>{
      const count=courseQuestions.filter(q=>q.topicId===topic.id).length;
      return `<tr><td>${topic.week} · ${topicExamLabel(topic)}</td><td>${esc(topic.coverage.join(' · '))}</td><td><a href="#study" data-learn-topic="${topic.id}">${esc(topic.title)}</a><br>${topic.items.length} konsep · ${count} soal</td></tr>`;
    }).join('');
    return `<section class="panel" style="margin-bottom:25px"><h2 style="font-size:1.2rem">${esc(course.title)}</h2><p style="margin-top:12px">${esc(course.rps)}</p><div class="notice">${esc(course.syllabus.uas)}</div><p class="subtle">${esc(course.syllabus.limits)}</p><div class="table-wrap"><table class="coverage"><thead><tr><th>Pertemuan</th><th>Cakupan RPS</th><th>Latihan & bacaan</th></tr></thead><tbody>${rows}</tbody></table></div><p class="subtle" style="margin-top:16px">${courseQuestions.length} soal dari pertemuan 1–7 dan 9–15. ${esc(course.syllabus.practice)}</p></section>`;
  }).join('');
  const references=Object.values(sources).map(s=>`<div class="source-row"><h3>${esc(s.title)}</h3><p>${esc(s.org)}</p><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Buka sumber asli</a></div>`).join('');
  return `${pageTitle('Sumber & cakupan','Peta materi dan referensi untuk setiap mata kuliah.')}${coverage}<section class="panel"><h2 style="font-size:1.2rem">Referensi yang dapat dibuka</h2>${references}<div class="source-row"><h3>Catatan tema</h3><p>Terinspirasi karakter Chiikawa karya Nagano. Ilustrasi penggemar dibuat untuk ruang belajar ini. Web ini tidak berafiliasi dengan penerbit atau pemilik seri.</p></div></section>`;
}

function flipCard(card){
  if(!card||flipTimer!==null)return;
  const back=!flash.flipped;
  const inner=card.querySelector('.flash-inner');
  const ratings=app.querySelectorAll('[data-action="flash-again"], [data-action="flash-known"]');
  const settle=()=>{
    clearTimeout(flipTimer);
    flipTimer=null;
    inner.removeEventListener('transitionend',onEnd);
    flash.flipped=back;
    card.setAttribute('aria-pressed',String(back));
    card.querySelector('.flash-front').setAttribute('aria-hidden',String(back));
    card.querySelector('.flash-back').setAttribute('aria-hidden',String(!back));
    ratings.forEach(rating=>{rating.disabled=!back;});
  };
  const onEnd=event=>{if(event.target===inner&&event.propertyName==='transform')settle();};
  ratings.forEach(rating=>{rating.disabled=true;});
  card.dataset.back=String(back);
  card.focus({preventScroll:true});
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!CSS.supports('(transform-style: preserve-3d) and (backface-visibility: hidden)'))settle();
  else{
    inner.addEventListener('transitionend',onEnd);
    flipTimer=setTimeout(settle,400);
  }
}

function startSession(sessionFactory=()=>makeSession(config)){
  try{saved.active=sessionFactory();saved.active.phase='main';mapFilter='all';persist();navigate('quiz');}catch(error){toast(error.message);}
}

function replaceActiveSession(start){
  if(saved.active){
    showDialog('Mulai sesi baru?','Memulai sesi baru akan mengganti latihan yang sedang berlangsung.','Mulai sesi baru',start);
    return;
  }
  start();
}
function goToQuestion(index){
  if(saved.active.phase==='remedial'||!saved.active.questions[index])return;
  saved.active.index=index;
  showActiveQuestion();
}
function showActiveQuestion(){
  quizAnnouncement.textContent='';
  persist();
  render();
  document.getElementById('question')?.focus();
}
function answerQuestion(index,motion){
  const session=saved.active;
  const question=session.questions[session.index];
  const remedial=session.phase==='remedial'?session.remedial:null;
  const optionOrder=remedial?.options||question.options;
  const option=optionOrder[index];
  if(option===undefined)return;
  let answer;
  if(remedial){
    answer=answerRemedial(session,option);
    if(!answer)return;
  }else{
    if(session.answers[question.id])return;
    session.phase='main';
    const result=submitAnswer(session,question.id,option);
    answer=session.answers[question.id];
    answer.milestone=result.correct&&([3,5].includes(session.streak)||result.celebrate)?session.streak:0;
    answer.reaction=chooseReaction(session,result.correct?'correct':'incorrect');
  }
  if(quizSoundEnabled)void playQuizSound(answer.milestone?'streak':answer.correct?(remedial?'repaired':'correct'):'incorrect');
  persist();
  app.querySelector('.answer-options').innerHTML=answerOptions(optionOrder,question.correct,answer);
  document.getElementById('answer-instruction').textContent='Jawaban terkunci.';
  answerFeedbackHost().innerHTML=answerFeedback(session,answer,question,optionOrder,motion);

  const total=remedial?.original.length||session.questions.length;
  const answered=remedial?total-remedial.queue.length:Object.keys(session.answers).length;
  const track=app.querySelector('.quiz-progress-track');
  const fill=track.firstElementChild;
  const previous=Number(track.getAttribute('aria-valuenow'));
  track.setAttribute('aria-valuenow',String(answered));
  fill.style.setProperty('--quiz-progress-from',previous/total);
  fill.style.setProperty('--quiz-progress',answered/total);
  fill.classList.toggle('quiz-progress-fresh',motion&&previous!==answered);
  const label=app.querySelector('.quiz-progress-label');
  label.querySelector('strong').textContent=answered;
  const streak=label.querySelector('.quiz-streak');
  if(streak){
    streak.querySelector('strong').textContent=session.streak;
    streak.classList.toggle('streak-active',session.streak>0);
    refreshQuestionMap();
  }

  const next=app.querySelector('[data-action="next-question"]');
  next.focus({preventScroll:true});
  const title=answer.correct&&remedial?'Berhasil diperbaiki.':feedbackTitle(answer.correct,answer.milestone);
  quizAnnouncement.textContent=`Soal ${session.index+1}. ${title}${answer.correct?'':` Jawaban benar ${'ABCD'[optionOrder.indexOf(question.correct)]}, ${question.correct}`}`;
}

function refreshQuestionMap(){
  document.querySelectorAll('[data-map-content]').forEach(node=>{
    const scrollTop=node.querySelector('.question-map')?.scrollTop??0;
    node.innerHTML=mapView();
    node.querySelector('.question-map').scrollTop=scrollTop;
  });
}
function clearClosingCue(){
  if(closingCueTimer===null)return;
  clearTimeout(closingCueTimer);
  closingCueTimer=null;
  stopQuizSound();
}
function finishSession(){
  const session=saved.active;
  if(!session)return;
  session.phase='complete';
  session.complete=true;
  session.finishedAt=Date.now();
  const result=evaluateSession(session);
  if(session.remedial||result.correct===result.assigned)session.closingReaction=chooseReaction(session,session.remedial?'finish':'perfect');
  resultSession=session;
  saved.history=[...saved.history,session].slice(-20);
  saved.active=null;
  persist();
  reviewOnlyWrong=Boolean(result.wrong);
  if(quizSoundEnabled&&supportsQuizSound){
    void playQuizSound('complete');
    closingCueTimer=setTimeout(()=>{
      closingCueTimer=null;
      if(route==='results')music.setPage((resultSession||saved.history.at(-1))?.id||null);
    },400);
  }
  navigate('results');
}
function showDialog(title,message,confirmLabel,onConfirm){
  const dialog=document.createElement('dialog');dialog.setAttribute('aria-labelledby','confirmation-title');dialog.innerHTML=`<h2 id="confirmation-title">${esc(title)}</h2><p>${esc(message)}</p><div class="dialog-buttons"><button class="button" data-cancel autofocus>${route==='quiz'?'Kembali ke latihan':'Batalkan'}</button><button class="button primary" data-confirm>${esc(confirmLabel)}</button></div>`;
  document.body.append(dialog);dialog.showModal();dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();dialog.querySelector('[data-confirm]').onclick=()=>{dialog.close();onConfirm();};dialog.addEventListener('close',()=>dialog.remove());
}
function requestFinish(){
  const session=saved.active;
  if(!session||session.phase==='remedial')return;
  const closeRound=()=>{
    if(startRemedial(session))showActiveQuestion();
    else finishSession();
  };
  const remaining=session.questions.length-Object.keys(session.answers).length;
  if(remaining)showDialog(`Masih ada ${remaining} soal belum dijawab`,'Skor dihitung dari soal yang sudah dijawab. Kamu bisa kembali untuk mengerjakan sisanya.','Tutup putaran',closeRound);
  else closeRound();
}
function nextQuizQuestion(){
  const session=saved.active;
  if(session.phase==='remedial'){
    if(!session.remedial.answer)return;
    if(!session.remedial.queue.length)finishSession();
    else{
      prepareRemedialQuestion(session);
      showActiveQuestion();
    }
  }else if(session.index===session.questions.length-1)requestFinish();
  else goToQuestion(session.index+1);
}
function learnTopic(topicId,conceptId){const topic=topics.find(t=>t.id===topicId);if(!topic)return;modeCourses.study=topic.courseId;selectedTopic=topicId;libraryExam='mix';librarySearch='';navigate('study');if(conceptId)document.getElementById(conceptId)?.scrollIntoView({block:'start'});}

app.addEventListener('submit',event=>{
  if(event.target.id!=='setup-form')return;
  event.preventDefault();
  replaceActiveSession(()=>startSession());
});
app.addEventListener('change',event=>{
  const input=event.target;
  if(input.closest('#setup-form')){
    const {name,value}=input;
    setupExpanded=document.getElementById('setup-options').open;
    countAdjusted=false;
    if(name==='preset'){
      const preset=presets.find(item=>item.id===value);
      config=presetConfig(preset);
      config.count=Math.min(config.count,eligibleQuestions(config).length);
    }else if(name==='cumulative')config.cumulative=input.checked;
    else if(name==='count')config.count=Number(value);
    else config[name]=value;
    if((name==='exam'||name==='cumulative')&&config.topicId){
      const topic=topics.find(t=>t.id===config.topicId);
      if(!topicMatchesExam(topic,config.exam)&&!(config.exam==='uas'&&config.cumulative))config.topicId=null;
    }
    render();
    const target=name==='cumulative'?app.querySelector('[name="cumulative"]'):app.querySelector(`[name="${name}"][value="${value}"]`);
    target?.focus({preventScroll:true});
    quizAnnouncement.textContent=document.getElementById('setup-summary')?.textContent.trim()||'';
  }
  if(input.id==='library-exam'){libraryExam=input.value;render();document.querySelector('#library-exam')?.focus();}
  if(input.id==='library-topic'){
    selectedTopic=input.value;
    document.getElementById('library-content').innerHTML=studyContent();
    document.getElementById('library-topic').focus({preventScroll:true});
  }
  if(input.name==='flash-exam'||input.id==='flash-unknown'){
    const exam=input.name==='flash-exam'?input.value:flash.exam;
    const topic=topics.find(t=>t.id===flash.topicId);
    const topicId=topic&&topicMatchesExam(topic,exam)?topic.id:null;
    const onlyUnknown=input.id==='flash-unknown'?input.checked:flash.onlyUnknown;
    startFlash(topicId,exam,onlyUnknown);
    render();
    const focused=input.id?'#flash-unknown':'[name="flash-exam"]:checked';
    app.querySelector(focused)?.focus({preventScroll:true});
  }
});
app.addEventListener('input',event=>{
  if(event.target.id==='picker-search'){const mode=event.target.dataset.mode;pickerSearch[mode]=event.target.value;document.querySelector('#picker-courses').innerHTML=coursePickerCards(mode);}
  if(event.target.id==='course-search'){courseSearch=event.target.value;document.querySelector('#course-results').innerHTML=courseResults();}
  if(event.target.id==='library-search'){
    librarySearch=event.target.value;
    document.getElementById('library-content').innerHTML=studyContent();
  }
});
document.addEventListener('click',event=>{
  const target=event.target.closest('button,a');if(!target||target.disabled)return;
  if(target.hasAttribute('data-review-link')){
    event.preventDefault();
    document.getElementById('pembahasan')?.focus();
    return;
  }
  if(target.dataset.nav){event.preventDefault();if(['setup','study','flash'].includes(target.dataset.nav))modeCourses[target.dataset.nav]=null;navigate(target.dataset.nav);return;}
  if(target.dataset.learnTopic){event.preventDefault();learnTopic(target.dataset.learnTopic);return;}
  if(target.dataset.topicSelect){selectedTopic=target.dataset.topicSelect;render();document.querySelector(`[data-topic-select="${selectedTopic}"]`)?.focus();return;}
  if(target.dataset.mapFilter!==undefined){
    const container=target.closest('[data-map-content]');
    mapFilter=target.dataset.mapFilter;
    refreshQuestionMap();
    container.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    container.querySelector('.question-map').scrollTop=0;
    return;
  }
  if(target.dataset.question!==undefined&&saved.active){
    target.closest('dialog')?.close();
    goToQuestion(Number(target.dataset.question));
    return;
  }
  if(target.dataset.answer!==undefined&&route==='quiz'&&saved.active){
    answerQuestion(Number(target.dataset.answer),event.detail>0);
    return;
  }
  const action=target.dataset.action;if(!action)return;
  switch(action){
    case 'choose-course':chooseCourse(target.dataset.course,target.dataset.mode);break;
    case 'change-course':modeCourses[target.dataset.mode]=null;navigate(target.dataset.mode);break;
    case 'clear-picker':pickerSearch[target.dataset.mode]='';render();document.querySelector('#picker-search')?.focus();break;
    case 'reload':location.reload();break;
    case 'open-setup':config.topicId=null;if(target.dataset.course)chooseCourse(target.dataset.course,'setup');else{modeCourses.setup=null;navigate('setup');}break;
    case 'open-study':modeCourses.study=route==='results'?(resultSession||saved.history.at(-1))?.config.courseId||null:null;navigate('study');break;
    case 'open-progress':navigate('progress');break;
    case 'resume':mapFilter='all';navigate('quiz');break;
    case 'clear-search':courseSearch='';render();document.querySelector('#course-search').focus();break;
    case 'clear-library':librarySearch='';render();document.querySelector('#library-search').focus();break;
    case 'all-topics':config.topicId=null;setupExpanded=true;render();document.getElementById('setup-options')?.querySelector('summary').focus();break;
    case 'open-map':showQuizDialog(saved.active.phase==='remedial'?'Peta putaran utama':'Peta soal',`<div data-map-content>${mapView()}</div>`,'map-dialog');break;
    case 'read-key':showAnswerKey();break;
    case 'close-quiz-dialog':target.closest('dialog').close();break;
    case 'quiz-sound':
      quizSoundEnabled=!quizSoundEnabled;
      if(!quizSoundEnabled)stopQuizSound();
      try{localStorage.setItem(quizSoundKey,quizSoundEnabled?'on':'off');}catch{}
      target.setAttribute('aria-pressed',String(quizSoundEnabled));
      target.innerHTML=quizSoundContent();
      break;
    case 'next-question':nextQuizQuestion();break;
    case 'pause-remedial':navigate('home');break;
    case 'skip-question':goToQuestion(saved.active.index+1);break;
    case 'previous-question':goToQuestion(saved.active.index-1);break;
    case 'mark':{
      const id=saved.active.questions[saved.active.index].id;
      const marked=!saved.active.marked.includes(id);
      saved.active.marked=marked?[...saved.active.marked,id]:saved.active.marked.filter(x=>x!==id);
      persist();
      target.setAttribute('aria-pressed',String(marked));
      target.innerHTML=icon('flag')+(marked?'Ditandai':'Tandai');
      refreshQuestionMap();
      break;
    }
    case 'confirm-finish':requestFinish();break;
    case 'learn-topic':learnTopic(target.dataset.topic);break;
    case 'learn-concept':{const c=concepts.find(c=>c.id===target.dataset.concept);learnTopic(c.topicId,c.id);break;}
    case 'practice-topic':{const topic=topics.find(t=>t.id===target.dataset.topic);modeCourses.setup=topic.courseId;config={...config,courseId:topic.courseId,exam:libraryExam==='uas'&&topicMatchesExam(topic,'uas')?'uas':topic.exam,topicId:topic.id,count:10,difficulty:getCourse(topic.courseId).setup.difficulty,cumulative:false};countAdjusted=false;navigate('setup');break;}
    case 'flash-topic':{const topic=topics.find(t=>t.id===target.dataset.topic);modeCourses.flash=topic.courseId;startFlash(topic.id,'mix',false,topic.courseId);navigate('flash');break;}
    case 'mark-read':{const id=target.dataset.topic;saved.read=saved.read.includes(id)?saved.read.filter(x=>x!==id):[...saved.read,id];persist();render();app.querySelector('[data-action="mark-read"]')?.focus();toast(saved.read.includes(id)?'Topik ditandai sudah dibaca.':'Tanda sudah dibaca dilepas.');break;}
    case 'retry':replaceActiveSession(()=>startSession(()=>retrySession(resultSession||saved.history.at(-1))));break;
    case 'toggle-review':reviewOnlyWrong=!reviewOnlyWrong;render();app.querySelector('[data-action="toggle-review"]')?.focus({preventScroll:true});break;
    case 'open-flash-topics':showFlashTopics();break;
    case 'close-flash-topics':target.closest('dialog').close();break;
    case 'select-flash-topic':{
      target.closest('dialog').close();
      const topicId=target.dataset.topic||null;
      if(topicId!==flash.topicId){
        startFlash(topicId,flash.exam,flash.onlyUnknown);
        render();
      }
      break;
    }
    case 'history-result':{const session=saved.history.find(s=>s.id===target.dataset.session);resultSession=session;navigate('results');break;}
    case 'flip':flipCard(target);break;
    case 'flash-known':case 'flash-again':{if(flipTimer!==null||!flash.flipped||flash.complete)return;const c=flash.cards[flash.index];if(action==='flash-known'){flash.known++;if(!saved.flashKnown.includes(c.id))saved.flashKnown.push(c.id);}else{flash.again.push(c);saved.flashKnown=saved.flashKnown.filter(id=>id!==c.id);}persist();flash.index++;flash.flipped=false;if(flash.index>=flash.cards.length)flash.complete=true;render();document.querySelector('.flashcard, .flash-complete')?.focus();break;}
    case 'flash-repeat':flash={...flash,cards:shuffle(flash.again),again:[],index:0,flipped:false,known:0,complete:false};render();break;
    case 'flash-restart':startFlash(flash.topicId,flash.exam,flash.onlyUnknown);render();break;
    case 'flash-all':startFlash(flash.topicId,flash.exam,false);render();break;
    case 'confirm-clear':showDialog('Hapus progres perangkat ini?','Riwayat, sesi aktif, tanda bacaan, dan kartu yang kamu tandai ingat akan dihapus dari browser ini.','Hapus progres',()=>{saved={version:contentVersion,history:[],active:null,flashKnown:[],read:[]};flash=null;resultSession=null;persist();render();toast('Progres perangkat ini dihapus.');});break;
  }
});
window.addEventListener('popstate',()=>{
  const requested=location.hash.slice(1);
  if(route==='flash'&&requested!=='flash'&&flash)flash.flipped=false;
  route=labels[requested]?requested:'home';
  clearClosingCue();
  if(route==='quiz'&&!saved.active)route='setup';
  if(route!=='quiz'){
    document.querySelector('dialog.quiz-dialog[open]')?.close();
    stopQuizSound();
  }
  if(route!=='flash')document.querySelector('dialog.flash-topic-dialog[open]')?.close();
  render();
});
document.addEventListener('keydown',event=>{
  if(event.repeat&&['Space','Enter'].includes(event.code)&&event.target.closest('button')){
    event.preventDefault();
    return;
  }
  if(route==='flash'&&event.code==='Space'&&!event.repeat&&['BODY','MAIN'].includes(document.activeElement?.tagName)&&flash?.cards.length&&!flash.complete){
    event.preventDefault();
    flipCard(app.querySelector('.flashcard'));
  }
});
setInterval(()=>{if(route==='quiz'&&saved.active&&!document.hidden){saved.active.activeSeconds+=5;persist();}},5000);
window.addEventListener('pagehide',persist);
document.addEventListener('visibilitychange',()=>{
  music.setVisible(!document.hidden);
  if(document.hidden)stopQuizSound();
});
window.addEventListener('pagehide',()=>{
  music.stopImmediately();
  stopQuizSound();
});
window.addEventListener('pageshow',()=>{music.setVisible(!document.hidden);if(route==='results')music.update();});
const initial=location.hash.slice(1);if(initial&&labels[initial])route=initial;if(route==='quiz'&&!saved.active)route='setup';
render();

if(document.modelContext?.registerTool){
  const lifecycle=new AbortController();
  const tools=[
    {name:'read_study_catalog',title:'Read study catalog',description:'Read available syllabus topics and practice counts. Does not start a session or expose answer keys.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,untrustedContentHint:false},execute:()=>({topics:topics.map(t=>({id:t.id,title:t.title,exam:t.exam,exams:['uts','uas'].filter(exam=>topicMatchesExam(t,exam)),week:t.week})),concepts:concepts.length,questions:bank.length})},
    {name:'open_study_topic',title:'Open study topic',description:'Navigate the visible reading room to one syllabus topic. Does not mark it read or change quiz answers.',inputSchema:{type:'object',properties:{topicId:{type:'string'}},required:['topicId'],additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:false},execute:input=>{if(!input||typeof input.topicId!=='string'||!topics.some(t=>t.id===input.topicId))throw new Error('Unknown topicId');learnTopic(input.topicId);return {topicId:input.topicId,view:'study'};}},
  ];
  for(const tool of tools)try{Promise.resolve(document.modelContext.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}
  window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});
}
