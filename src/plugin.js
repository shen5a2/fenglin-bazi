/* Obsidian 插件「风林八字排盘」（市场名 Fenglin BaZi，id: fenglin-bazi）的外壳：代码块渲染、插入命盘、改四柱、设置。
   build_plugin.py 把 lunar.js（历法库）、mingpan.js（排盘和画盘）和这个文件拼成 main.js。
   这里能用的：Mingpan（mingpan.js 的接口）、obsidian 模块。 */
const { Plugin, Modal, Notice, PluginSettingTab, Setting, MarkdownView } = require('obsidian');

const DEFAULTS = { zi: '1', yun: '1', base: '1900', lon: '', callout: true };
const PILLAR_LINE = /^\s*(?:四柱|[乾坤男女][造命]?)[:：]?\s*[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥](?:\s+\S\S){3}\s*$/;
const DATE_LINE = /^\s*(公历|农历)/;

/* 小工具：建 DOM */
function h(tag, attrs = {}, kids = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(kids)) if (c) e.append(c);
  return e;
}
const sel = (opts, value, onchange) => {
  const s = h('select', { onchange: () => onchange(s.value) });
  for (const o of opts) { const [v, t] = Array.isArray(o) ? o : [o, o]; s.append(h('option', { value: v, text: t, selected: v === value })); }
  return s;
};
const seg = (opts, value, onpick) => h('div', { class: 'mp-seg' }, opts.map(o => h('button', { text: o, class: o === value ? 'on' : '', onclick: () => onpick(o) })));

/* 四柱选择：年、日从六十甲子里选；月按年干（五虎遁）、时按日干（五鼠遁）只列合规的 12 个 */
function pillarPicker(pl, onchange) {
  const box = h('div', { class: 'mp-pls' });
  const names = ['年柱', '月柱', '日柱', '时柱'];
  const draw = () => {
    box.empty();
    pl.forEach((p, i) => {
      let opts = i === 1 ? Mingpan.monthsOf(pl[0][0]) : i === 3 ? Mingpan.hoursOf(pl[2][0]) : Mingpan.all60;
      opts = opts.map(x => [x, x]);
      if (!opts.some(o => o[0] === p)) opts.unshift([p, p + '（不合' + (i === 1 ? '五虎遁' : '五鼠遁') + '）']);
      const s = sel(opts, p, v => {
        pl[i] = v;
        // 改了年柱/日柱：月柱/时柱换成同一地支的合规干支
        if (i === 0 || i === 2) { const j = i + 1, list = i === 0 ? Mingpan.monthsOf(v[0]) : Mingpan.hoursOf(v[0]); pl[j] = list.find(x => x[1] === pl[j][1]) || pl[j]; }
        draw(); onchange(pl);
      });
      s.className = Mingpan.cls(p[0]);
      box.append(h('div', {}, [h('div', { text: names[i] }), s]));
    });
  };
  draw();
  return box;
}

