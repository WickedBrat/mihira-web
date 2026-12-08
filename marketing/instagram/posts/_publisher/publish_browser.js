// Mihira Instagram publisher, browser half.
// Run with the built-in browser's javascript tool on a https://developers.facebook.com/ page:
// the never-expiring Page token is stored in that origin's IndexedDB (db mihira, store kv, key ig_page_token)
// (graph.facebook.com is not reachable from the sandboxes, but it is from the browser).
// Replace the MANIFEST placeholder below with the JSON printed by `publish.py prepare` (folder, files, caption).
// A carousel takes longer than the javascript tool's 45 s limit, so the script starts the job and returns
// "started"; poll `window.__mihira` until it is no longer {status: 'running'}. The final value is
// {media_id, permalink} on success, {skipped, permalink} if already posted, or {error}.
const M = __MANIFEST__;
// Token lives in IndexedDB (db "mihira", store "kv", key "ig_page_token"): Facebook's page clears unknown
// localStorage keys within about a minute. localStorage is kept only as a fallback.
let T = null;
const readTok = () => new Promise(res => {
  try {
    const q = indexedDB.open('mihira', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('kv');
    q.onerror = () => res(null);
    q.onsuccess = () => {
      const db = q.result;
      try {
        const g = db.transaction('kv').objectStore('kv').get('ig_page_token');
        g.onsuccess = () => { db.close(); res(g.result || null); };
        g.onerror = () => { db.close(); res(null); };
      } catch (e) { db.close(); res(null); }
    };
  } catch (e) { res(null); }
});
const IG = '17841428326804476'; // @askmihira
const G = 'https://graph.facebook.com/v27.0/';
const base = 'https://raw.githubusercontent.com/WickedBrat/mihira-ig-media/master/' + encodeURIComponent(M.folder) + '/';
const scrub = s => String(s).split(T || '\u0000').join('<token>');
const post = async (p, o) => {
  const r = await fetch(G + p, { method: 'POST', body: new URLSearchParams({ ...o, access_token: T }) }).then(r => r.json());
  if (r.error) throw new Error(p + ': ' + r.error.message);
  return r;
};
const get = async (p, f) => {
  const r = await fetch(G + p + '?fields=' + f + '&access_token=' + T).then(r => r.json());
  if (r.error) throw new Error(p + ': ' + r.error.message);
  return r;
};
const wait = async id => {
  for (let i = 0; i < 40; i++) {
    const s = (await get(id, 'status_code')).status_code;
    if (s === 'FINISHED') return;
    if (s === 'ERROR' || s === 'EXPIRED') throw new Error('container ' + id + ' ' + s);
    await new Promise(r => setTimeout(r, 3000));
  }
  throw new Error('container ' + id + ' not ready after 2 min');
};
window.__mihira = { status: 'running' };
(async () => {
  try {
    T = (await readTok()) || localStorage.getItem('mihira_ig_page_token');
    if (!T) return { error: 'No token in IndexedDB (mihira/kv/ig_page_token) or localStorage. Re-run token setup.' };
    // Guard against double posting: if one of the last 5 posts starts with this caption, stop.
    const recent = await get(IG + '/media', 'caption,permalink&limit=5');
    const head = M.caption.slice(0, 80);
    const dup = (recent.data || []).find(p => (p.caption || '').slice(0, 80) === head);
    if (dup) return { skipped: 'already on Instagram', permalink: dup.permalink };
    // (Image reachability is checked with curl from the cloud shell before this runs;
    //  this page's CSP blocks fetching raw.githubusercontent.com.)
    let cid;
    if (M.files.length === 1) {
      cid = (await post(IG + '/media', { image_url: base + M.files[0], caption: M.caption })).id;
    } else {
      const kids = [];
      for (const f of M.files) {
        const k = (await post(IG + '/media', { image_url: base + f, is_carousel_item: 'true' })).id;
        await wait(k);
        kids.push(k);
      }
      cid = (await post(IG + '/media', { media_type: 'CAROUSEL', children: kids.join(','), caption: M.caption })).id;
    }
    await wait(cid);
    const mid = (await post(IG + '/media_publish', { creation_id: cid })).id;
    const link = (await get(mid, 'permalink')).permalink;
    return { media_id: mid, permalink: link };
  } catch (e) {
    return { error: scrub(e.message) };
  }
})().then(r => { window.__mihira = r; });
'started';
