{
const $ = i => document.getElementById(i);
const store = { get(k){ try { return localStorage.getItem(k) || '' } catch { return '' } }, set(k,v){ try { localStorage.setItem(k,v) } catch {} } };

/* ---- Room ---- */
const shirts = ['#1c6e78','#f4bf4f','#c8603f','#4b8f7c','#fffefa'], hair = ['#3a2a20','#12343b','#7a4c28','#241b18','#a8743a'], skin = ['#c98f66','#8a5a3c','#e8b98f','#6b432c','#d9a27a'];
$('kids').innerHTML = [0,1,2,3,4].map(i => { const x = 70 + i*110, s = shirts[i], k = skin[i], hr = hair[i];
  return `<g transform="translate(${x} 0)"><path d="M-37 372q0-62 37-62t37 62z" fill="${s}"/><path d="M8 311q29 6 29 61H18q4-40-10-61z" fill="#12343b" opacity=".16"/><rect x="-8" y="296" width="16" height="20" fill="${k}"/><circle cy="280" r="25" fill="${k}"/><path d="M-27 284q-3-34 27-34t27 34q0 14-8 19H-19q-8-5-8-19z" fill="${hr}"/>${i%2?`<circle cx="0" cy="247" r="10" fill="${hr}"/>`:''}<rect x="-48" y="362" width="96" height="12" rx="3" fill="#e9d3a2"/><path d="M-40 374h7v26h-7zM33 374h7v26h-7z" fill="#5d6d6c"/></g>` }).join('');
let r = 7; const rnd = () => (r = r*16807 % 2147483647) / 2147483647;
$('breath').innerHTML = Array.from({length:30}, (_, i) => `<circle cx="${40+rnd()*620|0}" cy="${50+rnd()*240|0}" r="${12+rnd()*24|0}" fill="${i%5?'#1c6e78':'#c98a1a'}" fill-opacity=".34" style="--x:${rnd()*70-35|0}px;--y:${rnd()*60-30|0}px;animation-delay:-${rnd()*9|0}s"/>`).join('');
const VOL = 226535, GEN = 25*.0043; // litres; CO2 litres per second for 25 children
const room = () => {
  const w = $('win').ariaPressed === 'true', p = $('pur').ariaPressed === 'true', fresh = 1.5 + (w ? 2.5 : 0), ach = fresh + (p ? 3.5 : 0);
  const c = Math.round((420 + GEN/(VOL*fresh/3600)*1e6)/10)*10;
  $('co2').textContent = $('svgco2').textContent = c.toLocaleString('en-US'); $('ach').textContent = ach.toFixed(1);
  const n = Math.round(30*1.5/ach); [...$('breath').children].forEach((e,i) => e.style.opacity = i < n ? 1 : 0);
  $('sash').style.transform = w ? 'translateY(-70px)' : ''; $('flow').style.opacity = p ? 1 : 0; $('led').setAttribute('fill', p ? '#2e9c6a' : '#b9c9c8');
  $('say').textContent = w && p ? 'Both together clear the room fastest. Fresh air and filtered air add up.' : w ? 'Fresh air brings CO2 down. Good, but still short of the goal of 5, and you can’t open up on a smoky day.' : p ? 'The air purifier clears germs and smoke and meets the goal of 5. The CO2 number stays high because filters trap particles, not gases. The air is cleaner even though the number hasn’t moved.' : 'Door shut, window shut. Each circle is breath the whole class is sharing. Try the switches.';
};
for (const id of ['win','pur']) $(id).onclick = e => { const b = e.currentTarget; b.ariaPressed = b.ariaPressed !== 'true'; room() };
room();

/* ---- Email ---- */
const MAIL = {
  ask: v => [`What’s our indoor air quality plan?`, `Hi ${v.to},\n\nDoes ${v.place} have an indoor air quality management plan? If so, could you share it with me?\n\nI’d especially like to know whether anyone has measured fresh air in the rooms people use most (a CO2 monitor is the usual way), and whether any of them have portable air purifiers.\n\nIf there isn’t a plan yet, the Center for Green Schools has a free toolkit for writing one. I’m happy to help.\n\nThank you,\n${v.me}`],
  results: v => [`Can we see our school’s ventilation inspection?`, `Hi ${v.to},\n\nCalifornia’s CalSHAPE program paid for heating and ventilation inspections at thousands of public schools. Was ${v.school} one of them?\n\nIf so, could you share:\n1. The inspection results, including whether classrooms get enough fresh air.\n2. Any CO2 readings from classroom monitors installed through the program.\n3. What’s been fixed since, and what’s still planned.\n\nIf the results aren’t ready yet, when do you expect them?\n\nThank you,\n${v.me}`],
  pilot: v => [`A small clean-air trial in ${v.rm}`, `Hi ${v.to},\n\nCould we run a small clean-air trial in ${v.rm} at ${v.place}?\n\nIt has three steps:\n1. Put a CO2 monitor in the room for 2 to 4 weeks. It’s a phone-sized gadget that shows how much breathed-out air is in the room.\n2. If readings often top 800, a common target for good fresh air, bring in more fresh air and add a portable air purifier with a HEPA filter. There’s no construction.\n3. Share the results with you, so you can decide what’s worth doing next.\n\nThe equipment to start costs about $200 to $350. That could come from your existing budget or from an outside funder, such as a parent group or local sponsor. I don’t want cost to be what stops us, so if money is tight, let’s talk about options.\n\nCould we take ten minutes this week to talk about it?\n\nThank you,\n${v.me}`],
  host: v => [`Hosting a community talk on indoor air`, `Hi ${v.to},\n\nWould ${v.place} be open to hosting a free community talk called Shared Air Check?\n\nIt covers why the air in shared rooms matters for health and learning, what actually works to clean it, and one small project people can start. It’s nonpartisan, and nothing is for sale.\n\nThe talk runs about 25 minutes, plus time for questions. We’d need a room with a screen. Do you have an evening or weekend slot in the next couple of months?\n\nThank you,\n${v.me}`] };
const mail = () => { const v = { to: $('to').value.trim() || 'there', place: $('place').value.trim() || 'our building', school: $('place').value.trim() || 'our school', me: $('me').value.trim() || '(your name)', rm: $('rm').value.trim() || 'one room' };
  $('calrow').hidden = !$('act-results').checked;
  const [s,b] = MAIL[document.querySelector('[name=act]:checked').value](v); $('msub').textContent = s; $('mbody').textContent = b };
$('next').addEventListener('input', mail); mail();
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('msub').textContent + '\n\n' + $('mbody').textContent); $('cp').textContent = 'Copied. Paste it into your email and send it.' } catch { getSelection().selectAllChildren($('mbody')); $('cp').textContent = 'Text selected. Press Ctrl+C or Cmd+C to copy.' } };