/* 插入命盘 */
class InsertModal extends Modal {
  constructor(plugin, editor) {
    super(plugin.app); this.plugin = plugin; this.editor = editor;
    const s = plugin.settings;
    this.st = { mode: '公历', sex: '男', date: '', time: '', zhi: '', ly: '', lm: '1', leap: false, ld: '1',
      zi: String(s.zi), yun: String(s.yun), lon: s.lon || '', dst: false, pl: ['甲子', '丙寅', '甲子', '甲子'], manual: false, cand: '', callout: !!s.callout };
  }
  onOpen() { this.modalEl.addClass('mp-modal'); this.titleEl.setText('插入命盘'); this.draw(); }
  onClose() { this.contentEl.empty(); }
  dateLine() {
    const t = this.st, tm = t.zhi || t.time;
    if (t.mode === '公历') return t.date && tm ? `公历 ${t.date} ${tm}` : '';
    if (t.mode === '农历') return t.ly && tm ? `农历 ${t.ly} ${t.leap ? '闰' : ''}${Mingpan.LMONTH[t.lm - 1]}月${Mingpan.LDAY(+t.ld)} ${tm}` : '';
    return t.cand ? `公历 ${t.cand}` : '';
  }
  optLines() {
    const t = this.st, d = this.plugin.settings, out = [];
    if (t.zi !== String(d.zi)) out.push(t.zi === '2' ? '子时 当天' : '子时 次日');
    if (t.yun !== String(d.yun)) out.push(t.yun === '2' ? '起运 精确' : '起运 按天');
    if (String(t.lon) !== String(d.lon || '')) out.push(t.lon ? `经度 ${t.lon}` : '经度 0');
    if (t.dst) out.push('夏令时');
    return out;
  }
  /* 按当前输入算四柱（没人工改过时跟着算） */
  compute() {
    const t = this.st;
    if (t.mode === '四柱') return { ok: true };
    const dl = this.dateLine(); if (!dl) return { ok: false, msg: '填好出生日期和时间（或时辰）后自动排四柱' };
    const o = Mingpan.parse(`${dl} ${t.sex}\n${this.optLines().join('\n')}`, this.plugin.def());
    if (o.err) return { ok: false, msg: o.err };
    this.calc = o.pl.slice();
    if (!t.manual) t.pl = o.pl.slice();
    return { ok: true };
  }
  src(forInsert) {
    const t = this.st, dl = this.dateLine(), lines = [];
    if (dl) lines.push(`${dl} ${t.sex}`, ...this.optLines(), `四柱 ${t.pl.join(' ')}`);
    else lines.push(`${t.sex === '女' ? '坤' : '乾'}造 ${t.pl.join(' ')}`);
    if (forInsert && t.callout) lines.push('只排大运');
    return lines.join('\n');
  }
  draw() {
    const t = this.st, c = this.contentEl; c.empty();
    const redraw = () => this.draw();
    // 输入框只刷新下面的四柱和预览，不重建输入框（日期框边输边触发 change，重建会把没输完的字冲掉）
    const set = (k, v) => {
      t[k] = v; if (t.mode !== '四柱') t.manual = false;
      if (k === 'zhi') c.querySelectorAll('input[type=time]').forEach(i => { i.disabled = !!v; });
      this.refresh();
    };
    c.append(h('div', { class: 'mp-row' }, [h('label', { text: '按什么排' }), seg(['公历', '农历', '四柱'], t.mode, v => { t.mode = v; t.manual = false; t.cand = ''; redraw(); })]));
    c.append(h('div', { class: 'mp-row' }, [h('label', { text: '性别' }), seg(['男', '女'], t.sex, v => { t.sex = v; redraw(); })]));
    const zhiSel = sel([['', '按钟点'], ...'子丑寅卯辰巳午未申酉戌亥'.split('').map(z => [z + '时', z + '时']), ['晚子时', '晚子时（23点后）']], t.zhi, v => set('zhi', v));
    if (t.mode === '公历') {
      c.append(h('div', { class: 'mp-row' }, [h('label', { text: '出生' }),
        h('input', { type: 'date', value: t.date, onchange: e => set('date', e.target.value) }),
        h('input', { type: 'time', value: t.time, disabled: !!t.zhi, onchange: e => set('time', e.target.value) }), zhiSel]));
    } else if (t.mode === '农历') {
      c.append(h('div', { class: 'mp-row' }, [h('label', { text: '出生' }),
        h('input', { type: 'number', placeholder: '年，如 1990', value: t.ly, class: 'mp-w7', onchange: e => set('ly', e.target.value) }),
        sel(Mingpan.LMONTH.map((m, i) => [String(i + 1), m + '月']), String(t.lm), v => set('lm', v)),
        h('label', { class: 'mp-tip' }, [h('input', { type: 'checkbox', checked: t.leap, onchange: e => set('leap', e.target.checked) }), ' 闰月']),
        sel(Array.from({ length: 30 }, (_, i) => [String(i + 1), Mingpan.LDAY(i + 1)]), String(t.ld), v => set('ld', v))]));
      c.append(h('div', { class: 'mp-row' }, [h('label', { text: '时间' }), h('input', { type: 'time', value: t.time, disabled: !!t.zhi, onchange: e => set('time', e.target.value) }), zhiSel]));
    }
    if (t.mode !== '四柱') {
      const adv = h('details', { open: t.zi !== String(this.plugin.settings.zi) || t.yun !== String(this.plugin.settings.yun) || t.dst || undefined }, [h('summary', { text: '子时、起运、真太阳时、夏令时' })]);
      adv.append(h('div', { class: 'mp-row' }, [h('label', { text: '晚子时' }), sel([['1', '日柱算次日（23点换日）'], ['2', '日柱算当天（分早晚子时）']], t.zi, v => set('zi', v))]));
      adv.append(h('div', { class: 'mp-row' }, [h('label', { text: '起运' }), sel([['1', '按天和时辰折算'], ['2', '按分钟精确折算']], t.yun, v => set('yun', v))]));
      adv.append(h('div', { class: 'mp-row' }, [h('label', { text: '经度' }), h('input', { type: 'number', step: '0.1', placeholder: '空着＝不用真太阳时', value: t.lon, class: 'mp-w12', onchange: e => set('lon', e.target.value) })]));
      adv.append(h('div', { class: 'mp-row' }, [h('label', { text: '夏令时' }), h('label', { class: 'mp-tip' }, [h('input', { type: 'checkbox', checked: t.dst, onchange: e => set('dst', e.target.checked) }), ' 1986–1991 年夏天的钟表时间，减 1 小时'])]));
      c.append(adv);
    }
    this.dyn = h('div'); c.append(this.dyn);
    this.insBtn = h('button', { text: '插入', class: 'mod-cta', onclick: () => this.insert() });
    c.append(h('div', { class: 'mp-btns' }, [h('button', { text: '取消', onclick: () => this.close() }), this.insBtn]));
    this.refresh();
  }
  /* 四柱、提示、预览：随输入刷新 */
  refresh() {
    const t = this.st, c = this.dyn, redraw = () => this.refresh();
    c.empty();
    const r = this.compute();
    if (t.mode === '四柱' || r.ok)
      c.append(h('div', { class: 'mp-row' }, [h('label', { text: '四柱' }), h('div', { class: 'mp-grow' }, [pillarPicker(t.pl, () => { if (t.mode !== '四柱') t.manual = true; else t.cand = ''; redraw(); })])]));
    if (t.mode === '四柱') {
      const cands = Mingpan.candidates(t.pl, +t.zi, +this.plugin.settings.base || 1900) || [];
      c.append(h('div', { class: 'mp-row' }, [h('label', { text: '出生日期' }),
        sel([['', cands.length ? '不选（只排大运，没有流年）' : '找不到符合的日期'], ...cands.map(x => [x, x.slice(0, 10) + ' ' + (x.slice(11) === '23:00' ? '晚子时' : '子丑寅卯辰巳午未申酉戌亥'[Math.floor((+x.slice(11, 13) + 1) / 2) % 12] + '时')])], t.cand, v => { t.cand = v; redraw(); }),
        h('span', { class: 'mp-tip', text: '选了才能排起运和流年；时刻取时辰中点' })]));
    } else if (r.ok) {
      c.append(h('div', { class: 'mp-tip' + (t.manual ? ' changed' : '') }, t.manual
        ? ['已人工修改；按出生时间算出来是 ' + this.calc.join(' ') + '　', h('a', { text: '恢复', href: '#', onclick: e => { e.preventDefault(); t.manual = false; redraw(); } })]
        : ['上面是按出生时间算出的四柱；排错了可以直接改']));
    } else c.append(h('div', { class: 'mp-tip', text: r.msg }));
    c.append(h('div', { class: 'mp-row' }, [h('label', { class: 'mp-tip' }, [h('input', { type: 'checkbox', checked: t.callout, onchange: e => { t.callout = e.target.checked; } }), ' 上面加命盘框（> [!bazi]，不装插件也能看原局）'])]));
    const ready = t.mode === '四柱' || r.ok;
    c.append(h('div', { class: 'mp-prev' }, ready ? [Mingpan.renderEl(this.src(false), { def: this.plugin.def() })] : []));
    this.insBtn.disabled = !ready;
  }
  insert() {
    const t = this.st, o = Mingpan.parse(this.src(false), this.plugin.def());
    if (o.err) { new Notice(o.err); return; }
    const sx = t.sex === '女' ? '坤' : '乾';
    let out = '';
    if (t.callout) out += Mingpan.calloutMd(t.pl, sx, o.info ? [o.info.slice(0, 2).join(' · ')] : []) + '\n\n';
    out += '```bazi\n' + this.src(true) + '\n```\n';
    const ed = this.editor, cur = ed.getCursor(), line = ed.getLine(cur.line);
    ed.replaceSelection((line.trim() ? '\n\n' : '') + out);
    this.close();
  }
}

