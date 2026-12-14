'use strict';

const classes = {
  mago: {name:'Mago', hp:23, role:'Daño arcano', intro:'Descarga todo su maná en un solo blanco.'},
  druida: {name:'Druida', hp:27, role:'Control y curación', intro:'Enreda al enemigo y cura a su compañero herido.'},
  guerrero: {name:'Guerrero', hp:35, role:'Combate cuerpo a cuerpo', intro:'Rompe escudos y aguanta en primera línea.'},
  paladin: {name:'Paladín', hp:31, role:'Protección', intro:'Cubre a sus aliados y golpea con luz sagrada.'}
};

function spell(owner, name, cost, icon, rules, effect) {
  return {owner, name, cost, icon, rules, ...effect};
}
const book = [
  spell('mago','Dardo mágico',1,16057,'Inflige 6 de daño.',{damage:6}),
  spell('mago','Descarga eléctrica',2,16004,'Inflige 12 de daño.',{damage:12}),
  spell('mago','Tormenta astral',3,25060,'Inflige 8 de daño a cada rival.',{damage:8,area:true}),
  spell('druida','Raíces',1,16000,'Inflige 3 de daño. El próximo impacto suma 4.',{damage:3,root:true}),
  spell('druida','Savia vital',1,25016,'Recupera 8 de vida de un aliado.',{heal:8}),
  spell('druida','Espinas',2,20013,'Inflige 8 de daño y enreda al objetivo.',{damage:8,root:true}),
  spell('guerrero','Tajo',1,16052,'Inflige 7 de daño.',{damage:7}),
  spell('guerrero','Rompeguardia',2,16051,'Destruye el escudo y luego inflige 9 de daño.',{damage:9,breaks:true}),
  spell('guerrero','Cubrir flanco',1,20011,'Otorga 7 de escudo a un aliado.',{shield:7}),
  spell('paladin','Estocada solar',1,16055,'Inflige 6 de daño. El paladín gana 2 de escudo.',{damage:6,ward:2}),
  spell('paladin','Égida',1,20010,'Otorga 9 de escudo a un aliado.',{shield:9}),
  spell('paladin','Juicio',2,25068,'Inflige 10 de daño. El paladín recupera 3 de vida.',{damage:10,drain:3})
];
const $ = selector => document.querySelector(selector);
const keys = Object.keys(classes);
let party = ['mago','druida','guerrero'];
let state, chosen, logOpen = false;

