'use strict';

/* LAST30DAYS — collecte Reddit + Hacker News sur 30 jours, extraction de graphe déterministe. */

const DAY_SECONDS = 86400;
const WINDOW_DAYS = 30;
const MAX_ROWS = 40;
const HN_PAGE_SIZE = 60;
const REDDIT_LIMIT = 100;
const PULSE_MAX_PX = 84;
const PULSE_MIN_PX = 2;
const DEDUPE_KEY_LENGTH = 60;
const MIN_WORD_LENGTH = 4;
const MAX_WORD_LENGTH = 18;

const LIST = document.getElementById('list');
const PULSE = document.getElementById('pulse');
const WARN = document.getElementById('warn');
const GRAPH = document.getElementById('graph');
const GRAPH_HINT = document.getElementById('ghint');
const FORM = document.getElementById('f');
const INPUT = document.getElementById('q');
const BUTTON = document.getElementById('go');

const NOW = Math.floor(Date.now() / 1000);
const FROM = NOW - WINDOW_DAYS * DAY_SECONDS;

let data = [];
let filter = 'all';
let sortBy = 'score';
let graph = null;

for (let i = 0; i < WINDOW_DAYS; i++) {
  const bar = document.createElement('div');
  bar.className = 'bar';
  bar.style.height = PULSE_MIN_PX + 'px';
  PULSE.appendChild(bar);
}

/* ---------- helpers ---------- */

function esc(value) {
  return String(value == null ? '' : value).replace(/[<>&"]/g, (c) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;'
  }[c]));
}

function ago(timestamp) {
  const days = Math.floor((NOW - timestamp) / DAY_SECONDS);
  if (days < 1) return "aujourd'hui";
  if (days === 1) return 'hier';
  return days + ' j';
}

function num(value) {
  return value >= 1000 ? (value / 1000).toFixed(1).replace('.0', '') + 'k' : String(value);
}

/* ---------- sources ---------- */

async function fetchHackerNews(query) {
  const url = 'https://hn.algolia.com/api/v1/search'
    + '?query=' + encodeURIComponent(query)
    + '&tags=story'
    + '&numericFilters=' + encodeURIComponent('created_at_i>' + FROM)
    + '&hitsPerPage=' + HN_PAGE_SIZE;

  const response = await fetch(url);
  if (!response.ok) throw new Error('Hacker News: HTTP ' + response.status);

  const payload = await response.json();
  return (payload.hits || []).map((hit) => ({
    src: 'hn',
    title: hit.title || hit.story_title || '(sans titre)',
    url: hit.url || 'https://news.ycombinator.com/item?id=' + hit.objectID,
    ts: hit.created_at_i,
    score: (hit.points || 0) + (hit.num_comments || 0),
    author: hit.author || '?',
    com: 'hackernews',
    meta: (hit.author || '?') + ' · ' + (hit.num_comments || 0) + ' comm.'
  }));
}

async function fetchReddit(query) {
  const url = 'https://www.reddit.com/search.json'
    + '?q=' + encodeURIComponent(query)
    + '&sort=top&t=month&limit=' + REDDIT_LIMIT + '&raw_json=1';

  const response = await fetch(url);
  if (!response.ok) throw new Error('Reddit: HTTP ' + response.status);

  const payload = await response.json();
  const children = (payload.data && payload.data.children) || [];

  return children.map((child) => {
    const post = child.data;
    return {
      src: 'reddit',
      title: post.title,
      url: 'https://www.reddit.com' + post.permalink,
      ts: post.created_utc,
      score: (post.score || 0) + (post.num_comments || 0),
      author: post.author || '?',
      com: 'r/' + post.subreddit,
      meta: 'r/' + post.subreddit + ' · ' + (post.num_comments || 0) + ' comm.'
    };
  }).filter((post) => post.ts > FROM);
}

/* ---------- vocabulaire d'extraction ---------- */

