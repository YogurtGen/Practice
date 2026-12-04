import assert from 'node:assert/strict';
import test from 'node:test';
import {evaluateSession,makeSession,submitAnswer} from '../engine.js';
import {answerRemedial,chooseReaction,prepareRemedialQuestion,startRemedial} from '../quiz-session.js';
import {reactions} from '../quiz-reactions.js';

test('remedial attempts keep the first score and survive a reload at the final feedback',()=>{
  const session=makeSession({courseId:'teori-tes-kepribadian',exam:'uts',difficulty:'hard',count:10});
  for(const [index,question] of session.questions.entries()){
    const selected=[3,6].includes(index)?question.options.find(option=>option!==question.correct):question.correct;
    submitAnswer(session,question.id,selected);
  }
  const firstRound=JSON.stringify(session.answers);
  const originalOptions=session.questions.map(question=>[...question.options]);
  const ids=[session.questions[3].id,session.questions[6].id];
  assert.equal(startRemedial(session),true);
  assert.deepEqual(session.remedial.queue,ids);
  const wrong=session.remedial.options.find(option=>option!==session.questions[3].correct);
  assert.equal(answerRemedial(session,wrong).correct,false);
  assert.equal(answerRemedial(session,wrong),undefined);
  assert.deepEqual(session.remedial.queue,ids.toReversed());
  prepareRemedialQuestion(session);
  assert.equal(session.index,6);
  assert.equal(answerRemedial(session,session.questions[6].correct).correct,true);
  prepareRemedialQuestion(session);
  assert.equal(session.index,3);
  assert.equal(answerRemedial(session,session.questions[3].correct).correct,true);
  const restored=JSON.parse(JSON.stringify(session));
  assert.deepEqual(restored.remedial.queue,[]);
  assert.equal(restored.remedial.tries,3);
  assert.equal(restored.remedial.answer.correct,true);
  assert.deepEqual(session.questions.map(question=>question.options),originalOptions);
  assert.equal(JSON.stringify(restored.answers),firstRound);
  assert.equal(evaluateSession(restored).accuracy,80);
});

test('unanswered questions stay outside remediation',()=>{
  const session=makeSession({exam:'uts',difficulty:'hard',count:3});
  const question=session.questions[1];
  submitAnswer(session,question.id,question.correct);
  assert.equal(startRemedial(session),false);
  assert.equal(evaluateSession(session).unanswered,2);
  assert.equal(evaluateSession(session).accuracy,100);
});

test('each character has eighteen responses across six expressions and no immediate repetition',()=>{
  for(const [character,{events}] of Object.entries(reactions)){
    assert.equal(Object.keys(events).length,6);
    assert.equal(new Set(Object.values(events).flat().map(entry=>entry.expression)).size,6);
    for(const [event,entries] of Object.entries(events)){
      assert.equal(new Set(entries.map(entry=>entry.text)).size,3);
      assert.ok(new Set(entries.map(entry=>entry.expression)).size>=2);
    }
    assert.equal(character,character.toLowerCase());
  }
  for(const event of ['correct','incorrect','again','repaired']){
    let session={};
    const seen=new Set();
    for(let group=0;group<4;group++){
      const refs=Array.from({length:3},()=>chooseReaction(session,event));
      seen.add(refs[0].character);
      assert.equal(new Set(refs.map(r=>r.character)).size,1);
      assert.equal(new Set(refs.map(r=>r.index)).size,3);
      session=JSON.parse(JSON.stringify(session));
    }
    assert.equal(seen.size,4);
    const last=session.reactionPools[[...seen][0]+'/'+event].last;
    assert.notEqual(chooseReaction(session,event).index,last);
  }
});
