import {shuffle} from './engine.js?v=20261204.4';
import {reactions} from './quiz-reactions.js?v=20261204.2';

const speakers={
  correct:['chiikawa','hachiware','usagi','rakko'],
  incorrect:['hachiware','chiikawa','rakko','usagi'],
  again:['rakko','hachiware','chiikawa','usagi'],
  repaired:['usagi','chiikawa','hachiware','rakko'],
  finish:['rakko','hachiware','chiikawa','usagi'],
  perfect:['usagi','chiikawa','hachiware','rakko'],
};

export function defaultReaction(event){
  return {character:speakers[event][0],event,index:0};
}

export function chooseReaction(session,event){
  const counts=session.reactionCounts??={};
  const count=counts[event]??0;
  const cast=speakers[event];
  const character=event==='finish'||event==='perfect'
    ? cast[Math.floor(Math.random()*cast.length)]
    : cast[Math.floor(count/3)%cast.length];
  const pools=session.reactionPools??={};
  const key=character+'/'+event;
  const pool=pools[key]??={remaining:[],last:null};
  const entries=reactions[character].events[event];
  if(!pool.remaining.length)pool.remaining=shuffle(entries.map((_,i)=>i));
  const previous=entries[pool.last];
  let position=pool.remaining.findIndex(index=>index!==pool.last&&entries[index].expression!==previous?.expression);
  if(position<0)position=pool.remaining.findIndex(index=>index!==pool.last);
  const [index]=pool.remaining.splice(Math.max(0,position),1);
  pool.last=index;
  counts[event]=count+1;
  return {character,event,index};
}

export function startRemedial(session){
  const original=session.questions.filter(q=>session.answers[q.id]&&!session.answers[q.id].correct).map(q=>q.id);
  if(!original.length)return false;
  session.phase='remedial';
  session.remedial={original,queue:[...original],tries:0,answer:null};
  prepareRemedialQuestion(session);
  return true;
}

export function prepareRemedialQuestion(session){
  const state=session.remedial;
  state.answer=null;
  session.index=session.questions.findIndex(q=>q.id===state.queue[0]);
  state.options=shuffle(session.questions[session.index].options);
}

export function answerRemedial(session,selected){
  const state=session.remedial;
  if(state.answer||!state.options.includes(selected))return;
  const question=session.questions[session.index];
  const correct=selected===question.correct;
  state.queue.shift();
  if(!correct)state.queue.push(question.id);
  state.tries++;
  state.answer={selected,correct,reaction:chooseReaction(session,correct?'repaired':'again')};
  return state.answer;
}