const DICO = (
  'claude code,claude,chatgpt,openai,anthropic,gemini,copilot,cursor,windsurf,llama,mistral,ollama,'
  + 'langchain,mcp,rag,n8n,zapier,make,airtable,notion,obsidian,figma,canva,slack,linear,jira,github,gitlab,'
  + 'vercel,netlify,supabase,firebase,cloudflare,aws,azure,railway,render,fly.io,heroku,'
  + 'docker,kubernetes,terraform,nginx,postgres,mysql,mongodb,redis,sqlite,prisma,drizzle,'
  + 'react,vue,svelte,angular,next.js,nuxt,astro,remix,tailwind,bootstrap,'
  + 'typescript,javascript,python,rust,golang,swift,kotlin,php,ruby,'
  + 'node,deno,bun,vite,webpack,esbuild,graphql,stripe,shopify,wordpress,webflow,'
  + 'vscode,neovim,zed,warp,raycast,xcode,android studio'
).split(',');

const STOP = (
  'the,a,an,and,or,but,for,to,of,in,on,at,is,are,was,were,be,been,with,as,by,from,it,its,this,that,'
  + 'i,my,me,we,you,your,he,she,they,how,what,why,when,where,who,which,do,does,did,can,could,will,would,'
  + 'should,has,have,had,not,no,new,best,good,now,just,like,get,got,make,made,use,using,used,'
  + 'le,la,les,un,une,des,de,du,et,ou,pour,avec,sur,dans,que,qui,est,sont,plus,moins,tout,tous,'
  + 'show,hn,ask,vs,any,all,out,up,one,two,about,after,before,more,most,than,then,there,here,'
  + 'work,works,working,help,need,want,know,think,see,look,time,day,days,week,year'
).split(',');

const PROBLEM_RE = new RegExp(
  "how (do|to|can|would)|can'?t |cannot |couldn'?t |doesn'?t |don'?t |won'?t |isn'?t |no way to|"
  + 'problem|issue|error|fail(s|ed|ing)?|broken|stuck|struggl|frustrat|annoying|missing|lacks?|'
  + 'why (is|are|does|do)|anyone else|is there (a|any)|looking for|alternative to|wish (it|there)|'
  + 'comment (faire|fixer)|impossible de|marche pas|problème|galère',
  'i'
);

const ALT_RE = /(vs\.?|versus|alternative|instead of|replac|switch(ed|ing)? (from|to)|migrat)/i;

/* ---------- graphe ---------- */

function inc(counter, key) {
  if (!key) return;
  counter[key] = (counter[key] || 0) + 1;
}

function hasTerm(text, term) {
  const index = text.indexOf(term);
  if (index < 0) return false;
  const before = text[index - 1];
  const after = text[index + term.length];
  return (before === undefined || /[^a-z0-9]/.test(before))
    && (after === undefined || /[^a-z0-9]/.test(after));
}

function buildGraph(query) {
  const g = { com: {}, aut: {}, prod: {}, suj: {}, alt: {}, gaps: [], edges: [] };
  const queryWords = query.toLowerCase().split(/\s+/);

  const edge = (from, rel, to, post, proof) => {
    g.edges.push({ de: from, rel, vers: to, ts: post.ts, src: post.src, url: post.url, conf: 1, preuve: proof });
  };

  data.forEach((post) => {
    const title = (post.title || '').toLowerCase();
    const id = 'post:' + post.url;

    inc(g.com, post.com);
    edge(id, 'PUBLIE_DANS', post.com, post, post.com);
    inc(g.aut, post.author);
    edge(id, 'POSTE_PAR', post.author, post, post.author);

    const hits = DICO.filter((term) => hasTerm(title, term));
    // garde le terme le plus spécifique ("claude code" plutôt que "claude")
    const products = hits.filter((term) => !hits.some((other) => other !== term && other.indexOf(term) >= 0));

    products.forEach((term) => {
      inc(g.prod, term);
      edge(id, 'MENTIONNE', term, post, term);
    });

    title.split(/[^a-z0-9.+#]+/).forEach((word) => {
      if (word.length < MIN_WORD_LENGTH || word.length > MAX_WORD_LENGTH) return;
      if (STOP.indexOf(word) >= 0 || queryWords.indexOf(word) >= 0) return;
      if (products.some((term) => term.indexOf(word) >= 0)) return;
      inc(g.suj, word);
      edge(id, 'PORTE_SUR', word, post, word);
    });

    if (PROBLEM_RE.test(title)) {
      edge(id, 'EXPRIME', 'probleme', post, post.title);
      if (!products.length) g.gaps.push(post);
    }

    if (ALT_RE.test(title) && products.length > 1) {
      for (let a = 0; a < products.length; a++) {
        for (let b = a + 1; b < products.length; b++) {
          inc(g.alt, products[a] + ' ⇄ ' + products[b]);
        }
      }
    }
  });

  return g;
}

