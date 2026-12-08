/* 命盘框：把笔记里的 ```bazi 代码块画成命盘（原局 + 大运流年）。
   网页和 Obsidian 插件共用这一份。按出生时间排盘要历法库 lunar-javascript（lunar.js，插件里已打包）。

   写法一：出生时间（自动排四柱、起运、大运、流年）
   ```bazi
   公历 1990-10-15 14:30 男      ← 时间也可写「未时」；不知道时辰就写个大概，时柱自己核
   农历 1990 八月廿七 未时 男     ← 闰月写「闰四月」；也可写 农历 1990-8-27 14:30
   四柱 庚午 丙戌 癸丑 己未       ← 可省；写了就以这一行为准（排错了人工改），起运仍按出生时间算
   ```
   写法二：只有四柱（老资料常见）
   ```bazi
   乾造 庚午 丙戌 乙亥 丙子       ← 也可写「女 己巳 丁卯 乙亥 己卯」
   生年 1990  起运 1996          ← 可省；起运也可写岁数：起运 7岁（虚岁）
   ```
   没有出生时间时，框底下列出符合这四柱的日期，点一个就补成写法一。

   其他（都可省）：
   标出 庚寅运 辛丑年    正文里提到的运、年，在表里标亮
   原书 [[笔记路径#^p2-1]]
   收起                  整个框先收起
   只排大运              不画原局（上面已经有 > [!bazi] 命盘框时用）
   子时 当天             23 点后的晚子时，日柱算当天（默认算次日）
   起运 精确             起运按分钟折算（默认按天和时辰：3 天 1 岁、1 天 4 个月、1 个时辰 10 天）
   经度 116.4            按出生地经度换成真太阳时
   夏令时                1986–1991 年夏令时期间的钟点，减 1 小时
   反推 1800             推日期从哪年找起（默认 1900）
*/
(function (root) {
  const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
  const WXG = '木木火火土土金金水水';
  const WXZ = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
  const CLS = { 木: 'mu', 火: 'huo', 土: 'tu', 金: 'jin', 水: 'shui' };
  const CANG = { 子: '癸', 丑: '己癸辛', 寅: '甲丙戊', 卯: '乙', 辰: '戊乙癸', 巳: '丙庚戊', 午: '丁己', 未: '己丁乙', 申: '庚壬戊', 酉: '辛', 戌: '戊辛丁', 亥: '壬甲' };
  const NAYIN = ['海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木', '泉中水', '屋上土', '霹雳火', '松柏木', '长流水',
    '沙中金', '山下火', '平地木', '壁上土', '金箔金', '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水'];
  const STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
  const CS = { 甲: '亥', 丙: '寅', 戊: '寅', 庚: '巳', 壬: '申', 乙: '午', 丁: '酉', 己: '酉', 辛: '子', 癸: '卯' };
  const SS = [['比肩', '劫财'], ['食神', '伤官'], ['偏财', '正财'], ['七杀', '正官'], ['偏印', '正印']];
  const SHORT = { 比肩: '比', 劫财: '劫', 食神: '食', 伤官: '伤', 偏财: '才', 正财: '财', 七杀: '杀', 正官: '官', 偏印: '枭', 正印: '印' };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const isP = p => !!p && p.length === 2 && GAN.includes(p[0]) && ZHI.includes(p[1]);
  const idx60 = p => { const g = GAN.indexOf(p[0]), z = ZHI.indexOf(p[1]); if (g < 0 || z < 0 || (g - z) % 2) return -1; for (let n = 0; n < 60; n++) if (n % 10 === g && n % 12 === z) return n; return -1; };
  const from60 = n => { n = ((n % 60) + 60) % 60; return GAN[n % 10] + ZHI[n % 12]; };
  const wx = ch => GAN.includes(ch) ? WXG[GAN.indexOf(ch)] : WXZ[ch];
  const cls = ch => CLS[wx(ch)] || '';
  const col = (ch, tag = 'span', extra = '') => `<${tag} class="${cls(ch)}${extra}">${ch}</${tag}>`;
  const gz = p => col(p[0]) + col(p[1]);
  const shishen = (dm, g) => { const d = GAN.indexOf(dm), x = GAN.indexOf(g); return SS[(((x >> 1) - (d >> 1)) % 5 + 5) % 5][d % 2 === x % 2 ? 0 : 1]; };
  const nayin = p => NAYIN[idx60(p) >> 1];
  const stage = (g, z) => { const s = ZHI.indexOf(CS[g]), t = ZHI.indexOf(z); return STAGES[GAN.indexOf(g) % 2 === 0 ? ((t - s) % 12 + 12) % 12 : ((s - t) % 12 + 12) % 12]; };
  const kong = p => { const n = idx60(p), st = n - n % 10; return ZHI[(st + 10) % 12] + ZHI[(st + 11) % 12]; };
  const yearGZ = y => from60(y - 4);

  /* ── 历法：公历/农历 → 四柱、起运（靠 lunar-javascript） ── */
  let LIB = null;
  const lib = () => LIB || (root && root.Solar && root.Lunar ? { Solar: root.Solar, Lunar: root.Lunar } : null);
  const DEF = { zi: 1, yun: 1, base: 1900, lon: 0 };   // zi 1=23点换日 2=晚子时算当天；yun 1=按天和时辰 2=按分钟
  const pad = n => String(n).padStart(2, '0');
  const NUM = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
  function cnInt(s) {
    s = String(s).replace(/^初/, '');
    if (/^\d+$/.test(s)) return +s;
    s = s.replace(/^廿/, '二十').replace(/^卅/, '三十');
    const m = s.match(/^([一二三])?十([一二三四五六七八九])?$/);
    if (m) return (m[1] ? NUM[m[1]] : 1) * 10 + (m[2] ? NUM[m[2]] : 0);
    return NUM[s] || NaN;
  }
  const LMONTH = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  const LDAY = d => d <= 10 ? '初' + ('一二三四五六七八九十'[d - 1]) : d < 20 ? '十' + '一二三四五六七八九'[d - 11] : d === 20 ? '二十' : d < 30 ? '廿' + '一二三四五六七八九'[d - 21] : '三十';
  /* 时间：14:30 / 14点30 / 14时 / 未时 / 晚子时 */
  function parseTime(s) {
    let m = s.match(/(\d{1,2})\s*[:：点时]\s*(\d{1,2})?/);
    if (m && +m[1] < 24) return { h: +m[1], mi: m[2] ? +m[2] : 0 };
    m = s.match(/(早|晚|夜)?([子丑寅卯辰巳午未申酉戌亥])时/);
    if (m) return m[2] === '子' && m[1] && m[1] !== '早' ? { h: 23, mi: 30, zhi: true } : { h: ZHI.indexOf(m[2]) * 2, mi: 0, zhi: true };
    return null;
  }
  /* 出生时间那一行 */
  function parseDate(line) {
    let m = line.match(/公历\s*(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?(.*)$/);
    if (m) return { kind: '公历', y: +m[1], m: +m[2], d: +m[3], t: parseTime(m[4]), rest: m[4] };
    m = line.match(/农历\s*(\d{4})\s*[-/.年]?\s*(闰?)\s*([正一二三四五六七八九十冬腊]+|\d{1,2})\s*[-/.月]?\s*(初[一二三四五六七八九十]|[一二三]?十[一二三四五六七八九]?|廿[一二三四五六七八九]|[一二三四五六七八九]|\d{1,2})\s*日?(.*)$/);
    if (m) {
      const mo = { 正: 1, 冬: 11, 腊: 12 }[m[3]] || cnInt(m[3]);
      return { kind: '农历', y: +m[1], leap: !!m[2], m: mo, d: cnInt(m[4]), t: parseTime(m[5]), rest: m[5] };
    }
    return null;
  }
  /* 中国 1986–1991 年夏令时（当地钟点 2:00 起，到 9 月某日 2:00 止） */
  const DST = { 1986: ['05-04', '09-14'], 1987: ['04-12', '09-13'], 1988: ['04-17', '09-11'], 1989: ['04-16', '09-17'], 1990: ['04-15', '09-16'], 1991: ['04-14', '09-15'] };
  const inDST = (y, m, d, h) => { const r = DST[y]; if (!r) return false; const k = `${pad(m)}-${pad(d)} ${pad(h)}`; return k >= r[0] + ' 02' && k < r[1] + ' 02'; };
  /* 真太阳时：经度差（每度 4 分钟）+ 均时差 */
  function solarShift(y, m, d, lon) {
    const n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5), B = 2 * Math.PI * (n - 81) / 364;
    return (lon - 120) * 4 + 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  }
  const addMin = (y, m, d, h, mi, add) => { const t = new Date(Date.UTC(y, m - 1, d, h, mi) + Math.round(add) * 6e4); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes()]; };
  /* 起运：顺排数到下一个节，逆排数回上一个节（和 lunar-javascript 的两种算法一致，但方向按我们用的年干定） */
  function qiyun(solar, fw, sect) {
    const L = solar.getLunar(), start = fw ? solar : L.getPrevJie().getSolar(), end = fw ? L.getNextJie().getSolar() : solar;
    let year, month, day, hour = 0;
    if (sect === 2) {
      let min = end.subtractMinute(start);
      year = Math.floor(min / 4320); min -= year * 4320;
      month = Math.floor(min / 360); min -= month * 360;
      day = Math.floor(min / 12); min -= day * 12; hour = min * 2;
    } else {
      const zi = s => s.getHour() === 23 ? 11 : Math.floor((s.getHour() + 1) / 2) % 12;
      let hd = zi(end) - zi(start), dd = end.subtract(start);
      if (hd < 0) { hd += 12; dd--; }
      const md = Math.floor(hd * 10 / 30);
      month = dd * 4 + md; day = hd * 10 - md * 30; year = Math.floor(month / 12); month -= year * 12;
    }
    const jiao = solar.nextYear(year).nextMonth(month).next(day).nextHour(hour);
    return { year, month, day, hour, jiao };
  }
  /* 四柱 → 可能的出生日期（时刻取时辰中点） */
  function candidates(pl, zi, base) {
    const C = lib(); if (!C || pl.some(p => idx60(p) < 0)) return null;
    try { return C.Solar.fromBaZi(pl[0], pl[1], pl[2], pl[3], zi, base).map(s => `${s.getYear()}-${pad(s.getMonth())}-${pad(s.getDay())} ${pad(s.getHour())}:${pad(s.getMinute())}`); }
    catch (e) { return []; }
  }
  /* 五虎遁、五鼠遁：年干定月干，日干定时干 */
  const monthsOf = yg => Array.from({ length: 12 }, (_, k) => GAN[((GAN.indexOf(yg) % 5) * 2 + 2 + k) % 10] + ZHI[(k + 2) % 12]);
  const hoursOf = dg => Array.from({ length: 12 }, (_, k) => GAN[((GAN.indexOf(dg) % 5) * 2 + k) % 10] + ZHI[k]);
  const all60 = Array.from({ length: 60 }, (_, n) => from60(n));

  /* 由出生时间排：返回 { pl, solar, lunarText, solarText, note[] } 或 { err } */
  function fromDate(dt, opt) {
    const C = lib(); if (!C) return { err: '这里没有历法库，排不了出生时间（Obsidian 里装「风林八字排盘」插件才行）' };
    if (!dt.t) return { err: '出生时间要写到钟点或时辰，如 14:30 或 未时' };
    let y, m, d, h = dt.t.h, mi = dt.t.mi;
    const note = [];
    try {
      if (dt.kind === '农历') {
        const s = C.Lunar.fromYmdHms(dt.y, dt.leap ? -dt.m : dt.m, dt.d, h, mi, 0).getSolar();
        [y, m, d] = [s.getYear(), s.getMonth(), s.getDay()];
      } else {
        [y, m, d] = [dt.y, dt.m, dt.d];
        const chk = new Date(Date.UTC(y, m - 1, d));
        if (chk.getUTCMonth() + 1 !== m || chk.getUTCDate() !== d) throw new Error('bad');
      }
    } catch (e) { return { err: `${dt.kind}没有这一天：${dt.y}年${dt.leap ? '闰' : ''}${dt.m}月${dt.d}日` }; }
    const clock = `${y}-${pad(m)}-${pad(d)} ${pad(h)}:${pad(mi)}`;
    if (opt.dst) { [y, m, d, h, mi] = addMin(y, m, d, h, mi, -60); note.push('夏令时减 1 小时'); }
    else if (inDST(y, m, d, h)) note.push('这天在夏令时期间：如果是当时的钟表时间，加一行「夏令时」减 1 小时');
    if (opt.lon) {
      const sh = solarShift(y, m, d, opt.lon);
      [y, m, d, h, mi] = addMin(y, m, d, h, mi, sh);
      note.push(`真太阳时 ${pad(h)}:${pad(mi)}（经度 ${opt.lon}，${sh >= 0 ? '+' : ''}${Math.round(sh)} 分钟）`);
    }
    const solar = C.Solar.fromYmdHms(y, m, d, h, mi, 0), lunar = solar.getLunar(), ec = lunar.getEightChar();
    ec.setSect(opt.zi);
    const pl = [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()];
    const lunarText = `农历 ${lunar.getYearInGanZhi()}年${lunar.getMonthInChinese()}月${lunar.getDayInChinese()} ${lunar.getTimeZhi()}时`;
    return { pl, solar, solarText: '公历 ' + clock, lunarText, note };
  }

  function parse(src, def = {}) {
    def = Object.assign({}, DEF, def);
    const o = { sex: '', pl: [], born: 0, start: 0, marks: [], link: '', fold: false, err: '', onlyYun: false, notes: [], warn: [] };
    const lines = src.split('\n').map(l => l.replace(/[　，,、]/g, ' ').trim());
    const pick = re => { for (const l of lines) { const m = l.match(re); if (m) return m; } return null; };
    const dl = lines.find(l => /^(公历|农历)/.test(l));
    o.date = dl ? parseDate(dl) : null;
    if (dl && !o.date) { o.err = '没认出出生时间：写成「公历 1990-10-15 14:30 男」或「农历 1990 八月廿七 未时 男」'; return o; }
    if (dl) { const s = dl.match(/(?:^|\s)(男|女|乾造?|坤造?)\s*$/); if (s) o.sex = '乾男'.includes(s[1][0]) ? '乾' : '坤'; }
    const P = '([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])';
    const m = pick(new RegExp(`(?:(四柱)|([乾坤男女])[造命]?)[:：]?\\s*${P}\\s*${P}\\s*${P}\\s*${P}`));
    if (m) { if (m[2] && !o.sex) o.sex = '乾男'.includes(m[2]) ? '乾' : '坤'; o.pl = [m[3], m[4], m[5], m[6]]; }
    if (!m && !o.date) { o.err = '没认出四柱：写成「乾造 甲子 乙丑 丙寅 丁卯」，或写出生时间「公历 1990-10-15 14:30 男」'; return o; }
    const bad = o.pl.find(p => idx60(p) < 0);
    if (bad) { o.err = `「${bad}」不是六十甲子里的干支`; return o; }
    const opt = {
      zi: pick(/^子时\s*(当天|今日|本日)/) ? 2 : pick(/^子时\s*(次日|明日|换日)/) ? 1 : def.zi,
      yun: pick(/^起运\s*(精确|按分钟)/) ? 2 : pick(/^起运\s*按天/) ? 1 : def.yun,
      lon: +((pick(/^经度\s*(\d{2,3}(?:\.\d+)?)/) || [])[1] || def.lon || 0),
      dst: !!pick(/^夏令时\s*$/),
      base: +((pick(/^反推\s*(\d{4})/) || [])[1] || def.base),
    };
    o.opt = opt;
    if (o.date) {
      if (!o.sex) { o.err = '出生时间那一行末尾写上「男」或「女」，才能定大运顺逆'; return o; }
      const r = fromDate(o.date, opt);
      if (r.err) { o.err = r.err; return o; }
      o.info = [r.solarText, r.lunarText].concat(r.note);
      if (!o.pl.length) o.pl = r.pl;
      else if (o.pl.join() !== r.pl.join()) o.warn.push(`按你写的四柱排；按出生时间算出来是 ${r.pl.join(' ')}`);
      const fw = (GAN.indexOf(o.pl[0][0]) % 2 === 0) === (o.sex === '乾');
      const q = qiyun(r.solar, fw, opt.yun);
      o.exact = true; o.born = r.solar.getYear(); o.start = q.jiao.getYear();
      o.qy = `${q.year}岁${q.month ? q.month + '个月' : ''}${q.day ? q.day + '天' : ''}${q.hour ? q.hour + '小时' : ''}起运`;
      o.jiao = `${q.jiao.getYear()}-${pad(q.jiao.getMonth())}-${pad(q.jiao.getDay())}`;
    } else {
      const b = pick(/生年\s*(\d{4})/), s = pick(/起运\s*(\d{4})/), a = pick(/起运\s*(\d{1,2})\s*岁/);
      if (b && s) { o.born = +b[1]; o.start = +s[1]; }
      else if (b && a) { o.born = +b[1]; o.start = o.born + Math.max(+a[1], 1) - 1; }   // 起运 7岁 = 虚岁 7 岁
      if (!o.born) {
        o.cands = candidates(o.pl, opt.zi, opt.base);
        o.candBase = opt.base;
        // 起始年以来没有这一天：多半是更早出生的人（老资料常见），往前推到 1600 年再找
        if (o.cands && !o.cands.length && opt.base > 1600) { o.cands = candidates(o.pl, opt.zi, 1600); o.candBase = 1600; o.candOld = opt.base; }
      }
    }
    if (!o.sex) { o.sex = '乾'; if (o.date || o.cands || o.born) o.warn.push('没写男女，大运按乾造（男）排'); }
    const k = pick(/^标出[ \t]*(.+)/); if (k) o.marks = k[1].split(/\s+/).filter(Boolean);
    const l = src.match(/原书[ \t]*(\[\[[^\]]+\]\])/); if (l) o.link = l[1];
    o.fold = lines.includes('收起');
    o.onlyYun = lines.includes('只排大运');
    return o;
  }

  /* ── 画盘：逐个建元素（不拼 HTML 字符串，Obsidian 插件规范要求） ── */
  function E(tag, cls, kids, attrs) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) for (const k in attrs) if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    for (const k of [].concat(kids == null ? [] : kids)) if (k != null && k !== false && k !== '') e.append(k);
    return e;
  }
  const colE = (ch, tag = 'span', extra = '') => E(tag, cls(ch) + extra, ch);
  const gzE = p => [colE(p[0]), colE(p[1])];

  /* 原局：天干带十神，地支旁边竖排藏干十神，底下一行星运和空亡 */
  function yuanju(o) {
    const [y, , d] = o.pl, dm = d[0], ky = kong(y), kd = kong(d), names = ['年柱', '月柱', '日柱', '时柱'];
    return E('div', 'mp-yj', o.pl.map((p, i) => {
      const top = i === 2 ? E('span', `mp-sex ${o.sex === '坤' ? 'f' : 'm'}`, o.sex === '坤' ? '女' : '男') : E('sup', cls(p[0]), SHORT[shishen(dm, p[0])], { title: shishen(dm, p[0]) });
      const cg = [...CANG[p[1]]].map(g => E('i', cls(g), SHORT[shishen(dm, g)], { title: `${g} ${shishen(dm, g)}` }));
      const tags = [ky.includes(p[1]) && i !== 0 ? '年空' : '', kd.includes(p[1]) && i !== 2 ? '日空' : ''].filter(Boolean).map(t => E('em', '', t));
      return E('div', 'mp-c' + (i === 2 ? ' mp-day' : ''), [
        E('div', 'mp-h', [i === 2 ? '日主' : names[i], E('small', '', nayin(p))]),
        E('div', 'mp-g', [colE(p[0], 'b'), top]),
        E('div', 'mp-z', [colE(p[1], 'b'), E('span', 'mp-cg', cg)]),
        E('div', 'mp-x', [stage(dm, p[1]), ...tags])]);
    }));
  }

  /* 大运流年：一列一步运，上面长生、纳音、十神、岁数、年份，再是大运，底下十个流年 */
  function dayun(o) {
    const [y, m, d] = o.pl, dm = d[0], fw = (GAN.indexOf(y[0]) % 2 === 0) === (o.sex === '乾'), b = idx60(m);
    const list = Array.from({ length: 8 }, (_, k) => from60(b + (fw ? k + 1 : -(k + 1))));
    const has = o.born && o.start && (o.exact || (yearGZ(o.born) === y && o.start >= o.born && o.start - o.born < 12));
    const now = new Date().getFullYear();
    const hit = s => o.marks.some(x => x.replace(/[运年]$/, '') === s);
    const row = (label, f, c = '') => E('tr', c, [E('th', '', label), ...list.map((p, k) => E('td', '', String(f(p, k))))]);
    const rows = [row('长生', p => stage(dm, p[1]), 'mp-s'), row('纳音', p => nayin(p), 'mp-s'), row('十神', p => shishen(dm, p[0]), 'mp-s')];
    if (has) rows.push(row('虚岁', (p, k) => `${o.start - o.born + 1 + k * 10}–${o.start - o.born + 10 + k * 10}`, 'mp-s'), row('年份', (p, k) => o.start + k * 10, 'mp-s'));
    rows.push(E('tr', 'mp-big', [E('th', '', '大运'), ...list.map((p, k) =>
      E('td', (hit(p) ? 'mp-hit' : '') + (has && now >= o.start + k * 10 && now < o.start + k * 10 + 10 ? ' mp-now' : ''), gzE(p)))]));
    if (has) for (let j = 0; j < 10; j++)
      rows.push(E('tr', 'mp-ln', [E('th', '', j === 0 ? '流年' : ''), ...list.map((p, k) => {
        const yr = o.start + k * 10 + j, g = yearGZ(yr);
        return E('td', (hit(g) ? 'mp-hit' : '') + (yr === now ? ' mp-now' : ''), gzE(g), { title: `${yr} 年，虚岁 ${yr - o.born + 1}` });
      })]));
    const head = `大运流年 · ${fw ? '顺' : '逆'}排` + (o.exact ? ` · ${o.qy} · ${o.jiao} 交运` : has ? ` · ${o.born} 年生 · ${o.start} 年起运` : '');
    const note = has ? null : E('div', 'mp-note', `没有出生时间，起运岁数、年份和流年排不出；大运按${o.sex}造、年干${GAN.indexOf(y[0]) % 2 ? '阴' : '阳'}定${fw ? '顺' : '逆'}排。`);
    return E('details', 'mp-dy', [E('summary', '', head), E('div', 'mp-scroll', E('table', '', E('tbody', '', rows))), note], { open: !!o.exact });
  }

  const hourName = hm => { const h = +hm.slice(0, 2); return h === 23 ? '晚子时' : ZHI[Math.floor((h + 1) / 2) % 12] + '时'; };
  /* 画成元素。opt.link(l) 返回一个元素（原书链接）；opt.editable 时带「改四柱」按钮、可点的候选日期 */
  function renderEl(src, opt = {}) {
    const o = parse(src, opt.def);
    if (o.err) return E('div', 'mp mp-err', ['命盘：' + o.err, E('pre', '', src.trim())]);
    const link = o.link ? E('div', 'mp-foot', opt.link ? opt.link(o.link) : o.link) : null;
    const edit = opt.editable ? E('button', 'mp-btn', '改四柱', { 'data-act': 'edit', title: '排错了可以改四柱，改完写回这个代码块' }) : null;
    const info = (o.info || edit) ? E('div', 'mp-info', [E('span', '', (o.info || []).join(' · ')), edit]) : null;
    const warn = o.warn.map(w => E('div', 'mp-warn', w));
    let cand = null;
    if (o.cands) {
      const sx = o.sex === '坤' ? '女' : '男';
      const items = o.cands.length
        ? [...o.cands.map(c => opt.editable ? E('a', 'mp-add', `${c.slice(0, 10)} ${hourName(c.slice(11))}`, { 'data-line': `公历 ${c} ${sx}` }) : E('span', '', `${c.slice(0, 10)} ${hourName(c.slice(11))}`)),
          E('div', 'mp-note', (opt.editable ? '点一个日期，就在代码块里补上出生时间，排出起运和流年。' : '') + '时刻取时辰中点，起运可能差几天。')]
        : [E('div', 'mp-note', !monthsOf(o.pl[0][0]).includes(o.pl[1]) ? '找不到：月柱不合五虎遁（年干定月干），四柱可能抄错了。'
          : !hoursOf(o.pl[2][0]).includes(o.pl[3]) ? '找不到：时柱不合五鼠遁（日干定时干），四柱可能抄错了。'
          : '1600 年以来没有这一天：年月日对不上，四柱可能抄错了。')];
      const range = o.candOld ? `${o.candOld} 年以来没有；往前找，${o.candBase} 年以来 ${o.cands.length} 个` : `${o.candBase} 年以来 ${o.cands.length} 个`;
      cand = E('details', 'mp-cand', [E('summary', '', `没写出生时间 · 符合这四柱的日期（${range}）`), ...items]);
    }
    const body = [info, ...warn, o.onlyYun ? null : yuanju(o), dayun(o), cand, link];
    if (!o.fold) return E('div', 'mp', body);
    return E('details', 'mp mp-fold', [E('summary', '', ['命盘 · ' + o.sex + '造 ', ...o.pl.flatMap((p, i) => i ? [' ', ...gzE(p)] : gzE(p))]), ...body]);
  }

  /* 命盘框标注（> [!bazi]）里的表：干支按五行上色；只写了天干地支两行时补上藏干一行 */
  const color = s => [...s].map(ch => cls(ch) ? col(ch) : esc(ch)).join('');
  /* 地支藏气写成十神简称（劫、印、财……），每个字按它那个藏干的五行上色。
     那一格写的是藏干本身（壬甲）、十神简称或空着，都按日干现算；写了别的就照原样 */
  function hiddenParts(dm, z, text = '') {
    text = String(text).replace(/\s/g, '');
    if (!GAN.includes(dm) || !CANG[z]) return null;
    const want = [...CANG[z]].map(g => SHORT[shishen(dm, g)]).join('');
    if (text && text !== want && text !== CANG[z]) return null;
    return [...CANG[z]].map(g => ({ g, cls: cls(g), title: `${g} ${shishen(dm, g)}`, text: SHORT[shishen(dm, g)] }));
  }
  function hiddenHtml(dm, z, text = '') {   // 网页版用（返回字符串）
    const ps = hiddenParts(dm, z, text);
    return ps ? ps.map(p => `<span class="${p.cls}" title="${p.title}">${p.text}</span>`).join('') : esc(String(text).replace(/\s/g, ''));
  }
  const hiddenText = (dm, z) => [...CANG[z]].map(g => SHORT[shishen(dm, g)]).join('');
  function paintTable(t) {
    const body = t.tBodies[0]; if (!body) return;
    const rows = [...body.rows]; if (rows.length < 2 || rows[0].cells.length !== 4 || rows[1].cells.length !== 4) return;
    const dm = rows[0].cells[2].textContent.trim(), zs = [...rows[1].cells].map(c => c.textContent.trim());
    if (!zs.every(z => CANG[z])) return;
    let hid = rows[2];
    if (!hid) { hid = body.insertRow(); zs.forEach(() => hid.insertCell()); }
    [...hid.cells].slice(0, 4).forEach((c, i) => {
      const ps = hiddenParts(dm, zs[i], c.textContent);
      if (ps) c.replaceChildren(...ps.map(p => E('span', p.cls, p.text, { title: p.title })));
    });
    for (const r of rows.slice(0, 2)) for (const td of r.cells) { const s = td.textContent.trim(); if (/^[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]$/.test(s)) td.replaceChildren(colE(s)); }
  }
  /* > [!bazi] 原局框的 Markdown */
  function calloutMd(pl, sex, extra = []) {
    const dm = pl[2][0];
    return [`> [!bazi]+ ${sex}造`, '> | 年柱 | 月柱 | 日柱 | 时柱 |', '> | :-: | :-: | :-: | :-: |',
      `> | ${pl.map(p => p[0]).join(' | ')} |`, `> | ${pl.map(p => p[1]).join(' | ')} |`, `> | ${pl.map(p => hiddenText(dm, p[1])).join(' | ')} |`,
      ...(extra.length ? ['>', ...extra.map(e => '> ' + e)] : [])].join('\n');
  }
  const api = { renderEl, parse, shishen, nayin, stage, kong, yearGZ, color, paintTable, hiddenHtml, hiddenText, cang: z => CANG[z],
    useLib: l => { LIB = l; }, hasLib: () => !!lib(), DEF, idx60, all60, monthsOf, hoursOf, candidates, fromDate, parseDate, calloutMd, LMONTH, LDAY, GAN, ZHI, cls };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Mingpan = api;
})(typeof window !== 'undefined' ? window : this);
