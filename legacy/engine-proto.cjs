// ===== DATOS (todo el juego sale de estas tablas) =====
const SCHOOLS={
  arcana:{n:'Arcana',c:'#8a63ff',beats:'acero'},
  acero:{n:'Acero',c:'#d0623f',beats:'sombra'},
  sombra:{n:'Sombra',c:'#2fa572',beats:'arcana'},
  fe:{n:'Fe',c:'#e3aa22',beats:null}
};
const RACES={
  humano:{n:'Humano',hp:380,spd:35,trait:'+10 % de escudo'},
  elfo:{n:'Elfo',hp:340,spd:42,trait:'+10 % de curación'},
  elfoOscuro:{n:'Elfo oscuro',hp:350,spd:38,trait:'+10 % de daño de Sombra'},
  enano:{n:'Enano',hp:450,spd:28,trait:'Inmune a Inmovilizado'},
  gnomo:{n:'Gnomo',hp:300,spd:40,trait:'Su primera carta de Arcana cuesta 1 menos'},
  orco:{n:'Orco',hp:420,spd:32,trait:'+10 % de daño de Acero'}
};
const CLASSES={
  mago:{n:'Mago',race:'gnomo',school:'arcana',cards:['dardo','descarga','paralizar','apocalipsis']},
  clerigo:{n:'Clérigo',race:'humano',school:'fe',cards:['curarHeridas','bendicion','luz','resucitar']},
  guerrero:{n:'Guerrero',race:'orco',school:'acero',cards:['tajo','embestida','martillo','grito']},
  asesino:{n:'Asesino',race:'elfoOscuro',school:'sombra',cards:['flecha','apunalar','invisibilidad','emboscada']},
  druida:{n:'Druida',race:'elfo',school:'sombra',cards:['enredadera','nube','curarVeneno','tormenta']},
  paladin:{n:'Paladín',race:'enano',school:'acero',cards:['juramento','golpeSagrado','curarHeridas','removerParalisis']}
};
// target: enemy | ally | allyGhost | self | enemies | allies
const CARDS=[
  {id:'dardo',n:'Dardo mágico',cost:1,dmg:90,school:'arcana',rar:'comun',target:'enemy',fx:{pierce:.3},art:'dart',text:'Ignora el 30 % del escudo.'},
  {id:'descarga',n:'Descarga eléctrica',cost:2,dmg:120,school:'arcana',rar:'rara',target:'enemy',fx:{paraIfNoShield:1},art:'bolt',text:'Si el objetivo no tiene escudo, lo Paraliza.'},
  {id:'paralizar',n:'Paralizar',cost:2,shield:30,school:'arcana',rar:'rara',target:'enemy',fx:{paralyze:1,failIfFaster:1},art:'chain',text:'Paraliza al objetivo. Falla si es más rápido que el lanzador.'},
  {id:'apocalipsis',n:'Apocalipsis',cost:4,dmg:220,school:'arcana',rar:'epica',target:'enemy',fx:{pierce:1,exhaust:1},art:'meteor',text:'Ignora todo el escudo. Quedás Agotado: no ganás maná el próximo turno.'},
  {id:'tormenta',n:'Tormenta de fuego',cost:3,dmg:70,school:'arcana',rar:'rara',target:'enemies',fx:{vuln:1},art:'flame',text:'Golpea a todos los enemigos y los deja Vulnerables.'},
  {id:'flecha',n:'Flecha envenenada',cost:1,dmg:50,shield:20,school:'sombra',rar:'comun',target:'enemy',fx:{poison:3},art:'arrow',text:'Aplica 3 de Veneno.'},
  {id:'nube',n:'Nube tóxica',cost:2,dmg:30,school:'sombra',rar:'rara',target:'enemies',fx:{poison:2},art:'cloud',text:'Aplica 2 de Veneno a cada enemigo.'},
  {id:'curarVeneno',n:'Curar veneno',cost:0,shield:10,school:'fe',rar:'comun',target:'ally',fx:{cleansePoison:10},art:'drop',text:'Quita el Veneno de un aliado y lo cura 10 por pila.'},
  {id:'curarHeridas',n:'Curar heridas',cost:2,heal:90,school:'fe',rar:'comun',target:'ally',fx:{lowBonus:30},art:'heart',text:'Si el aliado tiene menos del 50 % de vida, cura 30 más.'},
  {id:'resucitar',n:'Resucitar',cost:3,school:'fe',rar:'epica',target:'allyGhost',fx:{revive:.4},art:'wings',text:'Devuelve a un aliado Fantasma con 40 % de vida. Una vez por partida.'},
  {id:'removerParalisis',n:'Remover parálisis',cost:0,shield:10,school:'fe',rar:'comun',target:'ally',fx:{cleanseCC:1},art:'unchain',text:'Quita Parálisis e Inmovilizado de un aliado.'},
  {id:'invisibilidad',n:'Invisibilidad',cost:1,shield:40,school:'sombra',rar:'comun',target:'self',fx:{invis:1},art:'eye',text:'Te volvés Invisible: no te eligen mientras haya otro aliado en pie.'},
  {id:'apunalar',n:'Apuñalar',cost:1,dmg:90,shield:10,school:'sombra',rar:'comun',target:'enemy',melee:1,fx:{bonusActed:.5},art:'dagger',text:'+50 % de daño si el objetivo jugó una carta en su último turno.'},
  {id:'juramento',n:'Juramento de escudo',cost:1,shield:110,school:'acero',rar:'comun',target:'self',fx:{taunt:1},art:'shield',text:'Los ataques a un solo objetivo van a este héroe hasta tu próximo turno.'},
  {id:'martillo',n:'Golpe de martillo',cost:2,dmg:110,shield:30,school:'acero',rar:'rara',target:'enemy',melee:1,fx:{bonusCC:.5},art:'hammer',text:'+50 % de daño si el objetivo está Paralizado o Inmovilizado.'},
  {id:'grito',n:'Grito de guerra',cost:1,shield:30,school:'fe',rar:'comun',target:'allies',fx:{rally:.2},art:'horn',text:'Tus aliados hacen 20 % más de daño en su próximo ataque.'},
  {id:'luz',n:'Luz sagrada',cost:1,dmg:70,school:'fe',rar:'comun',target:'enemy',fx:{healLowest:20},art:'ray',text:'Cura 20 a tu aliado con menos vida.',nuevo:1},
  {id:'enredadera',n:'Enredadera',cost:1,dmg:50,school:'sombra',rar:'comun',target:'enemy',fx:{root:1},art:'vine',text:'Inmoviliza al objetivo: no puede usar cartas cuerpo a cuerpo.',nuevo:1},
  {id:'bendicion',n:'Bendición',cost:1,heal:20,school:'fe',rar:'comun',target:'ally',fx:{bless:1},art:'sun',text:'Cura 20 y Bendice: el próximo golpe le hace 20 % menos.',nuevo:1},
  {id:'emboscada',n:'Emboscada',cost:2,dmg:100,school:'sombra',rar:'rara',target:'enemy',melee:1,fx:{vuln:1},art:'claw',text:'Deja al objetivo Vulnerable.',nuevo:1},
  {id:'tajo',n:'Tajo',cost:1,dmg:70,shield:20,school:'acero',rar:'comun',target:'enemy',melee:1,fx:{},art:'sword',text:'Un golpe firme y sin vueltas.',nuevo:1},
  {id:'embestida',n:'Embestida',cost:2,dmg:70,school:'acero',rar:'rara',target:'enemy',melee:1,fx:{root:1},art:'burst',text:'Inmoviliza al objetivo.',nuevo:1},
  {id:'golpeSagrado',n:'Golpe sagrado',cost:2,dmg:80,school:'acero',rar:'rara',target:'enemy',melee:1,fx:{healLowest:40},art:'sunhammer',text:'Cura 40 a tu aliado con menos vida.',nuevo:1}
];
const CARD=Object.fromEntries(CARDS.map(c=>[c.id,c]));
const STATUS={
  poison:{n:'Veneno',d:'Pierde 6 de vida por pila cada vez que actúa. Baja 1 pila por turno.'},
  para:{n:'Parálisis',d:'Su próxima carta se pierde sin efecto.'},
  root:{n:'Inmovilizado',d:'No puede usar cartas cuerpo a cuerpo este turno.'},
  invis:{n:'Invisible',d:'No lo pueden elegir mientras haya otro aliado en pie. Se pierde al atacar.'},
  vuln:{n:'Vulnerable',d:'Recibe 20 % más de daño del próximo golpe.'},
  bless:{n:'Bendecido',d:'Recibe 20 % menos de daño del próximo golpe.'},
  rally:{n:'Furia',d:'Su próximo ataque hace 20 % más de daño.'},
  taunt:{n:'Juramento',d:'Los ataques a un solo objetivo tienen que ir a este héroe.'}
};
const RULES={startMana:3,manaPerTurn:3,maxMana:10,firstDraw:5,draw:4,maxHand:10,ghostTurns:2,maxRounds:20,poisonPerStack:6};

