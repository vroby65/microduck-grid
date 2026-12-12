import soundtrack from './penguin-planet.mp3';

// The Green OpenMusic recording is bundled; no request is needed to play it.
const hz=midi=>440*2**((midi-69)/12);

export function createGameAudio(){
  let ctx, master, effects, backing, source, buffer, decoding, startedAt=0, offset=0;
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

  function stopMusic(){
    if(!source)return;
    offset=(offset+Math.max(0,ctx.currentTime-startedAt))%buffer.duration;
    source.stop();
    source.disconnect();
    backing.disconnect();
    source=backing=undefined;
  }

  function sync(){
    if(!playing||!unlocked){stopMusic();return}
    if(source)return;
    if(!buffer){
      if(!decoding){
        const bytes=Uint8Array.from(atob(soundtrack),c=>c.charCodeAt(0));
        decoding=ctx.decodeAudioData(bytes.buffer).then(audio=>{
          buffer=audio;
          sync();
        }).catch(error=>console.warn('Music could not be decoded; sound effects remain enabled.',error));
      }
      return;
    }
    backing=ctx.createGain();
    backing.gain.value=.40;
    backing.connect(master);
    source=ctx.createBufferSource();
    source.buffer=buffer;
    source.loop=true;
    source.connect(backing);
    startedAt=ctx.currentTime;
    source.start(startedAt,offset);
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
    if(restart){stopMusic();offset=0}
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
