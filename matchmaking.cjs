const {randomBytes,randomInt} = require('node:crypto');

function createMatchmaking(rules,bases,{clock=Date.now,queueMs=14000,firstPrepMs=120000,prepMs=60000,resultMs=15000,pickMs=12000,disconnectMs=30000}={}) {
 const sessions = new Map(), rooms = new Set(), queue = [];
 const online = session => !!session && !session.left && clock()-session.seenAt<disconnectMs;

 function join(name) {
  if (sessions.size>=240 || rooms.size>=30) throw Error('현재 대기열이 가득 찼습니다.');
  const key = randomBytes(24).toString('base64url');
  const label = String(name || '').normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu,'').trim().slice(0,16);
  const now = clock();
  const session = {key,name:label || '칼데아 분견대 '+randomInt(100,1000),seenAt:now,joinedAt:now,actionTime:now,actionBudget:8,left:false};
  queue.push(session);
  sessions.set(key,session);
  tick();
  return key;
 }
 function roomFor(joined,now) {
  const match = rules.create(randomInt(1,2**32),'expert');
  const records = {}, participants = new Map();
  const room = {id:randomBytes(16).toString('hex'),match,records,participants,ready:new Set(),until:now+firstPrepMs,rev:0,last:now};
  for (const [i,session] of joined.entries()) {
   session.room = room; session.i = i;
   const seat = match.seats[i];
   seat.name = session.name; seat.human = true; seat.focus = ''; seat.training = 1;
   records[i] = {history:[],reward:null,fight:null,wins:0,losses:0,draws:0};
   participants.set(i,session);
  }
  for (const seat of match.seats.slice(joined.length)) seat.bot = true;
  rooms.add(room);
 }
 function queueTime(now) {
  while (queue.length) {
   if (!online(queue[0])) { sessions.delete(queue.shift().key); continue; }
   if (queue.length<8 && now-queue[0].joinedAt<queueMs) break;
   const joined = queue.splice(0,8).filter(online);
   if (joined.length) roomFor(joined,now);
  }
 }
 const aliveHumans = room => new Set(room.match.seats.filter(s => s.hp>0 && !s.rank && online(room.participants.get(s.i))).map(s => s.i));
 const allReady = (room,humans) => humans.size>0 && [...humans].every(i => room.ready.has(i));
 const pickTime = (room,humans) => room.match.phase==='draftResult' ? resultMs : humans.has(room.match.draft.order[room.match.draft.turn]) ? pickMs : 700;

 function resultFor(session) {
  const {room,i} = session;
  const seat = room?.match.seats[i];
  if (!seat?.rank) return null;
  return {id:'online_'+room.id+'_'+i,rank:seat.rank,forfeited:!!seat.forfeited,
   sq:seat.forfeited?5:rules.placementReward(seat.rank)};
 }
 function withdraw(session,now) {
  if (session.left) return;
  session.left = true;
  const {room,i} = session;
  if (!room) {
   const index = queue.indexOf(session);
   if (index>=0) queue.splice(index,1);
   sessions.delete(session.key);
   return;
  }
  const {match} = room;
  const picking = match.phase==='draft' && match.draft.order[match.draft.turn]===i;
  if (rules.forfeit(match,match.seats[i])) {
   room.ready.delete(i);
   room.records[i].reward = null;
   if (match.phase!=='combat' && rules.finishRanks(match)) {
    match.phase = 'finish';
    room.until = now+resultMs;
   } else if (picking) room.until = now+pickTime(room,aliveHumans(room));
  }
  room.rev++;
 }

 function transition(room,now,humans) {
  const {match,records} = room;
  const due = now>=room.until;
  if (match.phase==='finish') return false;
  if (match.phase==='prep' && (due || allReady(room,humans))) {
   for (const i of humans) {
    const seat = match.seats[i];
    if (!rules.deployed(seat).length && rules.benched(seat).length) rules.autoDeploy(seat,bases);
   }
   rules.start(match,bases,{humans,records,allowEmpty:true});
   room.ready.clear();
   room.until = now+Math.max(5400,Math.min(23500,match.combatTicks*rules.tickMs+1700));
   return true;
  }
  const fightingHumans = () => new Set([...room.participants].filter(([i,session])=>!match.seats[i].rank && online(session)).map(([i])=>i));
  if (match.phase==='combat' && (due || allReady(room,fightingHumans()))) {
   match.phase = rules.settleRanks(match) ? 'finish' : 'result';
   for (const seat of match.seats) if (seat.rank) seat.routeWatches = [];
   room.ready.clear(); room.until = now+resultMs;
   return true;
  }
  if (['result','draftResult'].includes(match.phase) && (due || allReady(room,humans))) {
   for (const [i,record] of Object.entries(records)) if (record.reward) {
    if (match.seats[i].hp>0) match.seats[i].relics.push(record.reward[0]);
    record.reward = null;
   }
   if (rules.startDraft(match)) {
    room.until = now+(humans.has(match.draft.order[0])?pickMs:700);
   } else {
    rules.advance(match);
    room.until = now+prepMs;
   }
   room.ready.clear();
   return true;
  }
  if (match.phase==='draft' && due && rules.draftAI(match,true)) {
   room.until = now+pickTime(room,humans);
   return true;
  }
  return false;
 }
 function tick(now=clock()) {
  queueTime(now);
  for (const room of rooms) {
   const expired = [...room.participants.values()].filter(session=>!session.left && !online(session));
   for (const session of expired.sort((a,b)=>a.seenAt-b.seenAt || a.i-b.i)) withdraw(session,now);
   const sessionsOnline = [...room.participants.values()].some(online);
   if (sessionsOnline) room.last = now;
   if (now-room.last>180000 || room.match.phase==='finish' && now-room.until>360000) {
    rooms.delete(room);
    for (const session of room.participants.values()) sessions.delete(session.key);
    continue;
   }
   if (transition(room,now,aliveHumans(room))) room.rev++;
  }
 }
 function view(key) {
  const session = sessions.get(key);
  if (!session) return null;
  const now = clock();
  tick(now);
  if (!sessions.has(key)) return null;
  if (session.left) return {status:'ended',time:now,result:resultFor(session)};
  session.seenAt = now;
  if (!session.room) return {status:'queue',humans:Math.min(8,queue.length),until:(queue[0]?.joinedAt ?? now)+queueMs,time:now};
  const room = session.room, {match,records,ready} = room, own = session.i, rec = records[own];
  const remap = i => (i-own+8)%8;
  const exposed = s => s.i===own || s.neutral ? {...s,i:s.neutral?s.i:remap(s.i)} :
   {...s,i:remap(s.i),shop:[],gold:0,routeWatches:[]};
  const {rng,nextUid,pool,seats,draft,fight,pendingEliminations,...shared} = match;
  const draftView = draft && {
   ...draft,order:draft.order.map(remap),
   slots:draft.slots.map(slot => ({...slot,takenBy:slot.takenBy===null?null:remap(slot.takenBy)})),
   picks:draft.picks.map(row => ({...row,seat:remap(row.seat)})),
  };
  const fightView = rec.fight && {
   ...rec.fight,a:exposed(rec.fight.a),b:exposed(rec.fight.b),
   standings:rec.fight.standings.map(s => ({...s,i:remap(s.i)})),
  };
  return {status:'match',time:now,until:room.until,revision:room.rev,ready:ready.has(own),result:resultFor(session),
   humans:[...room.participants.values()].filter(online).length,
   match:{...shared,...rec,fight:fightView,draft:draftView,pool:Object.fromEntries(Object.entries(pool).map(([id,n])=>[id,Number(n>0)])),
    seats:[...seats.slice(own),...seats.slice(0,own)].map(exposed),
    phase:seats[own].rank ? 'finish' : match.phase}};
 }
 function act(key,command) {
  const session = sessions.get(key);
  if (!session?.room || session.left) return false;
  const now = clock(), room = session.room, {match,records} = room, i = session.i, s = match.seats[i];
  tick(now);
  if (session.left || s.rank || command.round!==match.round || command.phase!==match.phase) return false;
  session.seenAt = now;
  session.actionBudget = Math.min(8,session.actionBudget+Math.max(0,now-session.actionTime)/85);
  session.actionTime = now;
  if (session.actionBudget<1) return false;
  session.actionBudget--;
  const {type,id,item,slot,key:target,replace} = command;
  if ((['craft','quick-craft'].includes(type) && !Object.hasOwn(rules.gear,target)) ||
      (type==='focus' && target!=='' && !Object.hasOwn(rules.traits,target)) ||
      (['buy','draft'].includes(type) && !Number.isInteger(slot))) return false;
  let changed = false;
  if (type==='ready') {
   const allowed = match.phase==='prep' && rules.deployed(s).length || ['result','draftResult','combat'].includes(match.phase) && !records[i].reward;
   if (allowed) { room.ready.add(i); changed = true; }
  } else if (type==='draft' && rules.draftPick(match,i,slot)) {
   room.until = now+pickTime(room,aliveHumans(room));
   changed = true;
  } else if (type==='reward' && match.phase==='result' && records[i].reward?.includes(target)) {
   s.relics.push(target); records[i].reward = null; changed = true;
  } else if ((type==='craft' || type==='quick-craft') && !room.ready.has(i)) {
   changed = type==='craft' ? !!rules.craft(match,s,target) : !!rules.craftAndEquip(match,target,bases,s);
  } else if (match.phase==='prep' && !room.ready.has(i)) {
   switch(type) {
    case 'buy': changed = !!rules.buy(match,s,slot); break;
    case 'sell': changed = rules.sell(match,s,id); break;
    case 'move': changed = rules.move(s,id,slot); break;
    case 'auto': changed = rules.autoDeploy(s,bases); break;
    case 'roll': changed = rules.reroll(match,s); break;
    case 'xp': changed = rules.purchaseXp(s); break;
    case 'lock': s.locked = !s.locked; changed = true; break;
    case 'nominate': changed = rules.nominate(s,id); break;
    case 'focus': changed = rules.chooseFocus(match,s,target); break;
    case 'equip': changed = rules.equip(s,id,item,replace ?? null); break;
    case 'unequip': changed = rules.unequip(s,id,item); break;
    case 'route': {
     if (!Object.hasOwn(rules.traits,target)) break;
     const tracked = s.routeWatches || [];
     s.routeWatches = tracked.includes(target) ? tracked.filter(key=>key!==target) : [...tracked,target];
     changed = true; break;
    }
   }
  }
  if (changed) { room.rev++; tick(now); }
  return changed;
 }
 function leave(key) {
  const session = sessions.get(key);
  if (!session) return {accepted:false,result:null};
  const now = clock();
  withdraw(session,now);
  tick(now);
  return {accepted:true,result:resultFor(session)};
 }
 function participation() {
  let players = 0;
  for (const room of rooms) players += aliveHumans(room).size;
  return {players,queued:queue.filter(online).length};
 }
 return {join,view,act,leave,tick,participation};
}

module.exports = createMatchmaking;
