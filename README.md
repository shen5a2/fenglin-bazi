# Fenglin BaZi 风林八字排盘

An Obsidian plugin for Chinese BaZi (Four Pillars of Destiny) charts. Enter a Gregorian or Chinese lunar birth date — or just the four pillars — and get the natal chart, the age at which the luck pillars start, the ten-year luck pillars and the annual pillars. Works offline, on desktop and mobile. The interface is in Chinese.

![Natal chart with luck and annual pillars](https://raw.githubusercontent.com/shen5a2/fenglin-bazi/main/screenshots/1-chart.png)
![Insert dialog](https://raw.githubusercontent.com/shen5a2/fenglin-bazi/main/screenshots/2-insert.png)
![Matching birth dates from four pillars](https://raw.githubusercontent.com/shen5a2/fenglin-bazi/main/screenshots/3-pillars.png)

## Features

- Chart from a Gregorian date, a Chinese lunar date (leap months supported) or the four pillars directly.
- Year pillar changes at Lichun and month pillars at the solar terms, both to the minute.
- Optional true solar time (by longitude) and China daylight saving time (1986–1991).
- If the computed pillars are wrong, correct them by hand; if you only know the pillars, the plugin lists matching birth dates to choose from.
- The natal chart is inserted as a plain Markdown callout, readable even without the plugin.

## Installation

1. In Obsidian, open **Settings → Community plugins** and turn off Restricted mode.
2. Click **Browse**, search for **Fenglin BaZi**, then click **Install** and **Enable**.

Manual install: download `main.js`, `manifest.json` and `styles.css` from the latest [release](https://github.com/shen5a2/fenglin-bazi/releases) into `<your vault>/.obsidian/plugins/fenglin-bazi/`, reload Obsidian and enable the plugin.

## Usage

- Open the command palette (Ctrl/Cmd+P) and run **插入命盘** (Insert chart), or click the scroll icon in the left ribbon. Choose Gregorian / lunar / pillars, fill in the birth date, time and sex, then click 插入 (Insert).
- Or write a code block by hand:

````
```bazi
公历 1990-10-15 14:30 男
```
````

`公历` = Gregorian date, `农历` = lunar date, `男` / `女` = male / female. The "改四柱" button on a chart lets you edit the pillars; changes are written back to the note.

---

# 中文说明

在 Obsidian 笔记里排八字：按**公历、农历或四柱**排出原局、起运岁数、交运日期、大运和流年。排错了可以人工改四柱；只有四柱时，能列出符合的出生日期供选择。电脑和手机都能用，不联网。

## 安装

1. Obsidian「设置 → 第三方插件」，关掉「安全模式（限制模式）」。
2. 点「浏览」，搜 **Fenglin BaZi**（市场只收英文名），安装后启用。

手动安装：从 [Release](https://github.com/shen5a2/fenglin-bazi/releases) 下载 `main.js`、`manifest.json`、`styles.css`，放进 `库/.obsidian/plugins/fenglin-bazi/`，重新加载 Obsidian 后启用。

## 插入命盘

编辑笔记时，命令面板（Ctrl/Cmd+P）搜「插入命盘」，或点左侧栏的卷轴图标：

1. 选**公历 / 农历 / 四柱**，填出生日期和时间（只知道时辰也行），选男女。
2. 表里会自动排出四柱；排错了直接在下拉框里改（月柱按五虎遁、时柱按五鼠遁只列合规的）。
3. 选「四柱」时，下面列出符合这四柱的出生日期；选一个才能排起运和流年，不选就只排大运。
4. 点「插入」：上面一个 `> [!bazi]` 原局框（纯 Markdown，不装插件也能看），下面一个 `bazi` 代码块显示大运流年。

插入后，代码块右上角的「改四柱」可以改四柱和男女，保存后会写回笔记，上面的原局框也跟着改。

## 手写代码块

````
```bazi
公历 1990-10-15 14:30 男
```
````

也可以写：

```
农历 1990 八月廿七 未时 男        闰月写「闰四月」
农历 1990-8-27 14:30 女
乾造 庚午 丙戌 乙亥 丙子           只有四柱；也可写「女 己巳 丁卯 乙亥 己卯」
```

可加的行（都可省）：

| 写法 | 作用 |
|---|---|
| `四柱 庚午 丙戌 癸丑 己未` | 和出生时间一起写时，以这一行为准（人工改正），起运仍按出生时间算 |
| `子时 当天` | 23 点后的晚子时，日柱算当天（默认算次日） |
| `起运 精确` | 起运按分钟折算（默认按天和时辰：3 天 1 岁、1 天 4 个月、1 个时辰 10 天） |
| `经度 116.4` | 按出生地经度换成真太阳时 |
| `夏令时` | 1986–1991 年夏令时期间的钟表时间，减 1 小时 |
| `反推 1800` | 按四柱推日期时从哪年找起（默认 1900） |
| `标出 庚寅运 辛丑年` | 在表里标亮这些运、年 |
| `收起` | 整个框先收起 |
| `只排大运` | 不画原局（上面已经有原局框时用） |

## 排法

- 年柱以立春为界，月柱以十二节为界，都精确到分钟；日柱 23 点换日（可改）；时柱五鼠遁。
- 大运阳男阴女顺排、阴男阳女逆排；从出生数到下一个（或上一个）节折算起运岁数，给出交运日期。
- 流年按虚岁列在每步运下面；当前大运和今年的流年会框出来。

设置里可以改默认的子时、起运算法、经度、推日期的起始年，以及插入时要不要加原局框。

## 致谢

历法计算用 [lunar-javascript](https://github.com/6tail/lunar-javascript)（MIT），见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 开发

源码在 `src/`（`bazi.js` 排盘画盘，`plugin.js` 插件外壳，`lunar.js` 历法库），`node build.mjs` 生成 `main.js`。推一个和 `manifest.json` 版本号相同的带说明标签（如 `git tag -a 1.2.2 -m "更新说明"`），GitHub Actions 会自动建 Release，写上说明，附上 `main.js`、`manifest.json`、`styles.css` 并加来源证明。