function shuffle(items) {
  const copy = [...items];
  for (let i=copy.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
}
function newSide(ids) {
  return {units:ids.map(id=>({id,hp:classes[id].hp,max:classes[id].hp,shield:0,root:false})),mana:0,hand:[],deck:[],discard:[]};
}
function alive(side) { return side.units.filter(unit=>unit.hp>0); }
function beginTurn(side) {
  side.mana = Math.min(5,side.mana+3);
  side.discard.push(...side.hand);
  side.hand = [];
  if (!side.deck.length && !side.discard.length) {
    const available = book.filter(card=>side.units.some(u=>u.id===card.owner));
    side.deck = shuffle([...available,...available]);
  }
  const active = new Set(alive(side).map(unit=>unit.id));
  side.deck = side.deck.filter(card=>active.has(card.owner));
  side.discard = side.discard.filter(card=>active.has(card.owner));
  while (side.hand.length<4) {
    if (!side.deck.length) {
      if (!side.discard.length) break;
      side.deck = shuffle(side.discard);
      side.discard = [];
    }
    side.hand.push(side.deck.pop());
  }
}
function targets(side, foe, card) {
  if (card.heal) return alive(side).filter(unit=>unit.hp<unit.max);
  return alive(card.shield ? side : foe);
}
function apply(side, foe, card, target) {
  const caster = side.units.find(u=>u.id===card.owner);
  if (!caster?.hp || !side.hand.includes(card) || card.cost>side.mana || !targets(side,foe,card).includes(target)) return '';
  side.mana -= card.cost;
  side.discard.push(...side.hand.splice(side.hand.indexOf(card),1));
  const results = [];
  for (const unit of card.area ? alive(foe) : [target]) {
    const name = classes[unit.id].name;
    if (card.damage) {
      if (card.breaks) unit.shield = 0;
      const hit = card.damage + (unit.root ? 4 : 0);
      const blocked = Math.min(hit,unit.shield);
      const damage = Math.min(unit.hp,hit-blocked);
      unit.shield -= blocked;
      unit.hp -= damage;
      unit.root = Boolean(card.root && unit.hp);
      results.push(name+' −'+damage+' PV'+(blocked?' ('+blocked+' bloqueados)':'')+(unit.hp?'':' · cayó'));
    } else if (card.shield) {
      unit.shield += card.shield;
      results.push(name+' +'+card.shield+' escudo');
    } else {
      const restored = Math.min(unit.max-unit.hp,card.heal);
      unit.hp += restored;
      results.push(name+' +'+restored+' PV');
    }
  }
  if (card.ward) caster.shield += card.ward;
  if (card.drain) caster.hp = Math.min(caster.max,caster.hp+card.drain);
  return card.name+' · '+results.join(', ');
}

function setup() {
  state = null;
  $('#game').innerHTML = '<div class="intro"><div class="orn" aria-hidden="true">─ ✦ ─</div><h1>Grimorio de Ullathorpe</h1><p>Elegí tres clases para tu compañía. Cada una aporta tres cartas al mazo.</p></div><div class="roster">'+keys.map(id=>{
    const c=classes[id], picked=party.includes(id);
    return '<button class="pick" data-pick="'+id+'" aria-pressed="'+picked+'"><img src="../assets/'+id+'.jpg" alt=""><span class="mark" aria-hidden="true">'+(picked?'✓':'+')+'</span><article><span class="type">'+c.role+'</span><h2>'+c.name+'</h2><p>'+c.intro+'</p></article></button>';
  }).join('')+'</div><div class="actions"><strong>'+party.length+' / 3 clases elegidas</strong><button class="primary" id="start" '+(party.length===3?'':'disabled')+'>Entrar al duelo →</button></div>';
}
function start() {
  state = {you:newSide(party),foe:newSide(shuffle(keys).slice(0,3)),phase:'you',round:1,log:[],last:'Elegí una carta para empezar.',flash:null};
  logOpen = false;
  chosen = null;
  beginTurn(state.you);
  render();
}
function board(side,enemy) {
  const card=state.phase==='you' ? state.you.hand[chosen] : null;
  const options=card ? targets(state.you,state.foe,card) : [];
  return '<section class="side '+(enemy?'enemy':'')+'"><h3>'+(enemy?'Compañía rival':'Tu compañía')+'</h3><div class="fighters">'+side.units.map((u,i)=>{
    const valid=options.includes(u);
    return '<button data-side="'+(enemy?'foe':'you')+'" data-unit="'+i+'" class="unit '+(valid?'target ':'')+(u.hp?'':'dead ')+(state.flash===u?'struck':'')+'" '+(valid?'':'disabled')+'><img src="../assets/'+u.id+'.jpg" alt=""><span class="hero-name">'+classes[u.id].name+'</span><span class="bar"><i style="width:'+u.hp/u.max*100+'%"></i></span><span class="hp">'+u.hp+'/'+u.max+' PV</span><span class="status">'+[u.shield&&u.hp?u.shield+' escudo':'',u.root?'Enredado':''].filter(Boolean).join(' · ')+'</span></button>';
  }).join('')+'</div></section>';
}
function available(card) {
  return state.phase==='you' && card.cost<=state.you.mana && targets(state.you,state.foe,card).length;
}
function render() {
  const s=state, finished=s.phase==='won'||s.phase==='lost';
  const card=s.you.hand[chosen];
  const prompt=card ? card.name+' · '+(card.area?'Elegí un rival para lanzar sobre todo su equipo.':card.damage?'Elegí un rival.':'Elegí un aliado.') : s.last;
  $('#game').innerHTML='<div class="row"><h2>Duelo en Ullathorpe</h2><b>Ronda '+s.round+'</b></div>'+
    '<div class="teams">'+board(s.you,false)+board(s.foe,true)+'</div>'+
    '<div class="notice" role="status">'+prompt+'</div>'+
    (finished?'<section class="result"><h2>'+(s.phase==='won'?'¡Victoria!':'Derrota')+'</h2><p>'+(s.phase==='won'?'Tu compañía se quedó con el campo.':'La compañía rival se quedó con el campo.')+'</p></section><button id="again" class="primary">Armar otra compañía</button>':
    '<div class="row handhead"><h3>Tu mano</h3><b class="mana">◆ '+s.you.mana+' maná</b></div><div class="hand">'+s.you.hand.map((c,i)=>
    '<button class="spell" data-card="'+i+'" aria-pressed="'+(chosen===i)+'" '+(available(c)?'':'disabled')+'><span class="cost" aria-label="'+c.cost+' maná">'+c.cost+'</span><img src="../assets/'+c.icon+'.png" alt=""><span class="type">'+classes[c.owner].name+'</span><span class="cardname">'+c.name+'</span><small>'+c.rules+'</small></button>').join('')+'</div><div class="actions"><span>'+ (s.phase==='you'?'Tu turno':'Juega la compañía rival…')+'</span><button id="end" class="primary" '+(s.phase==='you'?'':'disabled')+'>Terminar turno →</button></div>')+
    '<details class="battlelog" '+(logOpen?'open':'')+'><summary>Registro del duelo</summary><ol reversed>'+s.log.slice().reverse().map(a=>'<li>'+a+'</li>').join('')+'</ol></details>';
  $('.battlelog').ontoggle = e=>{if(e.target.isConnected) logOpen=e.target.open;};
}
function cast(side,foe,card,target) {
  const report=apply(side,foe,card,target);
  if (!report) return;
  const yours=side===state.you;
  state.last=(yours?'Tu compañía':'Rival')+' · '+report;
  state.log.push(state.last);
  state.flash=target;
  if (!alive(foe).length) state.phase=yours?'won':'lost';
  soundEffect(card);
}
function botMove() {
  const {foe,you}=state;
  const moves=[];
  for (const card of foe.hand.filter(c=>c.cost<=foe.mana)) {
    for (const unit of targets(foe,you,card)) {
      let score;
      if (card.damage) {
        const value=u=>{
          const harm=Math.max(0,card.damage+(u.root?4:0)-(card.breaks?0:u.shield));
          return Math.min(harm,u.hp)+(harm>=u.hp?6:0)+(card.root?2:0);
        };
        score=card.area?alive(you).reduce((sum,u)=>sum+value(u),0):value(unit);
      } else if (card.heal) score=Math.min(card.heal,unit.max-unit.hp);
      else score=Math.max(0,card.shield-unit.shield)*(unit.hp<10?.9:.45);
      moves.push({card,unit,score:score/card.cost+Math.random()*3});
    }
  }
  moves.sort((a,b)=>b.score-a.score);
  return moves[0];
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function endTurn() {
  if (state.phase!=='you') return;
  state.phase='foe';
  state.last='La compañía rival prepara sus cartas.';
  state.flash=null;
  chosen=null;
  beginTurn(state.foe);
  render();
  await delay(450);
  let move;
  while (state.phase==='foe' && (move=botMove())) {
    cast(state.foe,state.you,move.card,move.unit);
    render();
    if (state.phase!=='foe') return;
    await delay(750);
  }
  state.phase='you';
  state.round++;
  beginTurn(state.you);
  state.flash=null;
  state.last='Tu turno. Elegí una carta y su objetivo.';
  render();
}
$('#game').onclick=e=>{
  const b=e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.pick) {
    const id=b.dataset.pick;
    if (party.includes(id)) party=party.filter(p=>p!==id);
    else { if (party.length===3) party.pop(); party.push(id); }
    setup();
    document.querySelector('[data-pick="'+id+'"]').focus();
  } else if (b.id==='start' && party.length===3) start();
  else if (b.id==='again') setup();
  else if (b.id==='end') endTurn();
  else if (b.dataset.card!==undefined) {
    const index=Number(b.dataset.card);
    chosen=chosen===index ? null : index;
    state.flash=null;
    render();
    (document.querySelector('.target') || document.querySelector('[data-card="'+index+'"]'))?.focus({preventScroll:true});
  } else if (b.dataset.unit!==undefined && state.phase==='you' && chosen!==null) {
    const card=state.you.hand[chosen];
    chosen=null;
    cast(state.you,state.foe,card,state[b.dataset.side].units[Number(b.dataset.unit)]);
    render();
  }
};
function info(title,body) {
  $('#details').innerHTML='<h2>'+title+'</h2>'+body;
  $('#info').showModal();
}
$('#rules').onclick=()=>info('Cómo se juega','<p>Elegí tres clases. Si ya tenés tres, tocar una cuarta reemplaza la última que elegiste. También podés quitar una tocándola.</p><p>Cada clase suma dos copias de sus tres cartas. En cada turno recibís una mano nueva de cuatro cartas y 3 de maná. Podés guardar hasta 2 de maná para la ronda siguiente. Las cartas descartadas vuelven cuando se agota el mazo.</p><p>Tocá una carta y después un objetivo iluminado. El escudo absorbe daño hasta agotarse. Un rival enredado recibe 4 de daño extra en el próximo impacto. Ganás al derrotar a los tres rivales.</p>');
$('#credits').onclick=()=>info('Créditos','<p>Duelo de cartas fan de Argentum Online. Retratos de clase e iconos del cliente <a href="https://github.com/ao-libre/ao-cliente/tree/7d32d61759d6b95069aba72ae12bed03c1d13700/Graficos">Argentum Online Libre</a>.</p><p><a href="../assets/Creditos-AO.txt">Créditos del cliente original</a> · <a href="../LICENSE">Licencia del proyecto y los recursos (AGPL-3.0)</a></p><p>Música y sonidos originales creados para este duelo.</p>');
let audio, beat=0, timer;
function tone(note,when,duration,volume,type='triangle') {
  const osc=audio.createOscillator(),env=audio.createGain();
  osc.type=type;
  osc.frequency.value=440*2**((note-69)/12);
  env.gain.setValueAtTime(.0001,when);
  env.gain.exponentialRampToValueAtTime(volume,when+.025);
  env.gain.exponentialRampToValueAtTime(.0001,when+duration);
  osc.connect(env).connect(audio.destination);osc.start(when);osc.stop(when+duration+.01);
}
function musicStep() {
  const melody=[62,69,65,69,67,65,64,60,58,65,69,67,64,61,57,61];
  const bass=[50,48,46,45];
  const t=audio.currentTime+.015;
  tone(melody[beat%16],t,.47,.07);
  if (beat%4===0) tone(bass[(beat%16)/4],t,1.05,.065,'sine');
  beat++;
}
function soundEffect(card) {
  if (!timer) return;
  const t=audio.currentTime;
  const notes=card.damage?[76,64]:[67,74];
  notes.forEach((n,i)=>tone(n,t+i*.075,.15,.06,'sine'));
}
$('#music').onclick=async()=>{
  const button=$('#music');
  if (timer) {
    clearInterval(timer);timer=null;await audio.suspend();
  } else {
    audio??=new AudioContext();
    button.disabled=true;
    try {await audio.resume();musicStep();timer=setInterval(musicStep,330);}
    finally {button.disabled=false;}
  }
  button.textContent=timer?'♫ Música encendida':'♫ Música apagada';
  button.setAttribute('aria-pressed',String(Boolean(timer)));
};
setup();
