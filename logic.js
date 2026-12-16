/* Dimidium : données, calcul des scores et détection des pions. */
(function (root) {
  const COMMUNES = [
    ['Kavarna', 4, 'A'], ['Veylorn', 3, 'A'], ['Ghyro', 3, 'A'], ['Glacys', 3, 'S'],
    ['Zenit-nine', 4, 'E'], ['Skylar', 2, 'E'], ['Astraea', 4, 'E'], ['Dunis', 2, 'S']
  ];
  const DEPART = ['Départ', 2, 'S'];
  const CONFINS = [
    ['Abyss', 7, 'A'], ['Gorgona', 7, 'A'], ['Umbracis', 5, 'A'], ['Sub-Nadir', 5, 'A'],
    ['Siltys', 5, 'S'], ['Cryos', 7, 'S'], ['Xyliah', 7, 'S'], ['Thalaw', 5, 'S'],
    ['Aerozar', 6, 'E'], ['Kal-Prime', 6, 'E'], ['Orionis', 6, 'E'], ['Vaporis', 6, 'E']
  ];

  const valid = (r, c) => r >= 0 && r < 5 && c >= 0 && c < 5 && !((r === 0 || r === 4) && (c === 0 || c === 4));
  const outer = (r, c) => r === 0 || r === 4 || c === 0 || c === 4;
  const CELLS = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (valid(r, c)) CELLS.push([r, c]);

  function shuffle(a, rnd = Math.random) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* Plateau en orientation « plateau » (portrait). board[r][c] = nom de cité. */
  function newBoard(rnd) {
    const com = shuffle(COMMUNES, rnd), con = shuffle(CONFINS, rnd);
    const b = [...Array(5)].map(() => Array(5).fill(null));
    for (const [r, c] of CELLS) {
      if (r === 2 && c === 2) b[r][c] = DEPART[0];
      else if (outer(r, c)) b[r][c] = con.pop()[0];
      else b[r][c] = com.pop()[0];
    }
    return b;
  }
  const CITY = {};
  for (const x of COMMUNES.concat([DEPART])) CITY[x[0]] = { name: x[0], pts: x[1], type: x[2], fam: 'B' };
  for (const x of CONFINS) CITY[x[0]] = { name: x[0], pts: x[1], type: x[2], fam: 'R' };

  /* Le carnet est le plateau tourné d'un quart de tour vers la gauche. */
  const carnetToBoard = (R, C) => [C, 4 - R];
  function carnetCities(board) {
    const g = [...Array(5)].map(() => Array(5).fill(null));
    for (const [R, C] of CELLS) { const [r, c] = carnetToBoard(R, C); g[R][C] = board[r][c]; }
    return g;
  }

  /* ---------- Calcul des scores ----------
     grid[R][C] : 0 vide, 1 pion, 2 bloc de granit (orientation carnet). La couleur
     d'un pion vient de l'emplacement : pourtour = rouge (Confins), centre = bleu. */
  const colorAt = (grid, r, c) => (valid(r, c) && grid[r][c] === 1) ? (outer(r, c) ? 'R' : 'B') : null;

  function lines(dirs) {
    // toutes les lignes maximales du carré 5×5 dans les directions données
    const out = [];
    for (const [dr, dc] of dirs) {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
        if (valid(r - dr, c - dc)) continue;
        if (!valid(r, c)) {
          // une ligne peut commencer après un coin manquant
          continue;
        }
        const L = [];
        let rr = r, cc = c;
        while (valid(rr, cc)) { L.push([rr, cc]); rr += dr; cc += dc; }
        if (L.length > 1) out.push(L);
      }
    }
    return out;
  }
  const ORTH = lines([[0, 1], [1, 0]]);
  const ROWS = lines([[0, 1]]), COLS = lines([[1, 0]]);
  const DIAG = lines([[1, 1], [1, -1]]);

  // séries maximales de cubes consécutifs dans une ligne ; pred(couleur) dit si la case compte
  function runs(grid, L, pred) {
    const res = []; let cur = [];
    for (const [r, c] of L) {
      const k = colorAt(grid, r, c);
      if (k && pred(k)) cur.push([r, c, k]); else { if (cur.length) res.push(cur); cur = []; }
    }
    if (cur.length) res.push(cur);
    return res;
  }
  const N4 = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const N8 = N4.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);

  function longestChain(grid, nb) {
    const occ = CELLS.filter(([r, c]) => colorAt(grid, r, c));
    let best = 0, steps = 0;
    const seen = new Set();
    const key = (r, c) => r * 5 + c;
    function compSize(r0, c0) {
      const st = [[r0, c0]], vis = new Set([key(r0, c0)]);
      while (st.length) { const [r, c] = st.pop(); for (const [dr, dc] of nb) { const k = key(r + dr, c + dc); if (colorAt(grid, r + dr, c + dc) && !vis.has(k)) { vis.add(k); st.push([r + dr, c + dc]); } } }
      return vis.size;
    }
    for (const [r0, c0] of occ) {
      const cap = compSize(r0, c0);
      if (cap <= best) continue;
      const dfs = (r, c, len) => {
        if (++steps > 400000 || best === cap) return;
        if (len > best) best = len;
        for (const [dr, dc] of nb) {
          const k = key(r + dr, c + dc);
          if (colorAt(grid, r + dr, c + dc) && !seen.has(k)) { seen.add(k); dfs(r + dr, c + dc, len + 1); seen.delete(k); }
        }
      };
      seen.add(key(r0, c0)); dfs(r0, c0, 1); seen.delete(key(r0, c0));
    }
    return best;
  }
  function pairs(grid) {
    const out = [];
    for (const [r, c] of CELLS) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const a = colorAt(grid, r, c), b = colorAt(grid, r + dr, c + dc);
      if (a && b) out.push(a + b);
    }
    return out;
  }
  function windows(grid) {
    const out = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const k = [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]].map(([a, b]) => colorAt(grid, a, b));
      out.push({ R: k.filter(x => x === 'R').length, B: k.filter(x => x === 'B').length });
    }
    return out;
  }

  const CARDS = [
    { n: 1, name: 'Les Marées', sub: 'Lignes et colonnes selon la couleur',
      rules: ['2 cubes bleus alignés horizontalement : +2', '3 cubes bleus alignés horizontalement : +3', '2 cubes rouges alignés verticalement : +4', 'Suite de cubes adjacents la plus longue : 1 pt par cube'],
      score(g) {
        const d = [];
        let b2 = 0, b3 = 0, r2 = 0;
        for (const L of ROWS) for (const s of runs(g, L, k => k === 'B')) { if (s.length === 2) b2++; else if (s.length >= 3) b3++; }
        for (const L of COLS) for (const s of runs(g, L, k => k === 'R')) if (s.length >= 2) r2++;
        d.push(['Bleus alignés par 2 (horizontal)', b2, 2]);
        d.push(['Bleus alignés par 3 (horizontal)', b3, 3]);
        d.push(['Rouges alignés (vertical)', r2, 4]);
        const ch = longestChain(g, N4); d.push(['Suite la plus longue', ch >= 2 ? ch : 0, 1, ch >= 2 ? ch + ' cubes' : '']);
        return d;
      } },
    { n: 2, name: 'Les Diagonales', sub: 'Alignements en biais',
      rules: ['2 cubes bleus en diagonale : +2', '2 cubes rouges en diagonale : +3', '3 cubes ou plus en diagonale, toutes couleurs : +4', 'Suite la plus longue, diagonales comprises : 1 pt par cube'],
      score(g) {
        let bb = 0, rr = 0, d3 = 0;
        for (const L of DIAG) for (const s of runs(g, L, () => true)) {
          if (s.length >= 3) d3++;
          else if (s.length === 2) { const k = s[0][2] + s[1][2]; if (k === 'BB') bb++; if (k === 'RR') rr++; }
        }
        const ch = longestChain(g, N8);
        return [['Paires bleues en diagonale', bb, 2], ['Paires rouges en diagonale', rr, 3], ['Diagonales de 3 cubes ou plus', d3, 4], ['Suite la plus longue (avec diagonales)', ch >= 2 ? ch : 0, 1, ch >= 2 ? ch + ' cubes' : '']];
      } },
    { n: 3, name: 'Les Carrés de Lune', sub: 'Blocs et voisinages',
      rules: ['Carré de 4 cubes (2×2), toutes couleurs : +4', '2 cubes rouges alignés : +5', '3 cubes bleus alignés : +4', 'Chaque paire de voisins, un rouge et un bleu : +2'],
      score(g) {
        const sq = windows(g).filter(w => w.R + w.B === 4).length;
        let r2 = 0, b3 = 0;
        for (const L of ORTH) {
          for (const s of runs(g, L, k => k === 'R')) if (s.length >= 2) r2++;
          for (const s of runs(g, L, k => k === 'B')) if (s.length >= 3) b3++;
        }
        const rb = pairs(g).filter(p => p === 'RB' || p === 'BR').length;
        return [['Carrés de 4 cubes', sq, 4], ['Rouges alignés', r2, 5], ['3 bleus alignés', b3, 4], ['Paires rouge + bleu voisines', rb, 2]];
      } },
    { n: 4, name: "Les Angles d'Ambre", sub: 'Coins et lignes',
      rules: ['Angle de 3 cubes bleus (en L dans un carré 2×2) : +2', 'Angle de 3 cubes : 2 rouges et 1 bleu : +4', '3 cubes ou plus alignés, toutes couleurs : 1 pt par cube', 'Suite de cubes adjacents la plus longue : 1 pt par cube'],
      score(g) {
        const w = windows(g);
        const lb = w.filter(x => x.B >= 3).length, lr = w.filter(x => x.R >= 2 && x.B >= 1).length;
        let al = 0, nal = 0;
        for (const L of ORTH) for (const s of runs(g, L, () => true)) if (s.length >= 3) { al += s.length; nal++; }
        const ch = longestChain(g, N4);
        return [['Angles bleus', lb, 2], ['Angles 2 rouges + 1 bleu', lr, 4], ['Cubes dans des alignements de 3+', al, 1, nal ? nal + ' alignement' + (nal > 1 ? 's' : '') : ''], ['Suite la plus longue', ch >= 2 ? ch : 0, 1, ch >= 2 ? ch + ' cubes' : '']];
      } },
    { n: 5, name: 'Les Couples', sub: 'Paires et chaînes',
      rules: ['Paire de voisins, un rouge et un bleu : +3', 'Paire de rouges voisins : +3', 'Paire de bleus voisins : +2', 'Chaque colonne contenant au moins 2 cubes : +2'],
      score(g) {
        const p = pairs(g);
        let cols = 0;
        for (let c = 0; c < 5; c++) { let n = 0; for (let r = 0; r < 5; r++) if (colorAt(g, r, c)) n++; if (n >= 2) cols++; }
        return [['Paires rouge + bleu', p.filter(x => x === 'RB' || x === 'BR').length, 3], ['Paires rouges', p.filter(x => x === 'RR').length, 3], ['Paires bleues', p.filter(x => x === 'BB').length, 2], ['Colonnes avec 2 cubes ou plus', cols, 2]];
      } }
  ];

  function scorePlayer(grid, board, cardN, bonus) {
    const cc = carnetCities(board);
    // état 3 : pion de la mauvaise couleur (bleu sur le pourtour, rouge au centre)
    let bOnR = 0, rOnB = 0;
    for (const [r, c] of CELLS) if (grid[r][c] === 3) { if (outer(r, c)) bOnR++; else rOnB++; }
    if (bOnR || rOnB) {
      const errors = [];
      if (bOnR) errors.push(`${bOnR} cité(s) commune(s) sur zone Cités des confins interdit`);
      if (rOnB) errors.push(`${rOnB} cité(s) des confins sur zone Cités Communes interdit`);
      return { invalid: true, errors, bOnR, rOnB, total: null, nR: 0, nB: 0 };
    }
    let visits = 0, nR = 0, nB = 0;
    const cities = [];
    for (const [r, c] of CELLS) if (grid[r][c] === 1) {
      const city = CITY[cc[r][c]]; visits += city.pts; cities.push(city.name);
      if (outer(r, c)) nR++; else nB++;
    }
    // Les cartes comptage se lisent dans le sens du plateau (01-02 en haut) :
    // une ligne du plateau est une colonne du carnet.
    const bg = [...Array(5)].map((_, r) => [...Array(5)].map((_, c) => grid[4 - c][r]));
    const det = CARDS[cardN - 1].score(bg).map(([label, n, per, note]) => ({ label, n, per, pts: n * per, note: note || '' }));
    const bonusPts = det.reduce((s, x) => s + x.pts, 0);
    const extra = +bonus || 0;
    return { visits, nR, nB, cities, det, bonusPts, extra, total: visits + bonusPts + extra };
  }

  /* ---------- Détection ----------
     Géométrie du carnet imprimé (image 2362×1772 px) : cadre noir extérieur de 70 à 2292
     × 70 à 1702 ; case (R,C) à x = 632 + 286·C, y = 423 + 190·R, de 262 × 166 px. */
  // Deux mises en page du carnet imprimé : 2 = actuelle (grandes cases), 1 = première version.
  const LAYOUTS = {
    2: { layout: 2, gx: 431, gy: 241, sw: 311, sh: 227, px: 335, py: 251, title: [130, 230, 500, 1270],
         refH: [[450, 2060], [200, 1515]], refV: [[260, 1450], [385, 2130]], lab01: [296, 980], lab02: [296, 600] },
    1: { layout: 1, gx: 632, gy: 423, sw: 262, sh: 166, px: 286, py: 190, title: [130, 370, 350, 1420],
         refH: [[500, 2150], [200, 1600]], refV: [[380, 1400], [480, 2160]], lab01: [452, 981], lab02: [452, 696] }
  };
  const GEO = Object.assign({ W: 2362, H: 1772, frame: [70, 70, 2292, 1702] }, LAYOUTS[2]);
  const useLayout = n => Object.assign(GEO, LAYOUTS[n] || LAYOUTS[2]);

  function solve(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let m = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[m][i])) m = k;
      [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
      for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; }
    }
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
    return x;
  }
  // homographie des coordonnées carnet vers les coordonnées photo
  function homography(src, dst) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = dst[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    const h = solve(A, b);
    return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
  }
  function mapper(corners) {
    const [x0, y0, x1, y1] = GEO.frame;
    return homography([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], corners);
  }
  function slotQuad(R, C) {
    const x = GEO.gx + GEO.px * C, y = GEO.gy + GEO.py * R;
    return [[x, y], [x + GEO.sw, y], [x + GEO.sw, y + GEO.sh], [x, y + GEO.sh]];
  }

  function detect(img, corners) {
    const H = mapper(corners), W = img.width, D = img.data;
    const px = (u, v) => {
      const [x, y] = H(u, v); const xi = Math.round(x), yi = Math.round(y);
      if (xi < 0 || yi < 0 || xi >= W || yi >= img.height) return null;
      const i = (yi * W + xi) * 4; return [D[i], D[i + 1], D[i + 2]];
    };
    // balance des blancs : papier pris dans la marge entre la grille et le parcours
    const ref = [];
    for (let u = GEO.refH[0][0]; u <= GEO.refH[0][1]; u += 40) for (const v of GEO.refH[1]) { const p = px(u, v); if (p) ref.push(p); }
    for (let v = GEO.refV[0][0]; v <= GEO.refV[0][1]; v += 40) for (const u of GEO.refV[1]) { const p = px(u, v); if (p) ref.push(p); }
    const med = k => { const a = ref.map(p => p[k]).sort((a, b) => a - b); return a.length ? a[Math.floor(a.length * 0.6)] : 235; };
    const wb = [0, 1, 2].map(k => 240 / Math.max(60, med(k)));
    const out = [...Array(5)].map(() => Array(5).fill(null));
    for (const [R, C] of CELLS) {
      const x0 = GEO.gx + GEO.px * C, y0 = GEO.gy + GEO.py * R;
      let n = 0, red = 0, blue = 0, dark = 0;
      for (let i = 0; i < 18; i++) for (let j = 0; j < 12; j++) {
        const u = x0 + GEO.sw * (0.14 + 0.72 * i / 17), v = y0 + GEO.sh * (0.16 + 0.68 * j / 11);
        const p = px(u, v); if (!p) continue; n++;
        const r = Math.min(255, p[0] * wb[0]), g = Math.min(255, p[1] * wb[1]), b = Math.min(255, p[2] * wb[2]);
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
        if (mx < 70 || (mx < 135 && sat < 0.25)) dark++;
        else if (sat > 0.42 && r === mx && r - g > 60 && r - b > 45) red++;
        else if (sat > 0.38 && b === mx && b - r > 45) blue++;
      }
      const fr = n ? red / n : 0, fb = n ? blue / n : 0, fk = n ? dark / n : 0;
      let state = 0, seen = null;
      if (Math.max(fr, fb) > 0.12) { state = 1; seen = fr > fb ? 'R' : 'B'; }
      else if (fk > 0.2) state = 2;
      const expected = outer(R, C) ? 'R' : 'B';
      if (state === 1 && seen !== expected) state = 3; // pion de la mauvaise couleur pour cette zone
      out[R][C] = { state, seen, conf: Math.max(fr, fb, fk) };
    }
    return out;
  }


  /* ---------- Repérage automatique du carnet ----------
     On cherche la position du carnet qui fait tomber le cadre et les 21 cases
     sur les traits sombres de la photo : recherche grossière puis affinage. */
  function modelPoints(step, noFrame) {
    const pts = [], seg = (a, b) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
    const rect = q => { for (let i = 0; i < 4; i++) seg(q[i], q[(i + 1) % 4]); };
    const [x0, y0, x1, y1] = GEO.frame;
    if (!noFrame) rect([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    if (!noFrame) rect([[x0 + 25, y0 + 25], [x1 - 25, y0 + 25], [x1 - 25, y1 - 25], [x0 + 25, y1 - 25]]);
    for (const [r, c] of CELLS) rect(slotQuad(r, c));
    return pts;
  }
  function boxBlur(a, w, h, r) {
    const t = new Float32Array(w * h), o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { let s = 0; const row = y * w; for (let x = -r; x <= r; x++) s += a[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) { t[row + x] = s / (2 * r + 1); s += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) { o[y * w + x] = s / (2 * r + 1); s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
    return o;
  }
  // essaie la mise en page actuelle, puis l'ancienne si le carnet n'est pas reconnu
  function autoCorners(img, start) {
    let best = null;
    for (const n of [2, 1]) {
      useLayout(n);
      const r = autoCornersOne(img, start); r.layout = n;
      if (!best || r.quality > best.quality) best = r;
      if (r.quality >= 0.6) break;
    }
    if (start && best.quality < 0.75) { const full = autoCorners(img); if (full.quality > best.quality) best = full; }
    useLayout(best.layout);
    return best;
  }
  function autoCornersOne(img, start) {
    const f = Math.max(1, Math.round(Math.max(img.width, img.height) / 520));
    const w = Math.floor(img.width / f), h = Math.floor(img.height / f), D = img.data;
    const L = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0; for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) { const k = ((y * f + j) * img.width + x * f + i) * 4; s += D[k] * 0.3 + D[k + 1] * 0.55 + D[k + 2] * 0.15; }
      L[y * w + x] = s / (f * f);
    }
    const bg = boxBlur(L, w, h, 4), line = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) line[i] = Math.min(60, Math.max(0, bg[i] - L[i] - 4));
    const coarse = boxBlur(line, w, h, 3), fine = boxBlur(line, w, h, 1), wide = boxBlur(line, w, h, 6);
    const sparse = modelPoints(170), dense = modelPoints(30), slots = modelPoints(20, true);
    const [fx0, fy0, fx1, fy1] = GEO.frame;
    const A = (fx1 - fx0) / (fy1 - fy0), FW = fx1 - fx0, FH = fy1 - fy0;
    const SH = [[0, 0, 1], [143, 95, -0.5], [-143, -95, -0.5]];
    const score = (cs, map, pts) => {
      const H = homography([[fx0, fy0], [fx1, fy0], [fx1, fy1], [fx0, fy1]], cs); let s = 0;
      for (const [du, dv, wt] of SH) for (const [u, v] of pts) { const [x, y] = H(u + du, v + dv); const xi = x | 0, yi = y | 0; if (xi >= 0 && yi >= 0 && xi < w && yi < h) s += wt * map[yi * w + xi]; }
      return s / pts.length;
    };
    const starts = [];
    if (start) starts.push(start.map(([x, y]) => [x / f, y / f]));
    else {
    // 1) recherche grossière sur une image réduite 4 fois, très floutée
    const q = 4, w4 = Math.floor(w / q), h4 = Math.floor(h / q), m4 = new Float32Array(w4 * h4);
    for (let y = 0; y < h4; y++) for (let x = 0; x < w4; x++) { let t = 0; for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) t += line[(y * q + j) * w + x * q + i]; m4[y * w4 + x] = t; }
    const b4 = boxBlur(m4, w4, h4, 2);
    const norm = [];
    for (const [du, dv, wt] of SH) for (const [u, v] of sparse) norm.push([(u + du - fx0) / FW - 0.5, (v + dv - fy0) / FH - 0.5, wt]);
    const cands = [];
    for (let rot = 0; rot < 2; rot++) for (const ak of [0.9, 1, 1.1]) {
      const asp = (rot ? 1 / A : A) * ak;
      for (let sc = 0.4; sc <= 1.12; sc += 0.05) {
        let bw = w4 * sc, bh = bw / asp; if (bh > h4 * sc) { bh = h4 * sc; bw = bh * asp; }
        const stp = Math.max(1.5, Math.min(bw, bh) * 0.04);
        for (let cx = bw / 2 - w4 * 0.06; cx <= w4 - bw / 2 + w4 * 0.06; cx += stp) for (let cy = bh / 2 - h4 * 0.06; cy <= h4 - bh / 2 + h4 * 0.06; cy += stp) {
          let v = 0;
          for (const [nu, nv, wt] of norm) {
            const x = rot ? cx - nv * bw : cx + nu * bw, y = rot ? cy + nu * bh : cy + nv * bh;
            if (x >= 0 && y >= 0 && x < w4 && y < h4) v += wt * b4[(y | 0) * w4 + (x | 0)];
          }
          if (cands.length < 60 || v > cands[cands.length - 1][0]) { cands.push([v, rot, cx * q, cy * q, bw * q, bh * q]); if (cands.length > 120) { cands.sort((a, b) => b[0] - a[0]); cands.length = 60; } }
        }
      }
    }
    cands.sort((a, b) => b[0] - a[0]);
    const tops = [];
    for (const c of cands) { if (tops.every(t => Math.hypot(t[2] - c[2], t[3] - c[3]) > 0.06 * w || Math.abs(t[4] - c[4]) > 0.08 * w || t[1] !== c[1])) tops.push(c); if (tops.length >= 4) break; }
    for (const [, rot, cx, cy, bw, bh] of tops) {
      const P = [[cx - bw / 2, cy - bh / 2], [cx + bw / 2, cy - bh / 2], [cx + bw / 2, cy + bh / 2], [cx - bw / 2, cy + bh / 2]];
      starts.push(rot ? [P[1], P[2], P[3], P[0]] : P);
    }
    }
    // 2) affinage coin par coin
    const stages = start ? [[wide, [8, 5, 3], dense], [wide, [4, 2], slots], [coarse, [2, 1], slots], [fine, [1, 0.5], slots]] : [[wide, [8, 5], dense], [coarse, [4, 2], dense], [wide, [6, 3], slots], [coarse, [3, 1.5], slots], [fine, [1, 0.5], slots]];
    let cs = null, bestFine = -Infinity;
    for (let c of starts) {
      for (const [map, steps, pts] of stages) {
        let cur = score(c, map, pts);
        for (const st of steps) {
          let improved = true, guard = 0;
          while (improved && guard++ < 25) {
            improved = false;
            for (const grp of [[0], [1], [2], [3], [0, 3], [1, 2], [0, 1], [2, 3], [0, 1, 2, 3]]) for (const [dx, dy] of [[st, 0], [-st, 0], [0, st], [0, -st]]) {
              const t = c.map(p => p.slice()); for (const k of grp) { t[k][0] += dx; t[k][1] += dy; }
              const v = score(t, map, pts); if (v > cur) { cur = v; c = t; improved = true; }
            }
          }
        }
      }
      const v = score(c, fine, slots);
      if (v > bestFine) { bestFine = v; cs = c; }
    }
    // le cadre et les cases sont symétriques : le titre vertical, à gauche, donne le sens
    {
      const Hq = homography([[fx0, fy0], [fx1, fy0], [fx1, fy1], [fx0, fy1]], cs);
      let t1 = 0, t2 = 0;
      for (let u = GEO.title[0]; u <= GEO.title[1]; u += 20) for (let v = GEO.title[2]; v <= GEO.title[3]; v += 20) {
        const a = Hq(u, v), b = Hq(GEO.W - u, GEO.H - v);
        const g = ([x, y]) => (x >= 0 && y >= 0 && x < w && y < h) ? fine[(y | 0) * w + (x | 0)] : 0;
        t1 += g(a); t2 += g(b);
      }
      if (t2 > t1 && !start) cs = [cs[2], cs[3], cs[0], cs[1]];
    }
    // qualité : nombre de cases dont le contour se voit nettement sur la photo
    const Hq2 = homography([[fx0, fy0], [fx1, fy0], [fx1, fy1], [fx0, fy1]], cs);
    const at = (u, v) => { const [x, y] = Hq2(u, v); return (x >= 0 && y >= 0 && x < w && y < h) ? fine[(y | 0) * w + (x | 0)] : 0; };
    let okSlots = 0;
    for (const [r, c] of CELLS) {
      const x = GEO.gx + GEO.px * c, y = GEO.gy + GEO.py * r; let sides = 0;
      for (const [ax, ay, bx, by, nx, ny] of [[x, y, x + GEO.sw, y, 0, 1], [x, y + GEO.sh, x + GEO.sw, y + GEO.sh, 0, -1], [x, y, x, y + GEO.sh, 1, 0], [x + GEO.sw, y, x + GEO.sw, y + GEO.sh, -1, 0]]) {
        let on = 0, off = 0;
        for (let t = 0.1; t <= 0.9; t += 0.1) { const u = ax + (bx - ax) * t, v = ay + (by - ay) * t; on += at(u, v); off += at(u + nx * 30, v + ny * 30); }
        if (on > 1.8 * off + 9) sides++;
      }
      if (sides >= 3) okSlots++;
    }
    return { corners: cs.map(([x, y]) => [x * f + f / 2, y * f + f / 2]), quality: okSlots / 21 };
  }

  root.Dimidium = { autoCorners, useLayout, LAYOUTS, COMMUNES, CONFINS, DEPART, CITY, CELLS, CARDS, valid, outer, newBoard, carnetCities, carnetToBoard, scorePlayer, detect, mapper, slotQuad, GEO, shuffle, longestChain };
})(typeof window !== 'undefined' ? window : globalThis);