/* ---- Deck ---- */
const T = $('track'), N = SLIDES.length; let cur = 0;
T.innerHTML = SLIDES.map(([c,h,f],i) => `<div class="cell"><section class="s ${c}" aria-label="Slide ${i+1} of ${N}">${h}${f?`<div class="ft">${f}</div>`:''}<div class="no">${i+1}</div></section></div>`).join('');
const show = () => { $('cnt').textContent = `${cur+1} / ${N}`; $('notes').replaceChildren(...NOTES[cur].replace('{name}', $('pname').value.trim() || '(your name)').split('\n').map(t => Object.assign(document.createElement('p'), {textContent:t}))); $('notes').scrollTop = 0 };
const go = (i, how='instant') => { cur = Math.max(0, Math.min(N-1, i)); T.scrollTo({left: cur*T.clientWidth, behavior: how}); show() };
T.addEventListener('scroll', () => { const i = Math.round(T.scrollLeft/T.clientWidth); if (i !== cur && i < N && !$('deck').hidden) { cur = i; show() } });
const keep = new ResizeObserver(() => { if (T.clientWidth) T.scrollLeft = cur*T.clientWidth }); keep.observe(T);
$('prev').onclick = () => go(cur-1); $('nxt').onclick = () => go(cur+1);
const flip = (b, p) => { $(p).hidden = !$(p).hidden; $(b).ariaPressed = !$(p).hidden };
$('bnotes').onclick = () => flip('bnotes','notes'); $('bset').onclick = () => flip('bset','setup');
const full = () => document.fullscreenElement ? document.exitFullscreen() : $('deck').requestFullscreen?.().catch(() => {}); $('full').onclick = full;
const who = () => { $('who').textContent = [$('pname').value, $('pvenue').value, $('pdate').value].map(s => s.trim()).filter(Boolean).join(' · '); show() };
for (const k of ['pname','pvenue','pdate']) { $(k).value = store.get('sac-'+k); $(k).addEventListener('input', () => { store.set('sac-'+k, $(k).value); who() }) }
who();
let at = 0, ran = 0, tick; const face = () => { const s = Math.floor((ran + (at ? Date.now()-at : 0))/1000); $('clock').textContent = `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}` };
$('clock').onclick = () => { if (at) { ran += Date.now()-at; at = 0; clearInterval(tick) } else { at = Date.now(); tick = setInterval(face, 500) } face() };
$('clock').ondblclick = () => { clearInterval(tick); at = ran = 0; $('clock').textContent = 'Start timer' };
addEventListener('keydown', e => { if ($('deck').hidden || e.target.matches('input') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
  if (k === ' ' && e.target.matches('button,a')) return;
  if (['ArrowRight','PageDown',' '].includes(k)) go(cur+1); else if (['ArrowLeft','PageUp'].includes(k)) go(cur-1); else if (k === 'Home') go(0); else if (k === 'End') go(N-1); else if (k === 'n' || k === 'N') $('bnotes').click(); else if (k === 'f' || k === 'F') full(); else return; e.preventDefault() });
let homeY = 0;
const route = () => { const on = location.hash === '#present'; if (on && $('deck').hidden) homeY = scrollY; $('deck').hidden = !on; $('home').hidden = on;
  if (on) { go(cur); T.focus() } else { if (document.fullscreenElement) document.exitFullscreen(); const el = location.hash.length > 1 && $(location.hash.slice(1)); el ? el.scrollIntoView() : scrollTo(0, homeY) } };
addEventListener('hashchange', route); if (location.hash === '#present') route();
}