/* 改四柱：写回代码块（和上面紧挨着的 > [!bazi] 命盘框） */
class EditModal extends Modal {
  constructor(plugin, o, hasDate, save) { super(plugin.app); this.o = o; this.hasDate = hasDate; this.save = save; this.pl = o.pl.slice(); this.sex = o.sex === '坤' ? '女' : '男'; }
  onOpen() { this.modalEl.addClass('mp-modal'); this.titleEl.setText('改四柱'); this.draw(); }
  onClose() { this.contentEl.empty(); }
  draw() {
    const c = this.contentEl; c.empty();
    c.append(h('div', { class: 'mp-row' }, [h('label', { text: '性别' }), seg(['男', '女'], this.sex, v => { this.sex = v; this.draw(); })]));
    c.append(h('div', { class: 'mp-row' }, [h('label', { text: '四柱' }), h('div', { class: 'mp-grow' }, [pillarPicker(this.pl, () => this.draw())])]));
    c.append(h('div', { class: 'mp-tip', text: this.hasDate ? '保存后写成「四柱 …」一行，以后以它为准；起运仍按出生时间算。' : '保存后改写代码块里的四柱那一行。' }));
    const btns = [h('button', { text: '取消', onclick: () => this.close() })];
    if (this.hasDate) btns.push(h('button', { text: '恢复按出生时间算', onclick: () => { this.save(null, this.sex); this.close(); } }));
    btns.push(h('button', { text: '保存', class: 'mod-cta', onclick: () => { this.save(this.pl, this.sex); this.close(); } }));
    c.append(h('div', { class: 'mp-btns' }, btns));
  }
}