// ===== MOTOR =====
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,r){for(let i=arr.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}

function newGame(pTeam,eTeam,seed){
  const S={round:0,turn:null,over:null,uid:0,rand:rng(seed||Date.now()),sides:{}};
  for(const [side,team] of [['p',pTeam],['e',eTeam]]){
    const heroes=team.map((cls,i)=>{const r=RACES[CLASSES[cls].race];return{id:side+i,side,cls,hp:r.hp,max:r.hp,spd:r.spd,shield:0,st:{},state:'alive',ghost:0,acted:false,gnomeUsed:false}});
    const deck=[];
    heroes.forEach(h=>CLASSES[h.cls].cards.forEach(c=>{deck.push({uid:++S.uid,card:c,owner:h.id});deck.push({uid:++S.uid,card:c,owner:h.id})}));
    S.sides[side]={heroes,deck:shuffle(deck,S.rand),hand:[],discard:[],mana:0,turns:0,exhausted:false,reviveUsed:false};
  }
  return S;
}
const other=s=>s==='p'?'e':'p';
const hero=(S,id)=>S.sides[id[0]].heroes.find(h=>h.id===id);
const nm=h=>`<b class="${h.side}">${CLASSES[h.cls].n}</b>`;
const alive=(S,side)=>S.sides[side].heroes.filter(h=>h.state==='alive');

function draw(S,side,n,ev){
  const P=S.sides[side];
  for(let i=0;i<n;i++){
    if(!P.deck.length){if(!P.discard.length)break;P.deck=shuffle(P.discard,S.rand);P.discard=[]}
    const c=P.deck.pop();
    if(P.hand.length>=RULES.maxHand){P.discard.push(c);ev.push({t:'log',h:`Mano llena: se descarta ${CARD[c.card].n}.`});continue}
    P.hand.push(c);
  }
}

function startTurn(S,side){
  const ev=[],P=S.sides[side];
  S.turn=side; if(side==='p')S.round++;
  P.turns++;
  const gain=P.turns===1?RULES.startMana:(P.exhausted?0:RULES.manaPerTurn);
  if(P.exhausted)ev.push({t:'log',h:`${side==='p'?'Estás':'El rival está'} Agotado: no gana maná.`});
  P.exhausted=false;
  P.mana=Math.min(RULES.maxMana,P.mana+gain);
  for(const h of P.heroes){h.shield=0;delete h.st.taunt;h.acted=false}
  draw(S,side,P.turns===1?RULES.firstDraw:RULES.draw,ev);
  ev.unshift({t:'turn',side,round:S.round});
  return ev;
}

function effCost(S,c,h){
  const card=CARD[c.card];let k=card.cost;
  if(h.cls&&CLASSES[h.cls].race==='gnomo'&&card.school==='arcana'&&!h.gnomeUsed)k=Math.max(0,k-1);
  return k;
}
function enemyTargets(S,side){
  const foes=alive(S,other(side));
  const t=foes.filter(h=>h.st.taunt); if(t.length)return t;
  const vis=foes.filter(h=>!h.st.invis); return vis.length?vis:foes;
}
function targetsFor(S,side,c){
  const card=CARD[c.card],h=hero(S,c.owner);
  switch(card.target){
    case 'enemy':return enemyTargets(S,side).map(x=>x.id);
    case 'ally':return alive(S,side).map(x=>x.id);
    case 'allyGhost':return S.sides[side].heroes.filter(x=>x.state==='ghost').map(x=>x.id);
    case 'self':return [h.id];
    default:return [];
  }
}
// devuelve null si se puede jugar, o el motivo
function whyNot(S,side,c){
  const P=S.sides[side],card=CARD[c.card],h=hero(S,c.owner);
  if(S.over)return 'La partida terminó';
  if(S.turn!==side)return 'No es tu turno';
  if(h.state==='out')return 'El héroe cayó';
  if(h.state==='ghost'&&card.cost>0)return 'Un Fantasma solo juega cartas de costo 0';
  if(effCost(S,c,h)>P.mana)return 'Falta maná';
  if(card.melee&&h.st.root)return 'Inmovilizado: no puede usar cuerpo a cuerpo';
  if(card.id==='resucitar'&&P.reviveUsed)return 'Resucitar ya se usó en esta partida';
  if(['enemy','ally','allyGhost'].includes(card.target)&&!targetsFor(S,side,c).length)return card.target==='allyGhost'?'No hay aliados Fantasma':'No hay objetivo válido';
  return null;
}

function setSt(h,k,v,ev){if(k==='root'&&CLASSES[h.cls].race==='enano'){ev.push({t:'log',h:`${nm(h)} es inmune a Inmovilizado.`});return}h.st[k]=v;ev.push({t:'status',id:h.id,k})}
function gainShield(h,v,ev){if(!v)return;if(CLASSES[h.cls].race==='humano')v=Math.round(v*1.1);h.shield+=v;ev.push({t:'shield',id:h.id,v})}
function heal(h,v,ev){if(CLASSES[h.cls].race==='elfo')v=Math.round(v*1.1);const a=Math.min(v,h.max-h.hp);h.hp+=a;ev.push({t:'heal',id:h.id,v:a});return a}
function toGhost(S,h,ev){
  h.hp=0;h.shield=0;h.st={};h.state='ghost';h.ghost=RULES.ghostTurns;
  ev.push({t:'ghost',id:h.id});ev.push({t:'log',h:`${nm(h)} cae y vuelve como <i>Fantasma</i> por ${RULES.ghostTurns} turnos.`});
}
function damage(S,src,tgt,card,base,opts,ev){
  if(tgt.state!=='alive')return 0;
  let m=1,adv=0;const a=card.school,d=CLASSES[tgt.cls].school;
  if(SCHOOLS[a].beats===d){m*=1.15;adv=1}else if(SCHOOLS[d].beats===a){m*=.85;adv=-1}
  const race=CLASSES[src.cls].race;
  if(race==='elfoOscuro'&&a==='sombra')m*=1.1;
  if(race==='orco'&&a==='acero')m*=1.1;
  if(src.st.rally)m*=1+src.st.rally;
  if(opts.bonus)m*=1+opts.bonus;
  if(tgt.st.vuln){m*=1.2;delete tgt.st.vuln}
  if(tgt.st.bless){m*=.8;delete tgt.st.bless}
  let dmg=Math.round(base*m);
  const usable=Math.floor(tgt.shield*(1-(opts.pierce||0)));
  const abs=Math.min(usable,dmg);tgt.shield-=abs;dmg-=abs;
  dmg=Math.min(dmg,tgt.hp);tgt.hp-=dmg;
  ev.push({t:'hit',id:tgt.id,v:dmg,abs,adv});
  if(tgt.hp<=0)toGhost(S,tgt,ev);
  return dmg;
}

function playCard(S,side,uid,targetId){
  const P=S.sides[side],c=P.hand.find(x=>x.uid===uid);
  if(!c)throw new Error('carta inexistente');
  const why=whyNot(S,side,c);if(why)throw new Error(why);
  const card=CARD[c.card],h=hero(S,c.owner),ev=[];
  let tg=null;
  if(['enemy','ally','allyGhost'].includes(card.target)){
    if(!targetsFor(S,side,c).includes(targetId))throw new Error('objetivo inválido');
    tg=hero(S,targetId);
  }else if(card.target==='self')tg=h;
  const cost=effCost(S,c,h);
  if(cost<card.cost)h.gnomeUsed=true;
  P.mana-=cost;P.hand=P.hand.filter(x=>x!==c);P.discard.push(c);
  h.acted=true;
  // veneno al actuar
  if(h.st.poison&&h.state==='alive'){
    const v=Math.min(h.hp,h.st.poison*RULES.poisonPerStack);h.hp-=v;
    ev.push({t:'hit',id:h.id,v,abs:0,adv:0,poison:1});
    ev.push({t:'log',h:`${nm(h)} pierde ${v} por Veneno al actuar.`});
    if(h.hp<=0){toGhost(S,h,ev);ev.unshift({t:'cast',side,hero:h.id,card:card.id,target:null,fizzle:1});check(S,ev);return ev}
  }
  if(h.st.para){
    delete h.st.para;
    ev.unshift({t:'cast',side,hero:h.id,card:card.id,target:tg&&tg.id,fizzle:1});
    ev.push({t:'status',id:h.id,k:'para'});
    ev.push({t:'log',h:`${nm(h)} está Paralizado: <i>${card.n}</i> se pierde.`});
    return ev;
  }
  ev.push({t:'cast',side,hero:h.id,card:card.id,target:tg&&tg.id});
  ev.push({t:'log',h:`${nm(h)} juega <i>${card.n}</i>${tg&&tg!==h?' sobre '+nm(tg):''}.`});
  const fx=card.fx;
  const foes=card.target==='enemies'?alive(S,other(side)):(card.target==='enemy'?[tg]:[]);
  if(card.dmg){
    if(h.st.invis){delete h.st.invis;ev.push({t:'status',id:h.id,k:'invis'})}
    for(const f of foes){
      let bonus=0;
      if(fx.bonusActed&&f.acted)bonus=fx.bonusActed;
      if(fx.bonusCC&&(f.st.para||f.st.root))bonus=fx.bonusCC;
      const hadShield=f.shield>0;
      damage(S,h,f,card,card.dmg,{pierce:fx.pierce,bonus},ev);
      if(f.state!=='alive')continue;
      if(fx.paraIfNoShield&&!hadShield)setSt(f,'para',1,ev);
      if(fx.poison){f.st.poison=(f.st.poison||0)+fx.poison;ev.push({t:'status',id:f.id,k:'poison'})}
      if(fx.vuln)setSt(f,'vuln',1,ev);
      if(fx.root)setSt(f,'root',1,ev);
    }
    if(h.st.rally){delete h.st.rally;ev.push({t:'status',id:h.id,k:'rally'})}
  }
  if(fx.paralyze&&tg){
    if(fx.failIfFaster&&tg.spd>h.spd)ev.push({t:'log',h:`¡Falla! ${nm(tg)} es más rápido que ${nm(h)}.`}),ev.push({t:'miss',id:tg.id});
    else setSt(tg,'para',1,ev);
  }
  if(card.shield)gainShield(h,card.shield,ev);
  if(card.heal&&tg){let v=card.heal;if(fx.lowBonus&&tg.hp<tg.max/2)v+=fx.lowBonus;heal(tg,v,ev)}
  if(fx.cleansePoison&&tg){const n=tg.st.poison||0;delete tg.st.poison;ev.push({t:'status',id:tg.id,k:'poison'});if(n)heal(tg,n*fx.cleansePoison,ev)}
  if(fx.cleanseCC&&tg){delete tg.st.para;delete tg.st.root;ev.push({t:'status',id:tg.id,k:'para'})}
  if(fx.bless&&tg)setSt(tg,'bless',1,ev);
  if(fx.invis)setSt(h,'invis',1,ev);
  if(fx.taunt)setSt(h,'taunt',1,ev);
  if(fx.rally)for(const a of alive(S,side))setSt(a,'rally',fx.rally,ev);
  if(fx.healLowest){const a=alive(S,side).sort((x,y)=>x.hp/x.max-y.hp/y.max)[0];if(a)heal(a,fx.healLowest,ev)}
  if(fx.exhaust){P.exhausted=true;ev.push({t:'log',h:`${side==='p'?'Quedás':'El rival queda'} Agotado.`})}
  if(fx.revive&&tg){
    tg.state='alive';tg.ghost=0;tg.hp=Math.round(tg.max*fx.revive);P.reviveUsed=true;
    ev.push({t:'revive',id:tg.id});ev.push({t:'log',h:`${nm(tg)} vuelve a la vida con ${tg.hp} de vida.`});
  }
  check(S,ev);
  return ev;
}

function check(S,ev){
  if(S.over)return;
  for(const s of ['p','e'])if(!alive(S,s).length){S.over={winner:other(s),reason:'Todos los héroes rivales quedaron fuera de combate.'};ev.push({t:'end',...S.over});return}
}

function endTurn(S,side){
  const ev=[],P=S.sides[side];
  if(S.over)return ev;
  for(const h of P.heroes){
    if(h.state==='alive'){
      if(h.st.poison){h.st.poison--;if(!h.st.poison)delete h.st.poison;ev.push({t:'status',id:h.id,k:'poison'})}
      if(h.st.root){delete h.st.root;ev.push({t:'status',id:h.id,k:'root'})}
      // la parálisis dura hasta que el héroe juega una carta o termina su turno
      if(h.st.para){delete h.st.para;ev.push({t:'status',id:h.id,k:'para'})}
    }else if(h.state==='ghost'){
      h.ghost--;
      if(h.ghost<=0){
        h.state='out';ev.push({t:'out',id:h.id});ev.push({t:'log',h:`${nm(h)} no fue resucitado y sale de la partida.`});
        const keep=c=>c.owner!==h.id;P.hand=P.hand.filter(keep);P.deck=P.deck.filter(keep);P.discard=P.discard.filter(keep);
      }
    }
  }
  check(S,ev);
  if(!S.over&&side==='e'&&S.round>=RULES.maxRounds){
    const tot=s=>S.sides[s].heroes.reduce((a,h)=>a+h.hp,0),a=tot('p'),b=tot('e');
    S.over={winner:a>=b?'p':'e',reason:`Se llegó a la ronda ${RULES.maxRounds}: gana quien tiene más vida total (${a} contra ${b}).`};
    ev.push({t:'end',...S.over});
  }
  return ev;
}

// ===== BOT =====
function botPlan(S,side){
  const P=S.sides[side],opts=[];
  for(const c of P.hand){
    if(whyNot(S,side,c))continue;
    const card=CARD[c.card],h=hero(S,c.owner),cost=effCost(S,c,h);
    const tlist=['enemy','ally','allyGhost'].includes(card.target)?targetsFor(S,side,c):[null];
    for(const tid of tlist){
      const t=tid&&hero(S,tid);let sc=0;
      if(h.st.para){sc=cost===0?8:-50}
      else{
        const foes=card.target==='enemies'?alive(S,other(side)):(card.target==='enemy'?[t]:[]);
        for(const f of foes){
          const eff=Math.max(0,(card.dmg||0)-f.shield*(1-(card.fx.pierce||0)));
          sc+=Math.min(eff,f.hp);if(eff>=f.hp)sc+=140;
          if(card.fx.poison)sc+=card.fx.poison*12;
          if(card.fx.root||card.fx.paraIfNoShield&&!f.shield)sc+=35;
          if(card.fx.vuln)sc+=20;
          if(card.fx.bonusActed&&f.acted)sc+=card.dmg*.5;
          if(card.fx.bonusCC&&(f.st.para||f.st.root))sc+=card.dmg*.5;
          if(SCHOOLS[card.school].beats===CLASSES[f.cls].school)sc+=15;
        }
        if(card.fx.paralyze)sc+=t.spd>h.spd?-30:70;
        if(card.heal&&t){const miss=t.max-t.hp;sc+=Math.min(card.heal+(t.hp<t.max/2?card.fx.lowBonus||0:0),miss)*1.0}
        if(card.fx.cleansePoison&&t)sc+=(t.st.poison||0)?t.st.poison*18:-30;
        if(card.fx.cleanseCC&&t)sc+=(t.st.para||t.st.root)?45:-30;
        if(card.fx.bless&&t)sc+=t.st.bless?-20:(t.hp<t.max*.7?18:-5);
        if(card.fx.revive)sc+=500;
        if(card.fx.invis)sc+=h.st.invis?-5:alive(S,side).length>1?30:0;
        if(card.fx.taunt)sc+=h.st.taunt?0:45;
        if(card.fx.rally)sc+=alive(S,side).filter(a=>!a.st.rally).length*15;
        if(card.fx.healLowest)sc+=20;
        if(card.shield)sc+=card.shield*.35;
        if(card.fx.exhaust)sc-=40;
        sc-=cost*4;
      }
      sc+=S.rand()*10;
      opts.push({uid:c.uid,target:tid,sc});
    }
  }
  opts.sort((a,b)=>b.sc-a.sc);
  return opts[0]&&opts[0].sc>0?opts[0]:null;
}

if(typeof module!=='undefined')module.exports={SCHOOLS,RACES,CLASSES,CARDS,CARD,STATUS,RULES,newGame,startTurn,playCard,endTurn,whyNot,targetsFor,effCost,botPlan,hero,alive};