function topEntries(counter, limit) {
  return Object.keys(counter)
    .map((key) => [key, counter[key]])
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

function bars(rows) {
  if (!rows.length) return '<p class="hint">—</p>';
  const max = rows[0][1];
  return rows.map((row) => '<div class="brow">'
    + '<span class="blab">' + esc(row[0]) + '</span>'
    + '<span class="btrk"><span class="bfil" style="width:' + Math.round(row[1] / max * 100) + '%"></span></span>'
    + '<span class="bnum">' + row[1] + '</span>'
    + '</div>').join('');
}

function chips(rows) {
  if (!rows.length) return '<p class="hint">—</p>';
  return '<div class="chips">' + rows.map((row) =>
    '<span class="chip">' + esc(row[0]) + '<i>' + row[1] + '</i></span>'
  ).join('') + '</div>';
}

function renderGraph() {
  if (!graph || !data.length) {
    GRAPH.innerHTML = '';
    GRAPH_HINT.textContent = '—';
    return;
  }

  const nodes = Object.keys(graph.com).length
    + Object.keys(graph.aut).length
    + Object.keys(graph.prod).length
    + Object.keys(graph.suj).length
    + data.length;

  GRAPH_HINT.textContent = nodes + ' nœuds · ' + graph.edges.length
    + ' liens · extraction déterministe, aucun modèle';

  const alts = topEntries(graph.alt, 5);
  const gaps = graph.gaps.slice().sort((a, b) => b.score - a.score).slice(0, 5);

  GRAPH.innerHTML =
    '<div class="gb"><h3>Où ça se parle</h3>' + bars(topEntries(graph.com, 6)) + '</div>'
    + '<div class="gb"><h3>Outils cités</h3>' + chips(topEntries(graph.prod, 12)) + '</div>'
    + '<div class="gb"><h3>Mots qui reviennent</h3>' + chips(topEntries(graph.suj, 14)) + '</div>'
    + '<div class="gb"><h3>Comparés entre eux</h3>'
    + (alts.length
      ? alts.map((row) => '<div class="pair"><b>' + esc(row[0]) + '</b> · ' + row[1] + '×</div>').join('')
      : '<p class="hint">Aucune comparaison directe sur 30 jours.</p>')
    + '</div>'
    + '<div class="gb"><h3>Problèmes sans outil proposé</h3>'
    + (gaps.length
      ? gaps.map((post) => '<a class="gap" href="' + esc(post.url) + '" target="_blank" rel="noopener">'
        + esc(post.title)
        + '<span>' + esc(post.com) + ' · ' + num(post.score) + ' · ' + ago(post.ts) + '</span></a>').join('')
      : '<p class="hint">Rien. Le terrain est couvert.</p>')
    + '</div>';
}

/* ---------- rendu ---------- */

function drawPulse() {
  const buckets = new Array(WINDOW_DAYS).fill(0);

  data.forEach((post) => {
    const day = (WINDOW_DAYS - 1) - Math.floor((NOW - post.ts) / DAY_SECONDS);
    if (day >= 0 && day < WINDOW_DAYS) buckets[day] += post.score;
  });

  const max = Math.max.apply(null, buckets) || 1;
  const peak = buckets.indexOf(max);

  Array.prototype.forEach.call(PULSE.children, (bar, i) => {
    bar.style.height = Math.max(PULSE_MIN_PX, Math.round(buckets[i] / max * PULSE_MAX_PX)) + 'px';
    bar.className = 'bar' + (buckets[i] ? (i === peak ? ' hot' : ' on') : '');
  });

  return { max, peak };
}

function render() {
  const visible = data
    .filter((post) => filter === 'all' || post.src === filter)
    .sort((a, b) => (sortBy === 'score' ? b.score - a.score : b.ts - a.ts));

  if (!visible.length) {
    LIST.innerHTML = '<div class="msg">Rien sur 30 jours. Élargis le terme.</div>';
    return;
  }

  LIST.innerHTML = visible.slice(0, MAX_ROWS).map((post, i) => '<div class="row">'
    + '<div class="rk">' + (i + 1) + '</div>'
    + '<div class="bd">'
    + '<a class="ti" href="' + esc(post.url) + '" target="_blank" rel="noopener">' + esc(post.title) + '</a>'
    + '<div class="mt">'
    + '<span class="src r-' + post.src + '">' + (post.src === 'hn' ? 'HN' : 'REDDIT') + '</span>'
    + '<span class="sc">' + num(post.score) + '</span>'
    + '<span>' + esc(post.meta) + '</span>'
    + '<span>' + ago(post.ts) + '</span>'
    + '</div></div></div>').join('');
}

/* ---------- scan ---------- */

async function scan(event) {
  if (event) event.preventDefault();

  const query = INPUT.value.trim();
  if (!query) return;

  BUTTON.disabled = true;
  BUTTON.textContent = '…';
  LIST.innerHTML = '<div class="msg">Collecte en cours…</div>';
  WARN.innerHTML = '';
  data = [];

  const [redditResult, hnResult] = await Promise.allSettled([fetchReddit(query), fetchHackerNews(query)]);
  const warnings = [];

  if (redditResult.status === 'fulfilled') {
    data = data.concat(redditResult.value);
  } else {
    warnings.push('Reddit injoignable (CORS ou blocage réseau). Résultats Hacker News seuls.');
  }

  if (hnResult.status === 'fulfilled') {
    data = data.concat(hnResult.value);
  } else {
    warnings.push('Hacker News injoignable.');
  }

  if (warnings.length) {
    WARN.innerHTML = warnings.map((w) => '<div class="warn">' + esc(w) + '</div>').join('');
  }

  const seen = {};
  data = data.filter((post) => {
    const key = post.title.toLowerCase().slice(0, DEDUPE_KEY_LENGTH);
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });

  const pulse = drawPulse();
  document.getElementById('s1').textContent = data.length;
  document.getElementById('s2').textContent = num(data.reduce((sum, post) => sum + post.score, 0));
  document.getElementById('s3').textContent = data.length ? 'J-' + ((WINDOW_DAYS - 1) - pulse.peak) : '—';

  graph = buildGraph(query);
  render();
  renderGraph();

  BUTTON.disabled = false;
  BUTTON.textContent = 'Scanner';
}

/* ---------- init ---------- */

FORM.addEventListener('submit', scan);

Array.prototype.forEach.call(document.querySelectorAll('.tag'), (tag) => {
  tag.addEventListener('click', () => {
    const group = tag.dataset.f ? 'f' : 's';
    document.querySelectorAll('[data-' + group + ']').forEach((other) => {
      other.setAttribute('aria-pressed', 'false');
    });
    tag.setAttribute('aria-pressed', 'true');

    if (group === 'f') filter = tag.dataset.f;
    else sortBy = tag.dataset.s;

    render();
  });
});

scan();
