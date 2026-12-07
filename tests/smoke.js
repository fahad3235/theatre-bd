// theatre-bd smoke test — raw CDP over file:// (headless_shell).
// Usage: node tests/smoke.js [width] [height]
// Writes tests/smoke-<WxH>.png and prints PASS/FAIL lines + console errors.
const { execFile } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const W = parseInt(process.argv[2] || '1280', 10);
const H = parseInt(process.argv[3] || '900', 10);
const CHROME = process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell';
const PAGE = 'file:///home/hatch/workspace/muse-project-factory/builds/theatre-bd/index.html';
const PORT = 9333 + (W === 390 ? 1 : 0);

function get(p) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
      let d = ''; r.on('data', c => d += c); r.on('end', () => res(d));
    }).on('error', rej);
  });
}
function wsConnect(url) {
  // Minimal WebSocket client (no deps) for CDP.
  const crypto = require('crypto');
  const net = require('net');
  const u = new URL(url);
  const key = crypto.randomBytes(16).toString('base64');
  return new Promise((resolve, reject) => {
    const sock = net.connect(u.port, u.hostname, () => {
      sock.write(`GET ${u.pathname} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`);
    });
    let buf = Buffer.alloc(0), hs = false, id = 0;
    const pending = new Map();
    const events = [];
    function send(method, params) {
      return new Promise((res2, rej2) => {
        const mid = ++id;
        pending.set(mid, { res: res2, rej: rej2 });
        const payload = Buffer.from(JSON.stringify({ id: mid, method, params: params || {} }));
        const mask = crypto.randomBytes(4);
        let header;
        if (payload.length < 126) header = Buffer.from([0x81, 0x80 | payload.length]);
        else if (payload.length < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 0xFE; header.writeUInt16BE(payload.length, 2); }
        else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 0xFF; header.writeBigUInt64BE(BigInt(payload.length), 2); }
        const masked = Buffer.from(payload);
        for (let i = 0; i < masked.length; i++) masked[i] ^= mask[i % 4];
        sock.write(Buffer.concat([header, mask, masked]));
      });
    }
    function parseFrames() {
      while (true) {
        if (buf.length < 2) return;
        const fin = buf[0] & 0x80, op = buf[0] & 0x0f;
        let len = buf[1] & 0x7f, off = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (buf.length < off + len) return;
        const payload = buf.slice(off, off + len);
        buf = buf.slice(off + len);
        if (op === 1) {
          try {
            const msg = JSON.parse(payload.toString());
            if (msg.id && pending.has(msg.id)) { pending.get(msg.id).res(msg); pending.delete(msg.id); }
            else if (msg.method) events.push(msg);
          } catch (e) { /* ignore */ }
        }
      }
    }
    sock.on('data', d => {
      buf = Buffer.concat([buf, d]);
      if (!hs) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx === -1) return;
        buf = buf.slice(idx + 4); hs = true;
        resolve({ send, events, close: () => sock.destroy() });
      } else parseFrames();
    });
    sock.on('error', reject);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const chrome = execFile(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--remote-debugging-port=${PORT}`, '--window-size=' + W + ',' + H, 'about:blank'
  ], () => {});
  let fails = 0;
  const fail = m => { fails++; console.log('FAIL - ' + m); };
  const ok = m => console.log('ok - ' + m);
  try {
    let targets = null;
    for (let i = 0; i < 30; i++) { await sleep(500); try { targets = JSON.parse(await get('/json')); break; } catch (e) {} }
    if (!targets) throw new Error('chrome did not start');
    const page = targets.find(t => t.type === 'page');
    const ws = await wsConnect(page.webSocketDebuggerUrl);
    await ws.send('Page.enable');
    await ws.send('Runtime.enable');
    await ws.send('Log.enable');
    await ws.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W <= 500 });
    await ws.send('Page.navigate', { url: PAGE });
    await sleep(2500);

    const evalJs = async expr => {
      const r = await ws.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text));
      return r.result && r.result.result ? r.result.result.value : undefined;
    };

    // 1. No console errors / failed requests
    const errs = ws.events.filter(e => (e.method === 'Log.entryAdded' && e.params.entry.level === 'error') ||
      (e.method === 'Runtime.exceptionThrown'));
    if (errs.length) fail('console errors: ' + JSON.stringify(errs.slice(0, 3)));
    else ok('no console errors / exceptions');

    // 2. App mounted: 10 troupes, 12 plays, 6 venues, 12 timeline, 8 glossary, 4 visit
    const troupes = await evalJs(`document.querySelectorAll('#troupes-list .work-card').length`);
    if (troupes !== 10) fail('expected 10 troupe cards, got ' + troupes);
    else ok('10 troupe cards rendered');
    const plays = await evalJs(`document.querySelectorAll('#plays-list .work-card').length`);
    if (plays !== 12) fail('expected 12 play cards, got ' + plays);
    else ok('12 play cards rendered');
    const venues = await evalJs(`document.querySelectorAll('#venues-list .work-card').length`);
    if (venues !== 6) fail('expected 6 venue cards, got ' + venues);
    else ok('6 venue cards rendered');
    const tl = await evalJs(`document.querySelectorAll('#timeline-list li').length`);
    if (tl !== 12) fail('expected 12 timeline items, got ' + tl);
    else ok('12 timeline items rendered');
    const gloss = await evalJs(`document.querySelectorAll('#glossary-list details').length`);
    if (gloss !== 8) fail('expected 8 glossary entries, got ' + gloss);
    else ok('8 glossary entries rendered');
    const visit = await evalJs(`document.querySelectorAll('#visit-list li').length`);
    if (visit !== 4) fail('expected 4 visit items, got ' + visit);
    else ok('4 visit items rendered');
    const first = await evalJs(`document.querySelector('#troupes-list .work-card').textContent`);
    if (!/Drama Circle/.test(first) || !/1956/.test(first)) fail('first troupe card should be Drama Circle 1956: ' + first.slice(0, 120));
    else ok('first troupe card is Drama Circle (1956)');
    const venue1 = await evalJs(`document.querySelector('#venues-list .work-card').textContent`);
    if (!/750/.test(venue1)) fail('first venue card should show 750 seats: ' + venue1.slice(0, 120));
    else ok('National Theatre shows 750 seats');

    // 3. Troupe search: "prachyanat" narrows to 1 card
    await evalJs(`document.getElementById('troupe-search').value='prachyanat'; document.getElementById('troupe-search').dispatchEvent(new Event('input', {bubbles:true})); 'x'`);
    await sleep(300);
    const cc = await evalJs(`document.querySelectorAll('#troupes-list .work-card').length`);
    if (cc !== 1) fail('search prachyanat should show 1 card, got ' + cc);
    else ok('search "prachyanat" -> 1 card');
    await evalJs(`document.getElementById('troupe-search').value=''; document.getElementById('troupe-search').dispatchEvent(new Event('input', {bubbles:true})); 'x'`);
    await sleep(300);
    const cc2 = await evalJs(`document.querySelectorAll('#troupes-list .work-card').length`);
    if (cc2 !== 10) fail('clearing search should restore 10 cards, got ' + cc2);
    else ok('clearing search restores 10 cards');

    // 4. Era chip: post71 shows 5 troupes
    await evalJs(`document.querySelector('[data-era="post71"]').click(); 'x'`);
    await sleep(300);
    const er = await evalJs(`document.querySelectorAll('#troupes-list .work-card').length`);
    if (er !== 5) fail('post71 chip should show 5 cards, got ' + er);
    else ok('era chip post71 -> 5 cards');
    await evalJs(`document.querySelector('[data-era="all"]').click(); 'x'`);
    await sleep(300);

    // 5. Theme chip: liberation shows 5 plays
    await evalJs(`document.querySelector('[data-theme="liberation"]').click(); 'x'`);
    await sleep(300);
    const th = await evalJs(`document.querySelectorAll('#plays-list .work-card').length`);
    if (th !== 5) fail('liberation chip should show 5 cards, got ' + th);
    else ok('theme chip liberation -> 5 cards');
    const thName = await evalJs(`document.querySelector('#plays-list .work-card h3').textContent`);
    if (!/Nuruldiner/.test(thName)) fail('first liberation card should be Nuruldiner Sara Jibon, got ' + thName);
    else ok('first liberation card is Nuruldiner Sara Jibon');
    await evalJs(`document.querySelector('[data-theme="all"]').click(); 'x'`);
    await sleep(300);

    // 6. Favourite + seen: favourite Nagorik, mark Kabor seen, visit shows 1 / 12
    await evalJs(`document.querySelector('[data-fav="nagorik"]').click(); 'x'`);
    await sleep(300);
    const favBtn = await evalJs(`document.querySelector('[data-fav="nagorik"]').textContent`);
    if (!/Remove/.test(favBtn)) fail('favourite button should switch to Remove, got ' + favBtn);
    else ok('favourite toggles to Remove');
    await evalJs(`document.querySelector('[data-seen="kabor"]').click(); 'x'`);
    await sleep(300);
    const vs = await evalJs(`document.getElementById('visit-status').textContent`);
    if (!/1 \/ 12/.test(vs)) fail('visit status should show 1 / 12 plays seen, got ' + vs);
    else ok('visit status shows 1 / 12 plays seen');
    await evalJs(`document.querySelector('[data-fav="nagorik"]').click(); 'x'`);
    await sleep(200);
    await evalJs(`document.querySelector('[data-seen="kabor"]').click(); 'x'`);
    await sleep(200);

    // 7. Show log: add entry with a valid date
    await evalJs(`document.getElementById('log-date').value='2026-12-07'; document.getElementById('log-note').value='First show'; document.getElementById('log-add').click(); 'x'`);
    await sleep(300);
    const lm = await evalJs(`document.getElementById('log-msg').textContent`);
    if (!/logged/.test(lm)) fail('log should confirm saved, got ' + lm);
    else ok('show log entry saved');
    const logCount = await evalJs(`document.querySelectorAll('#log-list li').length`);
    if (logCount !== 1) fail('log should have 1 entry, got ' + logCount);
    else ok('log shows 1 entry');
    await evalJs(`localStorage.clear(); location.reload(); 'x'`);
    await sleep(1500);

    // 8. Quiz: start, answer Q1 via known map
    await evalJs(`document.getElementById('quiz-start').click(); 'x'`);
    await sleep(300);
    const q1 = await evalJs(`document.querySelector('#quiz-box .quiz-q').textContent`);
    if (!/1 \/ 10/.test(q1)) fail('quiz should show question 1 / 10, got ' + q1);
    else ok('quiz starts at question 1 / 10');
    const picked = await evalJs(`(function(){ const q=document.querySelector('#quiz-box .quiz-q').textContent; const opts=[...document.querySelectorAll('#quiz-box .opt')]; const known={'Which troupe staged the first ticketed play':1,'Where was Kabor first performed':1,'Who wrote Kabor':0,'How many seats are in the National Theatre':2,'Who founded Prachyanat':2,'In which year was Loko Natyadal founded':1,'Which play did Aranyak stage first':1,'Who wrote Nuruldiner Sara Jibon':2,'When was Bangladesh Shilpakala Academy founded':1,'Which troupe began its journey with Tringsha Shatabdi':2}; for (const [k,v] of Object.entries(known)) if (q.includes(k)) { opts[v].click(); return v; } return -1; })()`);
    await sleep(300);
    const fact = await evalJs(`document.getElementById('quiz-fact').textContent`);
    if (!/Correct/.test(fact)) fail('quiz correct answer should show Correct (picked ' + picked + '): ' + fact.slice(0, 80));
    else ok('quiz correct answer shows fact');
    await evalJs(`document.getElementById('quiz-next').click(); 'x'`);
    await sleep(300);
    const q2 = await evalJs(`document.querySelector('#quiz-box .quiz-q').textContent`);
    if (!/2 \/ 10/.test(q2)) fail('quiz should advance to question 2, got ' + q2);
    else ok('quiz advances to question 2');

    // 9. Language toggle to Bangla
    await evalJs(`document.getElementById('lang-btn').click(); 'x'`);
    await sleep(400);
    const bnT = await evalJs(`document.getElementById('tagline').textContent`);
    if (!/পকেটে/.test(bnT)) fail('Bangla toggle did not translate tagline: ' + bnT);
    else ok('Bangla toggle translates UI');
    const bnCard = await evalJs(`document.querySelector('#troupes-list .work-card h3').textContent`);
    if (!/[\u0980-\u09FF]/.test(bnCard)) fail('Bangla troupe names expected, got ' + bnCard);
    else ok('Bangla troupe names shown');
    const bnStat = await evalJs(`document.querySelector('#stats-grid .stat-n').textContent`);
    if (!/[\u0980-\u09FF]/.test(bnStat)) fail('Bengali digits expected in stats, got ' + bnStat);
    else ok('Bengali digits shown in stats');
    await evalJs(`document.getElementById('lang-btn').click(); 'x'`);
    await sleep(400);

    // 10. Erase guard: without DELETE nothing is erased
    await evalJs(`document.getElementById('erase-btn').click(); 'x'`);
    await sleep(300);
    const em = await evalJs(`document.getElementById('data-msg').textContent`);
    if (!/DELETE/.test(em)) fail('erase guard should ask for DELETE, got ' + em);
    else ok('erase guard requires DELETE');
    await evalJs(`localStorage.clear(); 'x'`);

    // Screenshot
    const shot = await ws.send('Page.captureScreenshot', { format: 'png' });
    const out = path.join(__dirname, 'smoke-' + W + 'x' + H + '.png');
    fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
    console.log('screenshot: ' + out);
    ws.close();
  } catch (e) {
    fail('harness error: ' + e.message);
  } finally {
    chrome.kill();
  }
  console.log(fails === 0 ? '\nSMOKE PASS' : '\nSMOKE FAIL (' + fails + ' failures)');
  process.exit(fails === 0 ? 0 : 1);
})();