class MpSettings extends PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin; }
  display() {
    const c = this.containerEl, p = this.plugin, s = p.settings, save = () => p.saveData(s);
    c.empty();
    c.createEl('p', { text: '这里是默认值；单个命盘可以在代码块里另写（子时 当天、起运 精确、经度 116.4、反推 1800）。' });
    new Setting(c).setName('晚子时（23 点后）').setDesc('日柱算次日，还是算当天（分早晚子时）')
      .addDropdown(d => d.addOptions({ 1: '算次日（23 点换日）', 2: '算当天' }).setValue(String(s.zi)).onChange(v => { s.zi = v; save(); }));
    new Setting(c).setName('起运岁数').setDesc('按天和时辰折算：3 天 1 岁、1 天 4 个月、1 个时辰 10 天；或按分钟精确折算')
      .addDropdown(d => d.addOptions({ 1: '按天和时辰', 2: '按分钟精确' }).setValue(String(s.yun)).onChange(v => { s.yun = v; save(); }));
    new Setting(c).setName('默认经度').setDesc('填了就按真太阳时排（如北京 116.4）；空着不换算')
      .addText(t => t.setPlaceholder('空着').setValue(s.lon || '').onChange(v => { s.lon = v.trim(); save(); }));
    new Setting(c).setName('按四柱推日期，从哪年找起')
      .addText(t => t.setValue(String(s.base)).onChange(v => { s.base = v.trim() || '1900'; save(); }));
    new Setting(c).setName('插入时默认加命盘框').setDesc('在大运流年上面加一个 > [!bazi] 原局框，不装插件也能看')
      .addToggle(t => t.setValue(!!s.callout).onChange(v => { s.callout = v; save(); }));
  }
}

