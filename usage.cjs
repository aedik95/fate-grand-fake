const {createHash} = require('node:crypto');

const prefix = 'FGF_USAGE_V1 ';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const validModes = new Set(['','tutorial','single','online']);
const modePriority = {tutorial:1,single:2,online:3};
const dayInKorea = timestamp => new Date(timestamp+9*3600000).toISOString().slice(0,10);
const lifetime = 80000;

function createUsage({write=()=>{},clock=Date.now}={}) {
 const tabs = new Map(), seen = new Set();
 let seenDay = dayInKorea(clock()), lastSnapshot = -Infinity, lastActivity = false;
 function log(type,attributes={}) {
  write(prefix+JSON.stringify({type,at:clock(),...attributes}));
 }
 function record({browser,tab,mode,sequence}={}) {
  if (typeof browser!=='string' || typeof tab!=='string' || !uuid.test(browser) || !uuid.test(tab) ||
      !validModes.has(mode) || !Number.isSafeInteger(sequence) || sequence<1) return false;
  const now = clock(), id = tab.toLowerCase(), previous = tabs.get(id);
  if ((previous && sequence<=previous.sequence) || (!previous && tabs.size>=4096)) return true;
  const key = createHash('sha256').update('fgf-browser-v1:'+browser.toLowerCase()).digest('hex').slice(0,32);
  tabs.set(id,{key,mode,sequence,until:now+lifetime});
  const today = dayInKorea(now);
  if (seenDay!==today) { seenDay=today; seen.clear(); }
  if (mode && !seen.has(key) && seen.size<60000) {
   seen.add(key); log('play',{key,day:today});
  }
  return true;
 }
 function sample({players,queued}) {
  const now = clock();
  if (now-lastSnapshot<15000) return;
  lastSnapshot = now;
  const browsers = new Map();
  for (const [tab,session] of tabs) {
   if (session.until<=now) { tabs.delete(tab); continue; }
   const active = browsers.get(session.key);
   if (session.mode && (!active || modePriority[active]<modePriority[session.mode])) browsers.set(session.key,session.mode);
  }
  const byMode = {tutorial:0,single:0,online:0};
  for (const mode of browsers.values()) byMode[mode]++;
  const active = !!(browsers.size || players || queued);
  if (active || lastActivity) log('live',{web:browsers.size,byMode,players,queued});
  lastActivity = active;
 }
 log('boot');
 return {record,sample};
}

module.exports = {createUsage,prefix};
