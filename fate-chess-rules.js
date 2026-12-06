function createFateChessRules(content) {
 const {roster,traits,gear,items,materials,describe,roleNames} = content;
 const units = Object.fromEntries(roster.map(unit => [unit.id,unit]));
 const width = 7, height = 6, boardSize = width*height, benchSize = 8, lastRound = 32, tickMs = 112;
 const copies = [0,24,20,16,12,9], gearLimit = 2;
 const maxLevel = 10, costs = [0,0,0,6,10,16,24,32,40,52,0];
 const odds = [null,null,null,[72,28,0,0,0],[55,35,10,0,0],[38,38,21,3,0],[25,37,27,10,1],
  [17,26,35,20,2],[12,22,38,24,4],[8,16,38,32,6],[5,12,37,37,9]];
 const difficulties = {
  basic:{training:.96,levels:[5,10,16,23,99,99],rollAfter:8,rolls:2,emergency:3},
  normal:{training:1,levels:[4,8,13,19,26,99],rollAfter:5,rolls:3,emergency:6},
  expert:{training:1.06,levels:[3,7,11,16,22,28],rollAfter:3,rolls:5,emergency:7},
 };
 const relics = {
  aegis:['백동 호부','⬡','아군 최대 HP +11%',{hp:11}],
  lens:['연성 렌즈','◈','아군 시작 마력 +20',{mana:20}],
  spur:['청동 박차','✶','아군 공격 속도 +12%',{speed:12}],
  fang:['홍철의 인장','✧','아군이 주는 피해 +9%',{damage:9}],
  vial:['루비 성유','✚','아군 피해 흡혈 +12%',{drain:12}],
  veil:['은실 망토','☾','아군 방어·마방 +17',{armor:17,resist:17}],
 };
 const ability = {
  ward:['수호 결계','자신과 주변 아군에게 보호막을 씌우고 가까운 적의 움직임을 막습니다.','ward'],
  heal:['치유 전개','체력이 가장 낮은 아군을 회복시킵니다.','heal'],
  blast:['마력 폭발','대상과 인접한 적에게 마력 피해를 줍니다.','arcane'],
  wave:['광역 보구','대상 주변 넓은 범위에 보구 피해를 줍니다.','wave'],
  execute:['일격','체력이 낮은 적에게 더 큰 피해를 입힙니다.','red'],
  volley:['일제 사격','대상과 최대 두 적에게 투사체를 날립니다.','arrow'],
  strike:['집중 타격','한 대상에게 높은 물리 피해를 줍니다.','gold'],
  pierce:['관통 타격','대상의 방어 일부를 무시합니다.','red'],
  stun:['구속','대상과 인접한 적을 잠시 멈추게 합니다.','arcane'],
  dispel:['강화 해제','대상의 보호막과 전투 강화를 제거하고 피해를 줍니다.','arcane'],
  curse:['약화','대상 근방의 적을 약화시키고 회복을 방해합니다.','void'],
  rally:['고양','자신과 가까운 아군의 공격 속도와 피해를 잠시 높입니다.','heal'],
 };
 const pilots = [
  ['칼데아','atlas','guard'],['카멜롯','roundTable','blade'],['루앙','orleans','guard'],['아르고','olympus','shot'],
  ['얼스터','ulster','blade'],['달의 공방','seraph','mage'],['헤이안','heian','mage'],['황금 궁전','uruk','ambush'],
 ];
 const draftRounds = [6,12,18,24];
 const bosses = {
  6:{id:100800,name:'용혈의 기사',star:1,scale:1.74,escort:[601300,600100],opening:30},
  12:{id:700100,name:'시련의 반신',star:2,scale:1.23,escort:[400100,600100],opening:39},
  18:{id:200200,name:'황금의 왕',star:2,scale:1.67,escort:[300100,500200,601700],escortRank:2,opening:48},
  24:{id:3300200,name:'종국우주의 왕관',star:2,scale:1.96,escort:[400100,601700,1100300],escortRank:2,opening:58},
 };
 const materialKeys = Object.keys(materials);
 const tiers = Array.from({length:6},(_,cost) => roster.filter(u => u.cost === cost));
 const startingPool = () => Object.fromEntries(roster.map(u => [u.id,copies[u.cost]]));
 const copyCount = star => 3 ** (star-1);
 const placementReward = rank => Number.isInteger(rank) && rank>=1 && rank<=8 ? [15,10,7][rank-1] ?? 5 : 0;
 const value = piece => units[piece.id].cost === 1 ? copyCount(piece.star) : units[piece.id].cost*copyCount(piece.star)-(piece.star-1);
 const deployed = seat => seat.pieces.filter(piece => piece.slot < boardSize);
 const benched = seat => seat.pieces.filter(piece => piece.slot >= boardSize);
 const at = (seat,slot) => seat.pieces.find(piece => piece.slot === slot);
 const benchSlot = seat => Array.from({length:benchSize},(_,i) => boardSize+i).find(slot => !at(seat,slot));
 const neutral = round => [1,2,6,12,18,24].includes(round);
 const stage = round => round <= 2 ? '1–'+round : (2+Math.floor((round-3)/6))+'–'+(1+(round-3)%6);
 const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
 const rand = source => {
  let n = source.rng | 0;
  n ^= n << 13; n ^= n >>> 17; n ^= n << 5;
  source.rng = n >>> 0;
  return source.rng / 4294967296;
 };
 const pick = (source,array) => array[Math.floor(rand(source)*array.length)];
 function weighted(source,choices,weight) {
  const weights = choices.map(weight);
  let remaining = rand(source)*weights.reduce((sum,n) => sum+n,0);
  return choices.find((_,index) => (remaining -= weights[index]) < 0);
 }
 function refresh(match,seat) {
  for (const id of seat.shop) if (id) match.pool[id]++;
  const owned = new Set(seat.pieces.filter(u => u.star < 3).map(u => u.id));
  seat.shop = Array.from({length:5},(_,index) => {
   const weight = n => odds[seat.level][n-1];
   let cost = weighted(match,[1,2,3,4,5].filter(n => tiers[n].some(u => match.pool[u.id])),weight);
   if (!cost) return null;
   if (index===0 && seat.focus && cost<5 && !tiers[cost].some(unit => unit.links.includes(seat.focus) && match.pool[unit.id]>0)) {
    const supported = [1,2,3,4].filter(n => weight(n)>0 && tiers[n].some(unit => unit.links.includes(seat.focus) && match.pool[unit.id]>0));
    if (supported.length) cost = weighted(match,supported,weight);
   }
   const available = tiers[cost].filter(u => match.pool[u.id] > 0);
   const linked = index === 0 && seat.focus ? available.filter(unit => unit.links.includes(seat.focus)) : [];
   const echo = index === 1 && rand(match) < .84 ? available.filter(unit => owned.has(unit.id)) : [];
   const card = weighted(match,linked.length ? linked : echo.length ? echo : available,unit => match.pool[unit.id]);
   match.pool[card.id]--;
   return card.id;
  });
 }
 function create(seed,difficulty='normal') {
  const match = {version:4,difficulty,musicIndex:(seed>>>0)%3,round:1,rng:seed>>>0 || 1,nextUid:1,pool:startingPool(),phase:'prep',history:[],wins:0,losses:0,draws:0,reward:null,fight:null,draft:null,drafted:[],
   seats:pilots.map(([name,faction,role],i) => ({i,name,faction,role,focus:i ? faction : '',hp:100,rank:null,gold:11,level:3,xp:0,streak:0,pieces:[],shop:[],locked:false,relics:[],inventory:[],materials:{},oath:null,last:null,training:i ? difficulties[difficulty].training : 1}))};
  for (const seat of match.seats) refresh(match,seat);
  return match;
 }
 function migrate(legacy) {
  if (![1,2,3].includes(legacy?.version) || legacy.seats?.length !== 8) return null;
  const match = structuredClone(legacy);
  match.version = 4;
  match.fight = null;
  if (match.phase === 'combat') match.phase = match.seats[0].rank ? 'finish' : 'result';
  if (legacy.version===3) return match;
  if (legacy.version===2) {
   for (const seat of match.seats) { seat.materials = {}; seat.oath = null; }
   return match;
  }
  match.pool = startingPool();
  match.draft = null; match.drafted = draftRounds.filter(round => round < match.round);
  for (const [index,seat] of match.seats.entries()) {
   const [,faction,role] = pilots[index];
   seat.faction = faction; seat.role = role; seat.focus = index ? faction : ''; seat.inventory = []; seat.materials = {}; seat.oath = null;
   seat.pieces = seat.pieces.filter(piece => units[piece.id]).map(piece => ({...piece,gear:[]}));
   seat.shop = seat.shop.map(id => units[id] ? id : null);
   if (seat.hp <= 0) continue;
   for (const piece of seat.pieces) match.pool[piece.id] -= copyCount(piece.star);
   for (const id of seat.shop) if (id) match.pool[id]--;
  }
  if (match.phase === 'prep') for (const seat of match.seats.filter(seat => seat.hp > 0 && !seat.locked)) refresh(match,seat);
  return match;
 }
 function canBuy(seat,index) {
  const card = units[seat.shop[index]];
  return !!card && seat.gold >= card.cost && (benchSlot(seat) !== undefined || seat.pieces.filter(u => u.id === card.id && u.star === 1).length >= 2);
 }
 function buy(match,seat,index) {
  if (!canBuy(seat,index)) return null;
  const id = seat.shop[index];
  seat.shop[index] = null;
  seat.gold -= units[id].cost;
  let piece = {uid:match.nextUid++,id,star:1,slot:benchSlot(seat) ?? boardSize+benchSize,gear:[]};
  seat.pieces.push(piece);
  for (let star = 1; star < 3; star++) {
   const found = seat.pieces.filter(u => u.id === id && u.star === star)
    .sort((a,b) => (a.slot >= boardSize)-(b.slot >= boardSize) || a.uid-b.uid);
   if (found.length < 3) break;
   piece = found[0]; piece.star++;
   const combined = found.flatMap(u => u.gear);
   piece.gear = combined.slice(0,gearLimit);
   if (found.some(u => u.uid===seat.oath)) seat.oath = piece.uid;
   seat.inventory.push(...combined.slice(gearLimit));
   seat.pieces = seat.pieces.filter(u => u !== found[1] && u !== found[2]);
  }
  return piece;
 }
 function sell(match,seat,uid) {
  const piece = seat.pieces.find(u => u.uid === uid);
  if (!piece) return false;
  seat.gold += value(piece);
  match.pool[piece.id] += copyCount(piece.star);
  seat.inventory.push(...piece.gear);
  if (seat.oath===uid) seat.oath = null;
  seat.pieces = seat.pieces.filter(u => u !== piece);
  return true;
 }
 function move(seat,uid,destination) {
  const piece = seat.pieces.find(u => u.uid === uid);
  if (!piece || !Number.isInteger(destination) || destination < width*3 || destination >= boardSize+benchSize) return false;
  const other = at(seat,destination);
  if (destination < boardSize && piece.slot >= boardSize && !other && deployed(seat).length >= seat.level) return false;
  if (other) other.slot = piece.slot;
  piece.slot = destination;
  return true;
 }
 function equip(seat,pieceId,itemId,replaceUid=null) {
  const piece = seat.pieces.find(u => u.uid === pieceId);
  const existing = seat.inventory.find(item => item.uid === itemId);
  const previous = piece?.gear.find(item => item.uid===replaceUid);
  if (!piece || !existing || (replaceUid===null ? piece.gear.length>=gearLimit : !previous)) return false;
  seat.inventory = seat.inventory.filter(item => item !== existing);
  if (previous) {
   piece.gear = piece.gear.filter(item => item!==previous);
   seat.inventory.push(previous);
  }
  piece.gear.push(existing);
  return true;
 }
 function unequip(seat,pieceId,itemId) {
  const piece = seat.pieces.find(u => u.uid === pieceId);
  const existing = piece?.gear.find(item => item.uid === itemId);
  if (!existing) return false;
  seat.inventory.push(existing);
  piece.gear = piece.gear.filter(item => item !== existing);
  return true;
 }
 function setFocus(seat,key) {
  if (key && !traits[key]?.members.length) return false;
  seat.focus = key;
  return true;
 }
 function chooseFocus(match,seat,key) {
  if (!setFocus(seat,key)) return false;
  if (!seat.initialFocus && match.round===1 && !seat.pieces.length && key) refresh(match,seat);
  seat.initialFocus = true;
  return true;
 }
 function needed(key,bag) {
  if (!gear[key]) return null;
  const counts = {};
  for (const m of gear[key].recipe) counts[m] = (counts[m] || 0)+1;
  return Object.fromEntries(Object.entries(counts).map(([m,n]) => [m,Math.max(0,n-(bag[m] || 0))]));
 }
 function canCraft(seat,key) {
  const missing = needed(key,seat.materials);
  return !!missing && Object.values(missing).every(n => n===0);
 }
 function craft(match,seat,key,uid=null,replaceUid=null) {
  if (seat.hp<=0 || !['prep','result','draftResult'].includes(match.phase) || !canCraft(seat,key)) return null;
  const target = uid===null ? null : seat.pieces.find(piece => piece.uid===uid);
  const previous = target?.gear.find(item => item.uid===replaceUid);
  if (uid!==null && (!target || (replaceUid===null ? target.gear.length>=gearLimit : !previous))) return null;
  for (const m of gear[key].recipe) seat.materials[m]--;
  const item = {uid:match.nextUid++,key};
  if (previous) {
   target.gear = target.gear.filter(gear => gear!==previous);
   seat.inventory.push(previous);
  }
  if (target) target.gear.push(item); else seat.inventory.push(item);
  return item;
 }
 function dropMaterials(match,seat,won) {
  const sources = draftRounds.includes(match.round) && won ? 3 : 2;
  const result = [];
  for (let i=0;i<sources;i++) {
   const id = weighted(match,materialKeys,key => (key==='star'?.66:1)/(1+.17*(seat.materials[key] || 0)));
   seat.materials[id] = (seat.materials[id] || 0)+1;
   result.push(id);
  }
  return result;
 }
 function xp(seat,amount) {
  if (seat.level === maxLevel) return;
  seat.xp += amount;
  while (seat.level < maxLevel && seat.xp >= costs[seat.level]) seat.xp -= costs[seat.level++];
  if (seat.level === maxLevel) seat.xp = 0;
 }
 function purchaseXp(seat) {
  if (seat.level === maxLevel || seat.gold < 4) return false;
  seat.gold -= 4; xp(seat,4);
  return true;
 }
 function reroll(match,seat) {
  if (seat.gold < 2) return false;
  seat.gold -= 2; refresh(match,seat);
  return true;
 }
 function traitCounts(pieces) {
  const counts = {};
  for (const id of new Set(pieces.map(piece => piece.id))) {
   for (const key of units[id].links) counts[key] = (counts[key] || 0)+1;
  }
  return counts;
 }
 function traitRank(key,count) {
  return traits[key].steps.filter(step => count >= step).length;
 }
 function modsFor(key,counts) {
  return traits[key].mods[traitRank(key,counts[key] || 0)-1] || {};
 }
 function addMods(target,mods) {
  for (const [key,value] of Object.entries(mods)) target[key] = (target[key] || 0)+value;
  return target;
 }
 function teamMods(pieces,counts) {
  const total = {teamShield:0,teamMana:0};
  const combined = [...Object.keys(counts).map(key => modsFor(key,counts)),...pieces.flatMap(u => (u.gear || []).map(item => gear[item.key].mods))];
  for (const mods of combined) {
   total.teamShield += mods.teamShield || 0;
   total.teamMana += mods.teamMana || 0;
  }
  total.teamShield = Math.min(32,total.teamShield); total.teamMana = Math.min(42,total.teamMana);
  return total;
 }
 function oathStatus(seat,members=deployed(seat)) {
  const primary = {};
  for (const id of new Set(members.map(u => u.id))) {
   const unit = units[id];
   if (unit.cost<5) primary[unit.faction] = (primary[unit.faction] || 0)+1;
  }
  const origins = Object.keys(primary).filter(key => traitRank(key,primary[key])>0);
  const candidates = members.filter(u => units[u.id].cost < 5);
  const best = candidates.slice().sort((a,b) => b.gear.length-a.gear.length || b.star-a.star || units[b.id].cost-units[a.id].cost || a.uid-b.uid)[0];
  const nominated = candidates.find(u => u.uid===seat.oath);
  const eligible = seat.level>=5 && new Set(members.map(u => u.id)).size>=5 && origins.length>=2;
  return {primary,origins,eligible,uid:eligible?(nominated || best)?.uid ?? null:null,
   lowStars:candidates.length,distinct:new Set(members.map(u => u.id)).size};
 }
 function nominate(seat,uid) {
  const piece = seat.pieces.find(u => u.uid===uid);
  if (!piece || units[piece.id].cost===5) return false;
  seat.oath = seat.oath===uid ? null : uid;
  return true;
 }
 function profile(unit,star,base,counts={},awards=[],equipment=[],team={},inherited=false) {
  const mods = {};
  for (const key of unit.links) {
   const modifiers = modsFor(key,counts);
   if (traits[key].origin && key!==unit.faction) {
    for (const [effect,amount] of Object.entries(modifiers)) {
     if (['teamShield','teamMana'].includes(effect)) continue;
     const categorical = ['flank','breakShield','range','rush'].includes(effect);
     mods[effect] = (mods[effect] || 0)+amount*(categorical?1:.64);
    }
   } else addMods(mods,modifiers);
  }
  for (const key of awards) if (relics[key]) addMods(mods,relics[key][3]);
  for (const item of equipment) addMods(mods,gear[item.key].mods);
  if (inherited) addMods(mods,{mana:15,power:10,armor:5,resist:5});
  const ceiling = {hp:56,attack:57,magic:57,speed:56,power:58,chain:105,flurry:82,drain:39,teamShield:32};
  for (const [key,limit] of Object.entries(ceiling)) if (mods[key]>limit) mods[key]=limit;
  const get = key => mods[key] || 0;
  const cost = inherited ? unit.cost+(5-unit.cost)*(star===3?.58:1) : unit.cost;
  const scale = [0,1,1.68,2.76][star]*(1+(cost-1)*.082);
  const total = Object.values(base).reduce((n,value) => n+value,0);
  const baseline = [0,369,431,506,656,796][unit.cost];
  const normalization = clamp(.42+.58*baseline/total,.83,1.18);
  const minimum = (at,limit) => inherited ? Math.max(base[at]*normalization,limit+(star===3?-8:0)) : base[at]*normalization;
  const hp = Math.round((240+1.72*minimum('hp',110)+(unit.role === 'guard'?105:0))*scale*(1+get('hp')/100));
  return {hp,attack:Math.round((28+.45*minimum('atk',unit.role==='mage'?79:117))*scale*(1+get('attack')/100)),
   magic:Math.round((25+.45*minimum('spatk',unit.role==='mage'?120:91))*scale*(1+get('magic')/100)),
   armor:Math.round(9+.43*minimum('def',97)+get('armor')),resist:Math.round(9+.43*minimum('spdef',98)+get('resist')),
   speed:(.74+.00355*base.speed*normalization)*(1+get('speed')/100),
   range:Math.min(6,(unit.role === 'shot'?4:unit.role === 'mage'?3:1)+get('range')),
   mana:Math.min(90,get('mana')+(team.teamMana || 0)),initialShield:Math.round(hp*(get('shield')+(team.teamShield || 0))/100),
   crit:Math.min(.70,.10+get('crit')/100),mods};
 }
 const physicalNp = unit => ['strike','pierce','execute','volley'].includes(unit.skill) ||
  (unit.skill==='wave' && ['blade','shot','ambush'].includes(unit.role));
 const estimatedNp = {ward:2.3,heal:4.2,rally:3.0,curse:3.55,stun:4.3,wave:5.4,blast:4.9,volley:5.1};
 function lineup(seat,pieces) {
  const counts = seat.neutral ? {} : traitCounts(pieces);
  return {counts,team:teamMods(pieces,counts),inheritor:seat.neutral ? null : oathStatus(seat,pieces).uid};
 }
 function combatProfile(seat,piece,bases,{counts,team,inheritor}) {
  const unit = units[piece.id], inherited = inheritor===piece.uid;
  const stats = profile(unit,piece.star,bases[piece.id].base,counts,seat.relics,piece.gear,team,inherited);
  const training = seat.training || 1;
  stats.hp = Math.round(stats.hp*training); stats.attack *= training; stats.magic *= training;
  if (piece.boss) {
   stats.hp = Math.round(stats.hp*piece.boss.scale);
   stats.mana = Math.max(stats.mana,piece.boss.opening);
   stats.attack *= 1.03+piece.boss.scale*.12;
   stats.magic *= 1.03+piece.boss.scale*.12;
   stats.armor += 7; stats.resist += 7;
  }
  return stats;
 }
 // Estimate contribution during a short exchange, using the same starting stats as battle.
 function unitPower(unit,s) {
  const m = key => s.mods[key] || 0;
  const recovery = m('guard')*.75+m('restore')*.85+m('revive')+m('drain')*.7;
  const durability = (s.hp*(1+recovery/100)+s.initialShield*.8)*(1+(s.armor*.56+s.resist*.44)/100);
  const attacks = 10*s.speed*(1+m('rage')/260);
  const basic = (unit.role==='mage'?s.magic:s.attack)*(1+s.crit*.55+m('flurry')/300+m('cleave')/155);
  const casts = Math.min(3.5,(attacks*18+s.mana+m('pulse')*.9+m('wrath')*1.3)/114);
  const source = physicalNp(unit)?s.attack:s.magic;
  const protection = unit.skill==='ward' ? s.hp*.29 : unit.skill==='heal' ? s.hp*.14 : 0;
  const noble = (source*(estimatedNp[unit.skill] || 4.3)+protection)*unit.power/100*(1+m('power')/100)
   +s.magic*m('chain')/72+s.hp*m('echo')/140+basic*(m('freeze')*.21+m('breakShield')*.52+m('burn')/180);
  const pressure = (basic*attacks+noble*casts)*(1+(m('damage')+m('penetration')*.36+m('hunter')*.36+
   m('focus')*.5+m('shred')*.64+m('thorn')*.44)/100);
  const access = 1+(s.range-1)*.047+m('rush')*.023+Math.min(1,m('flank'))*.055;
  return Math.sqrt(durability*pressure)*access*.115;
 }
 function battlePower(seat,bases,pieces=deployed(seat)) {
  const setup = lineup(seat,pieces);
  return pieces.reduce((sum,piece) => sum+unitPower(units[piece.id],combatProfile(seat,piece,bases,setup)),0);
 }
 function gearChanges(seat,piece,key,bases,board=deployed(seat)) {
  const fielded = piece.slot<boardSize;
  let outgoing;
  if (!fielded && board.length>=seat.level) {
   const setup = lineup(seat,board);
   const same = board.filter(ally => ally.id===piece.id);
   const pool = same.length ? same : board;
   outgoing = pool.map(ally => ({ally,power:unitPower(units[ally.id],combatProfile(seat,ally,bases,setup))}))
    .sort((a,b) => a.power-b.power)[0]?.ally;
  }
  const formation = fielded ? board : [...board.filter(ally => ally!==outgoing),piece];
  const baseline = Math.round(battlePower(seat,bases,formation));
  const alternatives = piece.gear.length<gearLimit ? [null] : piece.gear;
  return alternatives.map(previous => {
   const equipment = [...piece.gear.filter(worn => worn!==previous),{key}];
   const active = formation.map(ally => ally===piece ? {...piece,gear:equipment} : ally);
   const result = Math.round(battlePower(seat,bases,active));
   return {id:piece.id,uid:piece.uid,star:piece.star,fielded,gain:result-baseline,previous,baseline,result};
  }).sort((a,b) => b.gain-a.gain);
 }
 function gearRecommendations(seat,key,bases,preview=false) {
  const item = gear[key];
  if (!item) return [];
  const fits = unit => item.roles.includes(unit.role) || item.bearers.includes(unit.id);
  const board = deployed(seat);
  const candidates = preview ? seat.pieces : board;
  const options = candidates.filter(piece => fits(units[piece.id])).map(piece => gearChanges(seat,piece,key,bases,board)[0])
   .sort((a,b) => b.gain-a.gain || Number(b.fielded)-Number(a.fielded) || a.uid-b.uid);
  if (!preview) return options.filter(row => row.gain>0);
  const visible = options.filter((row,i) => options.findIndex(other => other.id===row.id)===i).slice(0,3);
  if (visible.length>=3) return visible;
  const owned = new Set(seat.pieces.map(piece => piece.id));
  const alternatives = roster.filter(unit => !owned.has(unit.id) && fits(unit)).map(unit => {
   const base = bases[unit.id].base;
   const score = unitPower(unit,profile(unit,1,base));
   const gain = unitPower(unit,profile(unit,1,base,{},[],[{key}],item.mods))-score;
   return {id:unit.id,gain,fit:gain/score+(item.bearers.includes(unit.id)?.09:0)};
  }).sort((a,b) => b.fit-a.fit || a.id-b.id);
  return [...visible,...alternatives.slice(0,3-visible.length)];
 }
 function craftAndEquip(match,key,bases,seat=match.seats[0]) {
  if (!canCraft(seat,key)) return null;
  const recipient = gearRecommendations(seat,key,bases)[0];
  if (!recipient) return null;
  const item = craft(match,seat,key,recipient.uid,recipient.previous?.uid ?? null);
  return item ? {item,recipient} : null;
 }
 function recommend(match,seat,watches=[]) {
  const board = deployed(seat), counts = traitCounts(board), allCounts = traitCounts(seat.pieces);
  const candidates = Object.entries(traits).map(([key,trait]) => {
   const current = counts[key] || 0;
   const next = trait.steps.find(n => n>current);
   if (!next || next>seat.level+1) return null;
   const owned = new Set(seat.pieces.map(piece => piece.id));
   const additions = [...new Set(seat.shop.filter(id => id && !owned.has(id) && units[id].cost<=seat.gold && units[id].links.includes(key)))];
   const reachable = trait.members.filter(id => !owned.has(id) && match.pool[id]>0 && odds[seat.level][units[id].cost-1]>0);
   const benchCount = (allCounts[key] || 0)-current;
   const missing = next-current;
   if (!current && !benchCount && !watches.includes(key) && additions.length<2) return null;
   if (!reachable.length && benchCount+additions.length<missing) return null;
   return {key,current,next,benchCount,additions,reachable:reachable.length,
    score:7*(current/next)+Math.min(3,benchCount)*2+additions.length*2+(watches.includes(key)?2.3:0)+Math.min(12,reachable.length)*.09-missing*1.31};
  }).filter(Boolean);
  return candidates.sort((a,b) => b.score-a.score).slice(0,3);
 }
 const centerOrder = [3,2,4,1,5,0,6];
 function chooseSlot(piece,seat,used) {
  const role = units[piece.id].role;
  const rows = role === 'guard' || role === 'blade' ? [3,4,5] : role === 'ambush' ? [4,3,5] : [5,4,3];
  const columns = role === 'shot' && seat.i%2 ? [0,6,1,5,2,4,3] : centerOrder;
  return rows.flatMap(row => columns.map(col => row*width+col)).find(slot => !used.has(slot));
 }
 function autoDeploy(seat,bases) {
  if (!seat.pieces.length) return false;
  const size = Math.min(seat.level,seat.pieces.length);
  const pool = seat.pieces.slice().sort((a,b) => a.slot-b.slot);
  const scores = new Map(pool.map(piece=>[piece.uid,new Map()]));
  function estimate(pieces) {
   const setup = lineup(seat,pieces);
   return pieces.reduce((sum,piece) => {
    const unit = units[piece.id], cache = scores.get(piece.uid);
    const ranks = unit.links.map(key=>traitRank(key,setup.counts[key] || 0));
    const signature = [setup.team.teamShield,setup.team.teamMana,Number(setup.inheritor===piece.uid),...ranks].join(',');
    if (!cache.has(signature)) cache.set(signature,unitPower(unit,combatProfile(seat,piece,bases,setup)));
    return sum+cache.get(signature);
   },0);
  }
  const candidate = [];
  let best = deployed(seat), bestPower = best.length===size ? estimate(best) : -1;
  function compare(from) {
   if (candidate.length===size) {
    const power = estimate(candidate);
    if (power>bestPower+.001) { bestPower = power; best = candidate.slice(); }
    return;
   }
   for (let i=from;i<=pool.length-(size-candidate.length);i++) {
    candidate.push(pool[i]); compare(i+1); candidate.pop();
   }
  }
  compare(0);
  const setup = lineup(seat,best);
  const formed = best.map(piece => ({piece,power:unitPower(units[piece.id],combatProfile(seat,piece,bases,setup))}));
  const roleOrder = {guard:0,blade:1,ambush:2,shot:3,mage:3};
  formed.sort((a,b) => roleOrder[units[a.piece.id].role]-roleOrder[units[b.piece.id].role] || b.power-a.power || a.piece.uid-b.piece.uid);
  const used = new Set();
  for (const {piece} of formed) {
   piece.slot = chooseSlot(piece,seat,used); used.add(piece.slot);
  }
  pool.filter(piece => !best.includes(piece)).forEach((piece,i) => { piece.slot = boardSize+i; });
  return true;
 }
 function itemScore(piece,item) {
  const unit = units[piece.id];
  const good = {
   guard:['수호','지원'],blade:['검격','기동'],shot:['기동','검격'],mage:['술식','지원'],ambush:['기동','검격'],
  }[unit.role];
  return piece.star*2+unit.cost*.45+(good.includes(item.type) ? 8 : 0);
 }
 function equipAI(seat) {
  for (const item of seat.inventory.slice()) {
   const def = gear[item.key];
   const best = deployed(seat).filter(u => u.gear.length < gearLimit).sort((a,b) => itemScore(b,def)-itemScore(a,def))[0];
   if (best) equip(seat,best.uid,item.uid);
  }
 }
 function forgeAI(match,seat) {
  const targets = deployed(seat).filter(unit => unit.gear.length < gearLimit);
  if (!targets.length || seat.inventory.length>=targets.length) return;
  const available = items.filter(item => canCraft(seat,item.key));
  const score = item => Math.max(...targets.map(piece => itemScore(piece,item)))+rand(match)*.4;
  const ranked = available.map(item => ({item,score:score(item)})).sort((a,b) => b.score-a.score);
  if (ranked[0]) craft(match,seat,ranked[0].item.key);
 }
 function aiPrep(match,seat) {
  const round = match.round, mode = match.difficulty || 'basic', difficulty = difficulties[mode];
  seat.training = seat.i===0 && !seat.bot ? 1 : difficulty.training;
  const risk = mode==='basic' ? seat.hp<24 : seat.hp<28 || round>=20;
  const reserve = round <= 4 || risk ? 0 : round <= 9 ? (mode==='basic'?9:8) : (mode==='basic'?13:11)+(seat.i%3)*4;
  const goal = 4+difficulty.levels.filter(start => round>=start).length;
  while (round >= 3 && seat.level < goal && seat.gold >= reserve+6) purchaseXp(seat);
  function score(unit,counts) {
   const inRoster = seat.pieces.filter(u => u.id === unit.id);
   const repeats = inRoster.filter(u => u.star === 1).length;
   const active = unit.links.reduce((sum,key) => sum+(traitRank(key,(counts[key] || 0)+1)-traitRank(key,counts[key] || 0))*.75,0);
   return (repeats === 2 ? 9 : repeats*3)+(unit.links.includes(seat.focus) ? 2.3 : 0)+(unit.role === seat.role ? 1.1 : 0)
    +active+unit.cost*.76-(inRoster.some(u => u.star >= 2) ? 3.1 : 0);
  }
  function deploy() {
   const used = new Set(), counts = traitCounts(seat.pieces);
   const strength = piece => piece.star*6+units[piece.id].cost+piece.gear.length*1.2+score(units[piece.id],counts)*.24;
   const ordered = seat.pieces.slice().sort((a,b) => strength(b)-strength(a));
   const unique = ordered.filter((u,i) => ordered.findIndex(other => other.id === u.id) === i);
   [...unique,...ordered.filter(u => !unique.includes(u))].forEach((piece,index) => {
    if (index >= seat.level) { piece.slot = boardSize+index-seat.level; return; }
    piece.slot = chooseSlot(piece,seat,used);
    used.add(piece.slot);
   });
  }
  const rolls = risk ? difficulty.emergency : round > difficulty.rollAfter ? difficulty.rolls : 1;
  for (let roll = 0; roll < rolls; roll++) {
   const counts = traitCounts(deployed(seat)), assess = u => score(u,counts);
   const offers = seat.shop.map((id,i) => ({id,i})).filter(x => x.id).sort((a,b) => assess(units[b.id])-assess(units[a.id]));
   for (const {id,i} of offers) {
    const unit = units[id], full = deployed(seat).length >= seat.level;
    if (seat.gold < unit.cost+(full?reserve:0) || full && assess(unit) < 2.7) continue;
    if (benchSlot(seat) === undefined && !canBuy(seat,i)) {
     const weak = benched(seat).filter(u => u.star === 1 && !u.gear.length).sort((a,b) => assess(units[a.id])-assess(units[b.id]))[0];
     if (weak && assess(unit) >= assess(units[weak.id])+1.1) sell(match,seat,weak.uid);
    }
    if (buy(match,seat,i)) deploy();
   }
   if (roll+1 === rolls || seat.gold < reserve+5) break;
   reroll(match,seat);
  }
  forgeAI(match,seat);
  equipAI(seat);
 }
 const distance = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
 const neighbors = ({x,y}) => [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([cx,cy]) => cx>=0 && cx<width && cy>=0 && cy<height);
 function battle(left,right,seed,bases,record=false) {
  const rng = {rng:seed || 1}, timeline = [];
  const party = (seat,side) => {
   const pieces = deployed(seat), setup = lineup(seat,pieces);
   return pieces.map(piece => {
    const unit = units[piece.id], inherited = setup.inheritor===piece.uid;
    const stats = combatProfile(seat,piece,bases,setup);
    const x = piece.slot%width, y = Math.floor(piece.slot/width);
    return {...piece,...stats,unit,side,inherited,x:side ? width-1-x : x,y:side ? height-1-y : y,maxHp:stats.hp,
     shield:stats.initialShield,shieldUntil:20,cd:2+Math.floor(rand(rng)*3),stride:0,stun:0,damageDone:0,kills:0,
     strikes:0,guarded:false,survived:false,firstCast:true,firstTarget:null,rally:0,burnUntil:0,burn:0,curse:0,shred:0};
   });
  };
  const actors = [...party(left,0),...party(right,1)];
  let tick = 0, events = [];
  const act = (kind,from,to,extra={}) => {
   if (record) events.push({kind,from:from.uid,to:to.uid,fromX:from.x,fromY:from.y,x:to.x,y:to.y,...extra});
  };
  const snapshot = () => {
   if (record) timeline.push({tick,units:actors.map(({uid,id,star,x,y,hp,maxHp,mana,shield,side,stun,gear,boss,inherited}) => ({uid,id,star,x,y,hp,maxHp,mana,shield,side,stunned:stun>tick,gear,boss:!!boss,inherited})),events});
   events = [];
  };
  const occupied = (x,y) => actors.some(u => u.hp > 0 && u.x === x && u.y === y);
  snapshot();
  for (const u of actors) {
   if (u.shield) act('shield',u,u);
   if (u.mods.flank) {
    const rows = u.side ? [5,4,3] : [0,1,2];
    const cols = Array.from({length:width},(_,x) => x).sort((a,b) => Math.abs(a-u.x)-Math.abs(b-u.x));
    const spot = rows.flatMap(y => cols.map(x => ({x,y}))).find(p => !occupied(p.x,p.y));
    if (spot) { act('blink',u,{...spot,uid:u.uid}); Object.assign(u,spot); }
   } else {
    const rush = Math.min(2,u.mods.rush || 0);
    for (let step=0;step<rush;step++) {
     const y = u.y+(u.side ? 1 : -1);
     if (y < 0 || y >= height || occupied(u.x,y)) break;
     act('dash',u,{uid:u.uid,x:u.x,y}); u.y = y;
    }
   }
  }
  const heal = (u,target,amount) => {
   if (target.hp <= 0) return;
   const healed = target.burnUntil > tick ? amount*(1-target.burn/100) : amount;
   const restored = Math.round(Math.min(target.maxHp-target.hp,healed));
   target.hp += restored;
   if (restored > 3) act('heal',u,target,{amount:restored,style:'heal'});
  };
  const barrier = (source,target,value,duration=22) => {
   target.shield = Math.max(target.shield,Math.round(value));
   target.shieldUntil = Math.max(target.shieldUntil,tick+duration);
   act('shield',source,target,{style:'ward'});
  };
  function fallen(source,target) {
   source.kills++; act('down',source,target);
   for (const ally of actors) {
    if (ally.side === target.side && ally.hp > 0) ally.mana = Math.min(100,ally.mana+(ally.mods.wrath || 0));
   }
  }
  function afflict(source,target,amount) {
   const lost = Math.min(target.hp,amount);
   target.hp -= lost;
   if (target.hp === 0 && target.mods.revive && !target.survived) {
    target.survived = true;
    target.hp = Math.max(1,Math.round(target.maxHp*target.mods.revive/100));
    act('revive',target,target,{style:'gold'});
   }
   if (target.hp === 0) fallen(source,target);
   else if (target.hp <= target.maxHp*.43 && !target.guarded && (target.mods.restore || target.mods.guard)) {
    target.guarded = true;
    heal(target,target,target.maxHp*(target.mods.restore || 0)/100);
    if (target.mods.guard) barrier(target,target,target.maxHp*target.mods.guard/100,38);
   }
   return lost;
  }
  function hit(u,target,power,{kind='physical',pierce=0,crit=false,style='gold',heavy=false,reflect=true}={}) {
   if (target.hp <= 0 || u.hp <= 0) return;
   const penalty = u.curse > tick ? .78 : 1, rally = u.rally > tick ? 1.20 : 1, mods = u.mods;
   const raw = Math.max(0,(kind === 'magic' ? target.resist : target.armor)-target.shred);
   const resist = raw*(1-clamp(pierce+(mods.penetration || 0)/100,0,.88));
   const hunt = target.hp/target.maxHp <= .35 ? (mods.hunter || 0)/100 : 0;
   const focused = u.firstTarget === target.uid ? (mods.focus || 0)/100 : 0;
   const amount = Math.max(1,Math.round(power*penalty*rally*(1+(mods.damage || 0)/100+hunt+focused)*(crit?1.55:1)*100/(100+resist)*(tick>=134?1.4:1)));
   const absorbed = Math.min(target.shield,amount);
   target.shield -= absorbed;
   target.mana = Math.min(100,target.mana+Math.min(15,4+7*amount/target.maxHp));
   target.shred = Math.max(target.shred,mods.shred || 0);
   act('hit',u,target,{amount,absorb:absorbed,critical:crit,style,heavy});
   const lost = afflict(u,target,amount-absorbed);
   u.damageDone += lost+absorbed;
   if (mods.drain) heal(u,u,lost*mods.drain/100);
   if (reflect && target.hp > 0 && target.mods.thorn) {
    const thorn = Math.max(1,Math.round(amount*target.mods.thorn/100));
    act('hit',target,u,{amount:thorn,style:'ward'});
    target.damageDone += afflict(target,u,thorn);
   }
  }
  function cast(u,target,enemies,friends) {
   const mods = u.mods, first = u.firstCast, skill = u.unit.skill, style = ability[skill][2];
   const physical = physicalNp(u.unit);
   const boost = u.unit.power/100*(1+(mods.power || 0)/100);
   const attack = u.attack*boost, magic = u.magic*boost;
   const mainPower = physical ? attack : magic;
   const around = enemies.filter(v => distance(v,target) <= 1);
   const blast = (enemy,factor,pierce=0) => hit(u,enemy,mainPower*factor,{kind:physical?'physical':'magic',pierce,style,heavy:true});
   u.mana = first ? Math.min(75,mods.pulse || 0) : 0;
   u.firstCast = false;
   act('cast',u,target,{style,label:u.unit.npName,id:u.id,side:u.side,...u.unit.choreography});
   if (mods.breakShield) for (const enemy of around) enemy.shield = 0;
   switch (skill) {
    case 'ward':
     for (const ally of [u,...friends.filter(a => a !== u).sort((a,b) => distance(u,a)-distance(u,b)).slice(0,2)]) barrier(u,ally,ally.maxHp*.18+magic*1.1);
     target.stun = Math.max(target.stun,tick+3); hit(u,target,attack*1.3,{heavy:true,style});
     break;
    case 'heal':
     for (const ally of friends.slice().sort((a,b) => a.hp/a.maxHp-b.hp/b.maxHp).slice(0,3)) heal(u,ally,magic*2.25+ally.maxHp*.09);
     hit(u,target,magic*1.32,{kind:'magic',heavy:true,style});
     break;
    case 'rally':
     for (const ally of friends.slice().sort((a,b) => distance(u,a)-distance(u,b)).slice(0,4)) {
      ally.rally = tick+24; ally.mana = Math.min(100,ally.mana+8); act('buff',u,ally,{style});
     }
     hit(u,target,(u.unit.role==='shot'?attack:magic)*1.65,{kind:u.unit.role==='shot'?'physical':'magic',heavy:true,style});
     break;
    case 'blast': for (const enemy of around) blast(enemy,enemy===target ? 3.25 : 1.9); break;
    case 'wave':
     for (const enemy of enemies.filter(v => distance(v,target)<=2).slice(0,5)) blast(enemy,enemy===target ? 3.45 : 1.95);
     break;
    case 'volley':
     for (const enemy of [target,...enemies.filter(a => a !== target).sort((a,b) => distance(a,target)-distance(b,target)).slice(0,2)]) blast(enemy,enemy===target ? 3.4 : 1.75,.12);
     break;
    case 'stun':
     for (const enemy of around) {
      blast(enemy,enemy===target ? 2.65 : 1.7);
      enemy.stun = Math.max(enemy.stun,tick+(enemy===target ? 9 : 5));
     }
     break;
    case 'dispel': target.shield = 0; target.rally = 0; blast(target,3.45,.22); break;
    case 'curse':
     for (const enemy of around) {
      enemy.curse = tick+24; enemy.burnUntil = tick+28; enemy.burn = Math.max(26,enemy.burn);
      blast(enemy,enemy===target ? 2.8 : 1.65);
     }
     break;
    case 'execute': blast(target,target.hp/target.maxHp<.4 ? 5.1 : 3.18,.25); break;
    case 'pierce': blast(target,4.0,.58); break;
    default: blast(target,4.05,.16);
   }
   if (mods.burn) for (const enemy of around) { enemy.burn = Math.max(enemy.burn,mods.burn); enemy.burnUntil = tick+31; }
   if (first && mods.freeze && target.hp > 0) target.stun = Math.max(target.stun,tick+Math.round(mods.freeze*1000/tickMs));
   const chainTargets = enemies.filter(enemy => enemy.hp>0).slice(0,2);
   if (mods.chain) for (const enemy of chainTargets) hit(u,enemy,magic*mods.chain/100,{kind:'magic',style:'arcane'});
   if (mods.echo) {
    const ally = friends.filter(v => v.hp > 0).sort((a,b) => a.hp/a.maxHp-b.hp/b.maxHp)[0];
    if (ally) heal(u,ally,ally.maxHp*mods.echo/100);
   }
  }
  function basic(u,target,enemies) {
   const magical = u.unit.role === 'mage', type = magical ? 'magic' : 'physical';
   const style = magical ? 'arcane' : u.unit.role === 'shot' ? 'arrow' : 'gold';
   const damage = magical ? u.magic : u.attack, critical = rand(rng) < u.crit;
   u.strikes++; u.firstTarget ??= target.uid;
   const technique = u.strikes%4===2 ? u.unit.techniques[Math.floor(u.strikes/4)%u.unit.techniques.length] : null;
   if (technique) {
    const form = technique.form, style = {heal:'heal',ward:'ward',rally:'gold',shred:'void',arcane:'arcane',arrow:'arrow',slash:'gold'}[form];
    act('technique',u,target,{style,label:technique.name,color:technique.color,form});
    if (form==='heal') heal(u,u,u.maxHp*.055+u.magic*.14);
    if (form==='ward') barrier(u,u,u.maxHp*.067+u.magic*.18,13);
    if (form==='rally') u.rally = Math.max(u.rally,tick+8);
    if (form==='shred') target.shred = Math.max(target.shred,7);
    const specialMagic = technique.kind==='magic';
    const base = technique.kind==='support' ? damage*.92 : (specialMagic?u.magic:u.attack)*(1.08+(technique.power-70)/100);
    hit(u,target,base,{kind:technique.kind==='support'?type:specialMagic?'magic':'physical',crit:critical,style,heavy:critical});
   } else {
    act('attack',u,target,{style,critical});
    hit(u,target,damage,{kind:type,crit:critical,style,heavy:critical});
   }
   if (u.mods.cleave) for (const enemy of enemies.filter(enemy => enemy !== target && distance(enemy,target)<=1).slice(0,2)) {
    hit(u,enemy,damage*u.mods.cleave/100,{kind:type,style,reflect:false});
   }
   if (u.mods.flurry && u.strikes%3 === 0) {
    const next = target.hp > 0 ? target : enemies.find(enemy => enemy.hp>0);
    if (next) hit(u,next,damage*u.mods.flurry/100,{kind:type,style:'arrow',reflect:false});
   }
   u.mana = Math.min(100,u.mana+18);
  }
  function nextStep(u,enemies) {
   const queue = [{x:u.x,y:u.y,first:null}], visited = new Set([u.y*width+u.x]);
   for (let index=0;index<queue.length;index++) {
    const spot = queue[index];
    if (spot.first && enemies.some(v => distance(spot,v) <= u.range)) return spot.first;
    for (const [x,y] of neighbors(spot)) {
     const key = y*width+x;
     if (visited.has(key) || occupied(x,y)) continue;
     visited.add(key); queue.push({x,y,first:spot.first || {x,y}});
    }
   }
   return null;
  }
  for (tick=1;tick<=184;tick++) {
   const alive = actors.filter(u => u.hp > 0);
   if (!alive.some(u => u.side===0) || !alive.some(u => u.side===1)) { if (events.length) snapshot(); break; }
   if (tick===134) act('overtime',alive[0],alive[0]);
   for (const u of alive.slice().sort((a,b) => a.cd-b.cd || b.speed-a.speed || (tick%2 ? a.side-b.side : b.side-a.side))) {
    if (u.shieldUntil <= tick) u.shield = 0;
    if (u.hp <= 0 || u.stun > tick) continue;
    const enemies = alive.filter(v => v.side!==u.side && v.hp>0).sort((a,b) => distance(u,a)-distance(u,b) || a.hp/a.maxHp-b.hp/b.maxHp);
    const target = enemies[0];
    if (!target) continue;
    if (distance(u,target) > u.range) {
     if (u.stride <= tick) {
      const step = nextStep(u,enemies);
      if (step) Object.assign(u,step);
      u.stride = tick+(u.range===1?2:3);
     }
     continue;
    }
    if (u.cd > tick) continue;
    const friends = alive.filter(v => v.side===u.side && v.hp>0);
    if (u.mana >= 100) cast(u,target,enemies,friends);
    else basic(u,target,enemies);
    const rage = u.hp/u.maxHp <= .5 ? (u.mods.rage || 0)/100 : 0;
    const speed = u.speed*(1+rage+(u.rally>tick?.18:0));
    u.cd = tick+Math.max(2,Math.round(5.3/speed));
   }
   snapshot();
  }
  const leftAlive = actors.filter(u => u.hp>0 && u.side===0), rightAlive = actors.filter(u => u.hp>0 && u.side===1);
  const remaining = list => list.reduce((sum,u) => sum+u.hp/u.maxHp,0);
  const edge = remaining(leftAlive)-remaining(rightAlive);
  const winner = !leftAlive.length && !rightAlive.length ? -1 : !rightAlive.length ? 0 : !leftAlive.length ? 1 : Math.abs(edge)<.05 ? -1 : edge > 0 ? 0 : 1;
  const stats = actors.map(({id,uid,side,damageDone,kills,hp,maxHp}) => ({id,uid,side,damageDone,kills,hp,maxHp}));
  return {winner,leftAlive:leftAlive.length,rightAlive:rightAlive.length,ticks:tick-1,timeline,stats};
 }
 function practice(round,seat) {
  const boss = bosses[round];
  if (boss) {
   const ids = [boss.id,...boss.escort], slots = [24,23,39,25];
   return {name:boss.name,relics:[],neutral:true,boss,training:1,
    pieces:ids.map((id,i) => ({id,uid:-(seat.i*10+i+1),star:i===0?boss.star:i<=2?(boss.escortRank || 1):1,slot:slots[i],gear:[],boss:i===0?boss:null}))};
  }
  const list = round === 1 ? [601300,600100] : round === 2 ? [601200,501500,300900] :
   round < 13 ? [400100,601300,500200,601700,600100] : [601700,700100,400100,100200,601200,1100300];
  const slots = [24,23,39,25,40,26];
  return {name:round < 3 ? '영기 잔향' : '허수영기 수비대',relics:[],neutral:true,
   training:round===1?.55:round===2?.7:.78+round*.016,
   pieces:list.map((id,i) => ({id,uid:-(seat.i*10+i+1),star:round>=12 && i<3?2:1,slot:slots[i],gear:[]}))};
 }
 function draftReady(match) {
  return match.phase === 'result' && draftRounds.includes(match.round) && !match.drafted.includes(match.round);
 }
 function startDraft(match) {
  if (!draftReady(match) || match.reward) return false;
  const alive = match.seats.filter(seat => seat.hp>0).sort((a,b) => a.hp-b.hp || b.i-a.i);
  const pool = items.slice(), slots = [];
  while (slots.length < alive.length+2) slots.push({key:pool.splice(Math.floor(rand(match)*pool.length),1)[0].key,takenBy:null});
  match.draft = {slots,order:alive.map(seat => seat.i),turn:0,picks:[]};
  match.phase = 'draft';
  return true;
 }
 function draftPick(match,seatIndex,slot) {
  const d = match.draft, offer = d?.slots[slot];
  if (match.phase !== 'draft' || !offer || offer.takenBy !== null || seatIndex !== d.order[d.turn]) return false;
  const seat = match.seats[seatIndex];
  offer.takenBy = seatIndex;
  seat.inventory.push({uid:match.nextUid++,key:offer.key});
  d.picks.push({seat:seatIndex,slot,key:offer.key}); d.turn++;
  finishDraft(match);
  return true;
 }
 function finishDraft(match) {
  if (match.draft.turn === match.draft.order.length) {
   match.drafted.push(match.round);
   match.phase = 'draftResult';
  }
 }
 function draftAI(match,force=false) {
  if (match.phase !== 'draft') return false;
  const seatIndex = match.draft.order[match.draft.turn];
  if (seatIndex === 0 && !force) return false;
  const seat = match.seats[seatIndex];
  const army = deployed(seat).filter(u => u.gear.length < gearLimit);
  const available = match.draft.slots.map((offer,slot) => ({...offer,slot})).filter(offer => offer.takenBy === null);
  const priorities = available.map(offer => ({...offer,score:Math.max(1,...army.map(u => itemScore(u,gear[offer.key])))+rand(match)*1.5}));
  const best = priorities.sort((a,b) => b.score-a.score)[0];
  return draftPick(match,seatIndex,best.slot);
 }
 function eliminate(match,seat) {
  if (seat.rank) return false;
  seat.rank = match.seats.filter(s=>!s.rank).length;
  seat.hp = 0;
  for (const unit of seat.pieces) match.pool[unit.id] += copyCount(unit.star);
  for (const id of seat.shop) if (id) match.pool[id]++;
  seat.shop = [];
  seat.routeWatches = [];
  return true;
 }
 function finishRanks(match,roundEnded=false) {
  const remaining = match.seats.filter(s=>!s.rank);
  if (remaining.length>1 && !(roundEnded && match.round>=lastRound)) return false;
  remaining.sort((a,b)=>b.hp-a.hp || deployed(b).length-deployed(a).length || a.i-b.i).forEach((seat,index)=>{ seat.rank=index+1; });
  return true;
 }
 function settleRanks(match) {
  for (const i of match.pendingEliminations || []) eliminate(match,match.seats[i]);
  delete match.pendingEliminations;
  return finishRanks(match,true);
 }
 function forfeit(match,seat) {
  if (!eliminate(match,seat)) return false;
  seat.forfeited = true;
  if (match.phase==='draft') {
   const index = match.draft.order.indexOf(seat.i);
   if (index>=match.draft.turn) {
    match.draft.order.splice(index,1);
    finishDraft(match);
   }
  }
  return true;
 }
 function start(match,bases,{humans=new Set([0]),records,allowEmpty=false}={}) {
  const player = match.seats[0];
  if (match.phase !== 'prep' || !allowEmpty && !deployed(player).length || match.reward) return false;
  const alive = match.seats.filter(seat => seat.hp>0);
  for (const seat of alive) if (!humans.has(seat.i)) aiPrep(match,seat);
  const league = match.round>=3 && !neutral(match.round);
  const pairs = [];
  if (league) {
   const unpaired = alive.slice();
   while (unpaired.length>1) {
    const a = unpaired.shift(), fresh = unpaired.filter(b => b.i !== a.last), b = pick(match,fresh.length ? fresh : unpaired);
    unpaired.splice(unpaired.indexOf(b),1);
    pairs.push([a,b,false]);
   }
   if (unpaired.length) {
    const a = unpaired[0];
    pairs.push([a,pick(match,alive.filter(other => other !== a)),true]);
   }
  } else for (const seat of alive) pairs.push([seat,practice(match.round,seat),true]);
  const standings = alive.map(seat => ({i:seat.i,hp:seat.hp})), snapshots = new Map(alive.map(seat => [seat.i,structuredClone(seat)]));
  const roundWins = new Set();
  let result, combatTicks=0;
  for (const [a,b,ghost] of pairs) {
   const seed = Math.floor(rand(match)*4294967295)+1;
   const aArmy = snapshots.get(a.i), bArmy = b.neutral ? b : snapshots.get(b.i);
   const outcome = battle(aArmy,bArmy,seed,bases);
   const fight = {a:aArmy,b:bArmy,seed,ghost:ghost && league,standings};
   combatTicks = Math.max(combatTicks,outcome.ticks);
   if (a===player) match.fight = fight;
   if (records?.[a.i]) records[a.i].fight = {...fight,side:0};
   if (!ghost && records?.[b.i]) records[b.i].fight = {...fight,side:1};
   const roundDamage = survivors => league ? 2+Math.floor(match.round*.58)+survivors*2 : 2+Math.floor(match.round*.17)+survivors;
   const settle = (seat,win,loss,survivors,foe) => {
    const damage = loss ? roundDamage(survivors) : win ? 0 : Math.max(1,Math.floor(roundDamage(0)/2));
    seat.hp = Math.max(0,seat.hp-damage);
    seat.last = league ? foe.i : seat.last;
    const interest = Math.min(5,Math.floor(seat.gold/10));
    if (league) seat.streak = win ? Math.max(0,seat.streak)+1 : loss ? Math.min(0,seat.streak)-1 : 0;
    const streak = [2,3,5,7].filter(n => Math.abs(seat.streak)>=n).length;
    const support = seat.streak<=-3 ? 1 : 0;
    const base = 7+(match.round>=9?1:0)+(neutral(match.round)&&win?2:0);
    const bonus = league && win ? 1 : 0, income = base+interest+streak+bonus+support;
    if (win) roundWins.add(seat.i);
    if (seat.hp>0) seat.gold += income;
    const record = {round:match.round,foe:foe.name,win,loss,damage,income,interest,streak,base,bonus,support,streakLength:seat.streak,remaining:seat.hp};
    const stats = records ? records[seat.i] : seat===player ? match : null;
    if (!stats) return;
    if (win) stats.wins++; else if (loss) stats.losses++; else stats.draws++;
    if (records) stats.history.push(record); else result = record;
   };
   settle(a,outcome.winner===0,outcome.winner===1,outcome.rightAlive,b);
   if (!ghost) settle(b,outcome.winner===1,outcome.winner===0,outcome.leftAlive,a);
  }
  match.pendingEliminations = alive.filter(seat => seat.hp===0)
   .sort((a,b) => standings.find(s => s.i===a.i).hp-standings.find(s => s.i===b.i).hp || b.i-a.i).map(seat=>seat.i);
  if (!records) settleRanks(match);
  const survivors = alive.filter(seat => seat.hp>0);
  if (survivors.length>1 && match.round<lastRound && neutral(match.round) && match.round>=2 && !draftRounds.includes(match.round)) {
   for (const seat of survivors) {
    const available = Object.keys(relics).filter(key => !seat.relics.includes(key)), options = [];
    while (available.length && options.length<3) options.push(available.splice(Math.floor(rand(match)*available.length),1)[0]);
    if (!options.length || seat.rank) continue;
    if (records?.[seat.i] && humans.has(seat.i)) records[seat.i].reward = options;
    else if (!records && seat===player) match.reward = options;
    else seat.relics.push(options[0]);
   }
  }
  for (const seat of alive) {
   const loot = dropMaterials(match,seat,roundWins.has(seat.i));
   if (records?.[seat.i]) records[seat.i].history.at(-1).loot = loot;
   else if (!records && seat===player) result.loot = loot;
  }
  if (!records) match.history.push(result);
  match.combatTicks = combatTicks;
  match.phase = 'combat';
  return true;
 }
 function complete(match) {
  if (match.phase !== 'combat') return false;
  match.phase = match.seats[0].rank ? 'finish' : 'result';
  if (match.phase==='finish') match.seats[0].routeWatches = [];
  return true;
 }
 function advance(match) {
  if (!['result','draftResult'].includes(match.phase) || match.reward || draftReady(match)) return false;
  match.round++; match.fight = null; match.draft = null; match.phase = 'prep';
  for (const seat of match.seats.filter(s => s.hp>0)) {
   xp(seat,2);
   if (!seat.locked) refresh(match,seat);
   seat.locked = false;
  }
  return true;
 }
 function claim(match,key) {
  if (match.phase !== 'result' || !match.reward?.includes(key)) return false;
  match.seats[0].relics.push(key); match.reward = null;
  return true;
 }
 return {width,height,boardSize,benchSize,gearLimit,lastRound,maxLevel,difficulties,tickMs,odds,costs,supply:copies,traits,relics,gear,items,materials,bosses,describe,roleNames,roster,units,ability,
  create,migrate,at,move,buy,sell,value,canBuy,reroll,purchaseXp,equip,unequip,setFocus,chooseFocus,autoDeploy,deployed,benched,traitCounts,traitRank,teamMods,stage,neutral,
  profile,battlePower,battle,start,complete,advance,claim,practice,draftRounds,draftReady,startDraft,draftPick,draftAI,aiPrep,forfeit,finishRanks,settleRanks,placementReward,
  needed,canCraft,craft,craftAndEquip,gearChanges,gearRecommendations,recommend,oathStatus,nominate};
}
const FateChessRules = typeof module === 'object' && module.exports ? null :
 createFateChessRules(createFateChessContent(CATALOG_DATA,FATE_CHESS_LORE,RPG_KITS,catalogEntry => hierarchyProfile(catalogEntry).stars));
if (typeof module === 'object' && module.exports) module.exports = createFateChessRules;
