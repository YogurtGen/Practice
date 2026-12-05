import {utsUnits} from './personality-uts.js?v=20261205.1';
import {uasUnits} from './personality-uas.js?v=20261205.1';

const unitsByTopic = {...utsUnits,...uasUnits};
const judgments = [
  'Kedua pernyataan belum didukung',
  'Hanya pernyataan 1 yang didukung',
  'Hanya pernyataan 2 yang didukung',
  'Kedua pernyataan didukung',
];

export function morePersonalityItems(topicId){
  return unitsByTopic[topicId].map(([slug,title,text,example])=>[
    slug,title,text,example[0],example[4],
  ]);
}

export function morePersonalityQuestions(topicId){
  const units=unitsByTopic[topicId];
  return units.flatMap(([slug,title,text,...cases],index)=>{
    const peers=[1,2,4].map(offset=>units[(index+offset)%units.length]);
    const otherTitles=peers.map(peer=>peer[1]);
    const otherDefinitions=peers.map(peer=>peer[2]);
    return [
      [slug+'-istilah',slug,'easy',`Istilah mana yang cocok dengan penjelasan berikut? ${text}`,title,...otherTitles,text],
      [slug+'-definisi',slug,'easy',`Apa arti “${title}”?`,text,...otherDefinitions,text],
      ...cases.flatMap(([scenario,first,second,supported,reason],caseIndex)=>{
        const suffix=caseIndex===0?'a':'b';
        const reverse=(index+caseIndex)%2===1;
        const statements=reverse?[second,first]:[first,second];
        const answer=reverse&&(supported===1||supported===2)?3-supported:supported;
        return [
          [slug+'-terap-'+suffix,slug,'medium',`${scenario} Konsep apa yang paling sesuai dengan contoh ini?`,title,...otherTitles,reason],
          [slug+'-nilai-'+suffix,slug,'hard',`${scenario} 1) ${statements[0]} 2) ${statements[1]} Pernyataan mana yang didukung oleh cerita di atas?`,judgments[answer],...judgments.filter((_,i)=>i!==answer),reason],
        ];
      }),
    ];
  });
}
