// Original, synthesized soundtrack. Nothing is downloaded or played before opt-in.
const STEP=60/112/4;
const bassRoots=[40,40,36,36,43,43,38,38];
const lead=[
  [0,64,3],[3,67,2],[6,71,2],[10,74,3],[14,71,2],
  [0,76,3],[4,74,2],[7,71,2],[10,67,3],[14,69,2],
  [0,67,3],[3,72,2],[6,76,3],[11,79,2],[14,76,2],
  [0,74,3],[4,72,2],[8,67,3],[12,64,3],
  [0,67,3],[4,71,3],[7,74,2],[11,79,3],[14,74,2],
  [0,71,3],[4,74,2],[8,76,3],[12,74,3],
  [0,69,3],[3,74,2],[6,78,3],[10,76,3],[14,74,2],
  [0,69,3],[4,66,2],[8,69,2],[11,71,2],[14,74,2]
];
const lines=[5,5,5,4,5,4,5,5];
const melody=lines.map((count,i)=>lead.slice(lines.slice(0,i).reduce((a,b)=>a+b,0),lines.slice(0,i+1).reduce((a,b)=>a+b,0)));
const hz=midi=>440*2**((midi-69)/12);

export function createGameAudio(){
  let ctx, master, effects, backing, clock, nextBeat=0, step=0;
  let unlocked=false, playing=false;

  function voice(bus,when,freq,{duration=.12,level=.05,type='sine',end=freq,attack=.008}={}){
    const oscillator=ctx.createOscillator(), envelope=ctx.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(freq,when);
    if(end!==freq)oscillator.frequency.exponentialRampToValueAtTime(end,when+duration);
    envelope.gain.setValueAtTime(.0001,when);
    envelope.gain.linearRampToValueAtTime(level,when+attack);
    envelope.gain.exponentialRampToValueAtTime(.0001,when+duration);
    oscillator.connect(envelope).connect(bus);
    oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect()};
    oscillator.start(when);
    oscillator.stop(when+duration+.01);
  }

  function tick(){
    if(!backing||ctx.state!=='running')return;
    if(nextBeat<ctx.currentTime-.05)nextBeat=ctx.currentTime+.02;
    while(nextBeat<ctx.currentTime+.15){
      const bar=Math.floor(step/16), beat=step%16, root=bassRoots[bar], t=nextBeat;
      if([0,3,6,8,11,14].includes(beat))voice(backing,t,hz(root+([6,14].includes(beat)?12:0)),{duration:.16,type:'triangle',level:.105});
      if(beat%4===0)voice(backing,t,105,{duration:.14,end:38,level:.12,attack:.004});
      if(beat%4===2)voice(backing,t,1540,{duration:.035,end:420,type:'square',level:.014,attack:.003});
      for(const [at,note,length] of melody[bar])if(at===beat)voice(backing,t,hz(note),{duration:length*STEP,type:'triangle',level:.055,attack:.016});
      step=(step+1)%128;
      nextBeat+=STEP;
    }
  }

  function stopMusic(){
    clearInterval(clock);
    clock=undefined;
    backing?.disconnect();
    backing=undefined;
  }

  function sync(){
    if(!playing||!unlocked){stopMusic();return}
    if(backing)return;
    backing=ctx.createGain();
    backing.gain.value=.60;
    backing.connect(master);
    nextBeat=ctx.currentTime+.03;
    tick();
    clock=setInterval(tick,45);
  }

  async function enable(){
    try{
      ctx??=new (window.AudioContext||window.webkitAudioContext)();
      if(!master){
        master=ctx.createGain();
        effects=ctx.createGain();
        effects.gain.value=.6;
        effects.connect(master);
        master.connect(ctx.destination);
      }
      await ctx.resume();
      if(ctx.state!=='running')return false;
      unlocked=true;
      master.gain.setValueAtTime(1.05,ctx.currentTime);
      sync();
      return true;
    }catch{return false}
  }

  function mute(){
    unlocked=false;
    if(master)master.gain.setValueAtTime(0,ctx.currentTime);
    stopMusic();
  }

  function setPlaying(value,restart=false){
    if(restart){stopMusic();step=0}
    playing=value;
    sync();
  }

  function play(name,count=0){
    if(!unlocked||ctx.state!=='running')return;
    const when=ctx.currentTime+.008;
    const note=(delay,pitch,props)=>voice(effects,when+delay,hz(pitch),props);
    switch(name){
      case 'start':
        [52,59,64,67].forEach((n,i)=>note(i*.075,n,{duration:.15,type:'triangle',level:.16}));break;
      case 'jump':
        voice(effects,when,260,{end:730,duration:.15,type:'triangle',level:.18});break;
      case 'dash':
        voice(effects,when,130,{end:860,duration:.17,type:'sawtooth',level:.065});
        voice(effects,when,100,{end:46,duration:.2,level:.14});break;
      case 'crystal': {
        const pitch=[67,69,71,72,74,76,78,79][Math.max(0,Math.min(7,count-1))];
        note(0,pitch,{duration:.15,level:.18});
        note(.07,pitch+12,{duration:.26,type:'triangle',level:.09});
        if(count===8)note(.16,pitch+7,{duration:.4,type:'triangle',level:.15});
        break;
      }
      case 'stun':
        voice(effects,when,380,{end:60,duration:.23,type:'square',level:.075});break;
      case 'hit':
        voice(effects,when,135,{end:37,duration:.27,type:'sawtooth',level:.095});break;
      case 'win':
        [64,67,71,76,79].forEach((n,i)=>note(i*.098,n,{duration:.22,type:'triangle',level:.18}));
        [64,67,71].forEach(n=>note(.51,n,{duration:.48,type:'triangle',level:.105}));break;
      case 'lose':
        [55,53,47,40].forEach((n,i)=>note(i*.13,n,{duration:.3,type:'triangle',level:.17}));break;
      case 'confirm':
        note(0,76,{duration:.1,level:.15});break;
    }
  }

  return {enable,mute,play,setPlaying};
}