module.exports = class FenglinBaziPlugin extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.addSettingTab(new MpSettings(this.app, this));
    this.registerMarkdownPostProcessor(el => {
      el.querySelectorAll('.callout[data-callout="bazi"] table').forEach(t => Mingpan.paintTable(t));
    });
    this.registerMarkdownCodeBlockProcessor('bazi', (src, el, ctx) => this.drawBlock(src, el, ctx));
    const open = editor => new InsertModal(this, editor).open();
    this.addCommand({ id: 'insert', name: '插入命盘（公历/农历/四柱）', editorCallback: open });
    this.addRibbonIcon('scroll-text', '插入命盘', () => {
      const v = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (!v || v.getMode() !== 'source') { new Notice('先打开一篇笔记并切到编辑状态，再插入命盘'); return; }
      open(v.editor);
    });
  }
  def() { const s = this.settings; return { zi: +s.zi || 1, yun: +s.yun || 1, base: +s.base || 1900, lon: +s.lon || 0 }; }
  drawBlock(src, el, ctx) {
    el.empty();
    el.append(Mingpan.renderEl(src, {
      def: this.def(), editable: true,
      link: l => { const t = l.slice(2, -2); return createEl('a', { cls: 'internal-link mp-link', text: '看原书的盘 ↗', href: t, attr: { 'data-href': t } }); }
    }));
    el.querySelectorAll('a.mp-link').forEach(a => a.addEventListener('click', e => {
      e.preventDefault(); this.app.workspace.openLinkText(a.dataset.href, ctx.sourcePath, e.metaKey || e.ctrlKey);
    }));
    el.querySelectorAll('a.mp-add').forEach(a => a.addEventListener('click', e => {
      e.preventDefault(); this.editBlock(el, ctx, ls => [a.dataset.line, ...ls]);
    }));
    const eb = el.querySelector('[data-act="edit"]');
    if (eb) eb.addEventListener('click', e => {
      e.preventDefault();
      const o = Mingpan.parse(src, this.def());
      if (o.err || !o.pl.length) { new Notice('先把代码块里的错误改好'); return; }
      const hasDate = src.split('\n').some(l => DATE_LINE.test(l));
      new EditModal(this, o, hasDate, (pl, sex) => this.editBlock(el, ctx, ls => {
        ls = ls.filter(l => !PILLAR_LINE.test(l));
        const di = ls.findIndex(l => DATE_LINE.test(l));
        if (di >= 0) {
          ls[di] = ls[di].replace(/\s*(男|女|乾造?|坤造?)\s*$/, '') + ' ' + sex;
          if (pl) ls.splice(di + 1, 0, `四柱 ${pl.join(' ')}`);
        } else if (pl) ls.unshift(`${sex === '女' ? '坤' : '乾'}造 ${pl.join(' ')}`);
        return ls;
      }, pl || Mingpan.parse(src.split('\n').filter(l => !PILLAR_LINE.test(l)).join('\n'), this.def()).pl, sex)).open();
    });
  }
  /* 改代码块正文；顺带把紧挨在上面的 > [!bazi] 命盘框换成新四柱 */
  async editBlock(el, ctx, fn, pl, sex) {
    const info = ctx.getSectionInfo(el);
    const file = this.app.vault.getFileByPath(ctx.sourcePath);
    if (!info || !file) { new Notice('找不到这个代码块的位置，请切到编辑状态手动改'); return; }
    await this.app.vault.process(file, data => {
      const ls = data.split('\n');
      if (!/^\s*```+\s*bazi/.test(ls[info.lineStart] || '')) { new Notice('代码块位置变了，请重新打开笔记再试'); return data; }
      const body = ls.slice(info.lineStart + 1, info.lineEnd);
      ls.splice(info.lineStart + 1, info.lineEnd - info.lineStart - 1, ...fn(body));
      if (pl) {
        let k = info.lineStart - 1;
        while (k >= 0 && !ls[k].trim()) k--;
        let cs = k; while (cs >= 0 && /^>/.test(ls[cs])) cs--; cs++;
        if (cs <= k && /^>\s*\[!bazi\]/.test(ls[cs]) && /^>\s*\|/.test(ls[cs + 5] || '')) {
          const fresh = Mingpan.calloutMd(pl, sex === '女' ? '坤' : '乾').split('\n');
          ls.splice(cs, 6, ls[cs].replace(/(乾|坤)造/, fresh[0].match(/(乾|坤)造/)[0]), ...fresh.slice(1));
        }
      }
      return ls.join('\n');
    });
  }
};
