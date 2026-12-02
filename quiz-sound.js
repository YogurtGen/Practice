const AudioEngine=globalThis.AudioContext||globalThis.webkitAudioContext;
export const supportsQuizSound=Boolean(AudioEngine);

const cues={
  correct:{notes:[659.25,880],spacing:.06,length:.14,level:.06},
  incorrect:{notes:[392,349.23],spacing:.055,length:.10,level:.035},
  streak:{notes:[523.25,659.25,783.99,1046.50],spacing:.052,length:.15,level:.055},
};

let context;
let activeOutput;
let generation=0;

export function stopQuizSound(){
  generation++;
  if(activeOutput){
    activeOutput.gain.setTargetAtTime(0,context.currentTime,.005);
    activeOutput=null;
  }
}

export async function playQuizSound(outcome){
  const cue=cues[outcome];
  if(!AudioEngine||!cue)return;
  stopQuizSound();
  const playback=generation;
  let output;
  try{
    context??=new AudioEngine();
    if(context.state!=='running')await context.resume();
    if(playback!==generation||context.state!=='running')return;

    output=context.createGain();
    output.gain.value=cue.level;
    output.connect(context.destination);
    activeOutput=output;
    const start=context.currentTime+.008;
    cue.notes.forEach((frequency,index)=>{
      const oscillator=context.createOscillator();
      const envelope=context.createGain();
      const at=start+index*cue.spacing;
      oscillator.frequency.value=frequency;
      oscillator.connect(envelope);
      envelope.connect(output);
      envelope.gain.setValueAtTime(0,at);
      envelope.gain.linearRampToValueAtTime(1,at+.012);
      envelope.gain.exponentialRampToValueAtTime(.001,at+cue.length);
      oscillator.onended=()=>{
        oscillator.disconnect();
        envelope.disconnect();
        if(index===cue.notes.length-1){
          output.disconnect();
          if(activeOutput===output)activeOutput=null;
        }
      };
      oscillator.start(at);
      oscillator.stop(at+cue.length);
    });
  }catch{
    output?.disconnect();
    if(activeOutput===output)activeOutput=null;
  }
}
