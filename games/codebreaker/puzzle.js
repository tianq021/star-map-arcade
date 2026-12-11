"use strict";
function makeCode(spec){
  const {width,colors}=codeRules(spec.n),rng=random(spec.seed);
  return {width,colors,secret:Array.from({length:width},()=>Math.floor(rng()*colors))};
}
function codeFeedback(secret,guess){
  const remaining=new Map(),misses=[];
  let exact=0,color=0;
  secret.forEach((symbol,i)=>{
    if(symbol===guess[i])exact++;
    else{
      remaining.set(symbol,(remaining.get(symbol)||0)+1);
      misses.push(guess[i]);
    }
  });
  for(const symbol of misses){
    const count=remaining.get(symbol)||0;
    if(count){color++;remaining.set(symbol,count-1);}
  }
  return {exact,color};
}
