/* ============================================================
   《声纹里的红色信》交互脚本
   ------------------------------------------------------------
   目录
   0. 工具函数 / 本地存储
   1. 史料数据（全部标注来源与“摘录/整理”状态）
   2. 背景飘落信纸碎片
   3. 声纹可视化 Wave
   4. 页面路由 / 目录抽屉
   5. 模块 0 长按拆信
   6. 模块 1 历史原信
   7. 模块 2 当代心声（文字 + 录音）
   8. 模块 3 双声纹交汇
   9. 模块 4 AI 先辈叙谈（预设 + 受限自由提问）
   10. 模块 5 档案馆（馆藏 / 溯源）
   11. 模块 6 纪念信笺导出
   12. 启动
   ============================================================ */

/* ========== 0. 工具函数 / 本地存储 ========== */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 兼容旧版浏览器：roundRect 兜底 */
if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rr = Math.min(typeof r === 'number' ? r : 0, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + rr, y);
    this.arcTo(x + w, y, x + w, y + h, rr);
    this.arcTo(x + w, y + h, x, y + h, rr);
    this.arcTo(x, y + h, x, y, rr);
    this.arcTo(x, y, x + w, y, rr);
    this.closePath();
  };
}

const KEY = 'shengwen_hongse_v1';
const Store = {
  data: {
    savedLetters: [],   // 已存入档案的家书卡片 id
    selfLetter: null,   // { text, audio(dataURL), duration, ts }
    consent: false,
    pending: [],        // 待人工审核的授权提交（演示版仅记录在本机）
    mergedSeed: null,
    mergedAt: null
  },
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) Object.assign(this.data, JSON.parse(raw));
    } catch (e) { /* 忽略损坏数据 */ }
  },
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
      return true;
    } catch (e) {
      toast('本地存储空间不足，本次录音可能未能保存');
      return false;
    }
  }
};

/* 取当前的“我的心声”：优先已保存记录，其次输入框中尚未保存的文字 */
function currentSelf() {
  const saved = Store.data.selfLetter;
  if (saved && (saved.text || saved.audio)) return saved;
  const typedEl = document.getElementById('selfText');
  const typed = typedEl ? typedEl.value.trim() : '';
  if (typed) return { text: typed, audio: null, duration: 0, ts: 0 };
  return null;
}

/* ========== 1. 史料数据 ==========
   说明：以欧阳洪长 1934 年家书为主信，钟凌椿、刘兴发为备选。
   所有文本仅呈现公开史料中被反复引述的关键句与史实摘要，
   卡片与弹窗内均标注“摘录/整理”，不虚构具体情节，不冒充原件。 */
const LETTERS = [
  {
    id: 'ouyang',
    tab: '欧阳洪长',
    tabSub: '1934 · 主信',
    name: '欧阳洪长',
    no: '001',
    source: '据公开出版的红色家书文献整理',
    cards: [
      {
        id: 'oy-1',
        title: '写给父母的家书',
        meta: '1934年 · 中央红军战略转移途中',
        badge: '主信 · 摘录',
        excerpt: '“儿在外一切安好……请勿挂念。”',
        body: [
          { t: '父母大人膝下：' },
          { t: '儿在外一切安好，衣食有着，请勿挂念。', hl: true },
          { t: '家中田里活计，望兄长多多照应，莫要挂心于我。' },
          { gap: true },
          { t: '待得太平日子，儿便回家，与家人团聚。', hl: true },
          { note: '本页为演示版摘录：只呈现公开史料中反复被引述的关键句与大意，未逐字复原全文；正式发布前须依据权威出版物与原件逐字核校。' }
        ],
        context: `
          <h4>一、这封信写在哪一年</h4>
          <p>1934年10月，中央红军主力8.6万余人从江西于都河畔出发，开始战略转移，随后踏上长征。这封家书就写在这一年队伍辗转行军的背景之下。</p>
          <h4>二、信要怎样寄回家</h4>
          <p>战地家书大多无法通过正常邮政投递，只能托交通员、地下交通站或返乡的同志辗转带出。邮路时常中断，一封信能否送到家人手中，写信的人自己也说不准。</p>
          <h4>三、为什么只有短短几句</h4>
          <p>行军途中纸张稀缺、时间零碎，写信往往借宿营或短暂休整的间隙完成。字少，不是话少，而是能写下的机会太少。</p>
          <h4>四、史实边界</h4>
          <p>本页只陈述有公开史料支撑的年代与行军背景，不虚构具体战斗情节、不补写书信原文、不替历史人物设计对白。</p>
          <p class="src">参考：中共中央党史和文献研究院、中央档案馆、中国国家博物馆、中国人民革命军事博物馆等公开资料；具体出版物版本请在项目史料页核对。</p>
        `
      },
      {
        id: 'oy-2',
        title: '同柜史料 · 1934年的邮路',
        meta: '背景卡 · 非书信原文',
        badge: '背景说明',
        excerpt: '“一封信从战地到家中，往往要经过许多人的手，也可能永远到不了。”',
        body: [
          { t: '这不是一封家书的原文，而是理解家书为何珍贵的背景说明。' },
          { t: '1934年前后，红军部队处于连续行军与作战状态，正常邮路难以保障。家书多依靠交通员、地下交通站、地方党组织或返乡人员辗转传递。', hl: true },
          { t: '正因如此，留存至今的战地家书数量有限；能读到的一纸平安，本身就是幸存下来的证据。' },
          { note: '本卡为史实背景说明，不属于书信原文，引用时请勿作为家书内容。' }
        ],
        context: `
          <h4>邮路为什么难</h4>
          <ul>
            <li>部队频繁转移，收信地址无法固定；</li>
            <li>国民党军队封锁、检查，信件容易被截留；</li>
            <li>纸张、笔墨、邮资都属稀缺物资；</li>
            <li>写信人随时可能投入战斗，信件常常写不完。</li>
          </ul>
          <p>这些困难，正是“纸短情长”四个字在当年最具体的重量。</p>
          <p class="src">参考：中央档案馆等公开出版的红色家书文献中的通邮背景说明。</p>
        `
      }
    ]
  },
  {
    id: 'zhaoyiman',
    tab: '赵一曼',
    tabSub: '1936 · 真人原声',
    name: '赵一曼',
    no: '002',
    source: '据公开出版的红色家书文献整理',
    cards: [
      {
        id: 'zym-1',
        audio: 'assets/audio/zym-1.m4a',
        title: '就义前写给儿子的信',
        meta: '1936年8月2日 · 押往刑场的火车上',
        badge: '名篇 · 真人朗读',
        excerpt: '“母亲不用千言万语来教育你，就用实行来教育你。”',
        body: [
          { t: '宁儿：' },
          { t: '母亲对于你没有能尽到教育的责任，实在是遗憾的事情。', hl: true },
          { t: '母亲因为坚决地做了反满抗日的斗争，今天已经到了牺牲的前夕了。' },
          { t: '母亲和你在生前是永久没有再见的机会了。希望你，宁儿啊！赶快成人，来安慰你地下的母亲！' },
          { gap: true },
          { t: '我最亲爱的孩子啊！母亲不用千言万语来教育你，就用实行来教育你。', hl: true },
          { t: '在你长大成人之后，希望不要忘记你的母亲是为国而牺牲的！' },
          { note: '本信为赵一曼 1936 年 8 月 2 日就义前所写，据公开出版物收录文本呈现；「聆听家书朗读」为真人朗读录音。' }
        ],
        context: `
          <h4>一、这封信写在哪一年</h4>
          <p>1936年8月2日，赵一曼被押往珠河（今黑龙江尚志）刑场。在火车上，她写下这封给儿子陈掖贤（小名“宁儿”）的遗书。</p>
          <h4>二、她是谁</h4>
          <p>赵一曼，原名李坤泰，1905年生于四川宜宾。她曾任东北人民革命军第三军一师二团政治委员，群众称她“李姐”“红衣白马女政委”。1935年11月负伤被俘，1936年8月2日就义，年仅31岁。</p>
          <h4>三、为什么信里反复说“母亲”</h4>
          <p>写信时，她的儿子还未成年。这封信不是写给组织的，只写给一个孩子：一位母亲在生命最后的时刻，把“为什么离开”讲给儿子听。</p>
          <h4>四、史实边界</h4>
          <p>信件文本据公开出版物收录版本；本页不虚构书信之外的对话与情节。</p>
          <p class="src">参考：中央档案馆、中国人民革命军事博物馆、中共党史公开资料及公开出版的红色家书文献。</p>
        `
      },
      {
        id: 'zym-2',
        audio: 'assets/audio/zym-2.m4a',
        title: '赵一曼 · 从宜宾到珠河',
        meta: '1905—1936 · 生平与就义',
        badge: '背景 · 真人录音',
        excerpt: '从大家闺秀到“红衣白马”的女政委，她只活了三十一年。',
        body: [
          { t: '赵一曼，原名李坤泰，1905年出生于四川宜宾一个较富裕的家庭。' },
          { t: '1926年加入中国共产党，后赴莫斯科中山大学学习，回国后在上海、江西等地从事地下工作。', hl: true },
          { t: '九一八事变后，她到东北工作，任东北人民革命军第三军一师二团政治委员，在珠河一带组织抗日游击斗争。' },
          { t: '1935年11月，她在与日军作战中负伤被俘。1936年8月2日，于珠河就义，年仅31岁。', hl: true },
          { note: '本卡为史实背景说明，不属于书信原文；录音为赵一曼相关题材的真人录音片段。' }
        ],
        context: `
          <h4>一、名字的来历</h4>
          <p>“赵一曼”是她在东北从事抗日工作时的化名。她的原名李坤泰，四川宜宾人。</p>
          <h4>二、珠河在哪里</h4>
          <p>珠河即今天的黑龙江省尚志市。1930年代，这里是东北抗日游击活动的重要区域之一。当地群众记得那位经常骑马、穿红衣的女政委，称她“红衣白马”。</p>
          <h4>三、被俘与就义</h4>
          <p>1935年11月，赵一曼在与日军作战中负伤被俘。她被关押期间受尽酷刑，始终没有吐露组织情况。1936年8月2日，她在珠河就义。</p>
          <h4>四、史实边界</h4>
          <p>本页只呈现公开史料可以确认的时间、地点与职务，不补写具体审讯细节。</p>
          <p class="src">参考：中央档案馆、中国人民革命军事博物馆、中共党史公开资料。</p>
        `
      }
    ]
  },
  {
    id: 'zhong',
    tab: '钟凌椿',
    tabSub: '备选 · 摘录',
    name: '钟凌椿',
    no: '003',
    source: '备选史料 · 公开出版物摘录位',
    cards: [
      {
        id: 'zl-1',
        title: '报平安的一页',
        meta: '1930年代 · 红军战士家书（备选）',
        badge: '备选 · 摘录',
        excerpt: '“……不必挂念……一切皆好……”',
        body: [
          { t: '（称呼与落款按公开出版物体例保留，演示版从略）' },
          { t: '……家中不必挂念，我在队伍上一切皆好……', hl: true },
          { t: '……待战事平定，自当回家探望……' },
          { gap: true },
          { note: '本封为备选史料，公开出版物以节选形式收录。演示版仅展示主题句与整理说明，原文全文与准确字句须按权威版本逐字录入后方可对外发布。' }
        ],
        context: `
          <h4>为什么把“报平安”放在最前面</h4>
          <p>在那个年代，家人最怕收到的不是坏消息，而是长久没有消息。一封报平安的家书，先安顿的是家里人的心。</p>
          <h4>史实边界</h4>
          <p>本页不介绍这封信的具体战斗背景，因为公开史料对相关细节的记载并不完整。宁可留白，也不补写。</p>
          <p class="src">参考：公开出版的红色家书类文献（备选史料，待与权威版本核校）。</p>
        `
      },
      {
        id: 'zl-2',
        title: '同柜史料 · 家书里的“平安”',
        meta: '背景卡 · 非书信原文',
        badge: '背景说明',
        excerpt: '在留存下来的战地家书中，“平安”“勿念”是出现频率极高的字眼。',
        body: [
          { t: '翻阅公开出版的红色家书，会发现一个反复出现的表达：报平安。' },
          { t: '写信的人未必真的安好，但只要还能提笔，就先把“我很好”送到家人眼前。', hl: true },
          { t: '这不是个别人的选择，而是一代人在极端处境下共同的表达方式。' },
          { note: '本卡为史实背景说明，不属于书信原文。' }
        ],
        context: `
          <h4>一个共同的表达</h4>
          <p>“平安”二字在家书中承担着双重功能：既是告知，也是安慰。它让远方的父母可以继续过日子，也让写信的人完成一次情感上的回家。</p>
          <p class="src">参考：公开出版的红色家书文献综合概述。</p>
        `
      }
    ]
  },
  {
    id: 'liu',
    tab: '刘兴发',
    tabSub: '备选 · 摘录',
    name: '刘兴发',
    no: '004',
    source: '备选史料 · 公开出版物摘录位',
    cards: [
      {
        id: 'lx-1',
        title: '托人带回的口信',
        meta: '1930年代 · 红军战士家书（备选）',
        badge: '备选 · 摘录',
        excerpt: '“……我在外很好，家中勿念……”',
        body: [
          { t: '（称呼与落款按公开出版物体例保留，演示版从略）' },
          { t: '……我在外很好，家中勿念……', hl: true },
          { t: '……望父母保重身体，勿以我为念……' },
          { gap: true },
          { note: '本封为备选史料，演示版仅呈现主题句与整理说明，未逐字复原全文；正式发布前须与权威版本核校。' }
        ],
        context: `
          <h4>“勿念”背后的分寸</h4>
          <p>“勿念”不是要求家人不想念，而是希望家人不要因为想念而受苦。短短两个字，把牵挂从自己身上挪开，放回家里。</p>
          <h4>史实边界</h4>
          <p>本页不补充信件之外的情节，也不虚构收信人的反应。</p>
          <p class="src">参考：公开出版的红色家书类文献（备选史料，待与权威版本核校）。</p>
        `
      },
      {
        id: 'lx-2',
        title: '同柜史料 · 一封信的重量',
        meta: '背景卡 · 非书信原文',
        badge: '背景说明',
        excerpt: '很多家书是在战斗间隙、行军休息时写的，字迹往往仓促。',
        body: [
          { t: '留存下来的家书原件，纸张大小不一，有的写在粗纸、账页背面，字迹仓促。' },
          { t: '这些细节提醒我们：它们不是从容写就的文章，而是从生死缝隙里挤出来的几句话。', hl: true },
          { note: '本卡为史实背景说明，不属于书信原文。' }
        ],
        context: `
          <h4>为什么字迹仓促</h4>
          <p>行军途中没有书桌，纸张铺在膝盖上；油灯昏暗，随时可能开拔。能写完已属不易，更谈不上誊抄。</p>
          <p class="src">参考：中央档案馆等公开出版的红色家书文献中的实物描述。</p>
        `
      }
    ]
  }
];

/* 溯源时间轴 / 地图节点（宏观史实） */
const TRACE = [
  {
    id: 'yudu', date: '1934.10', label: '江西于都 · 中央红军集结出发', x: 120, y: 250,
    title: '1934年10月 · 于都河畔',
    body: [
      '1934年10月，中央红军主力8.6万余人从江西于都河畔集结出发，开始战略转移，随后踏上长征。',
      '于都百姓曾拆下门板、床板架设浮桥，支援部队渡河。这一段经历，是理解“家书为何从江西寄出”的地理起点。'
    ],
    src: '参考：中共中央党史和文献研究院、于都中央红军长征集结出发历史博物馆公开资料。'
  },
  {
    id: 'xiangjiang', date: '1934.11—12', label: '湘江 · 突破第四道封锁线', x: 300, y: 210,
    title: '1934年11—12月 · 湘江战役',
    body: [
      '中央红军连续突破国民党军队设置的四道封锁线。湘江战役后，中央红军由出发时的8.6万余人减至3万余人。',
      '这是长征初期损失最为惨重的一段行程，也解释了为什么那一年的家书如此稀少而珍贵。'
    ],
    src: '参考：中共中央党史和文献研究院、中国人民革命军事博物馆公开资料。'
  },
  {
    id: 'zunyi', date: '1935.01', label: '贵州遵义 · 遵义会议', x: 450, y: 170,
    title: '1935年1月 · 遵义',
    body: [
      '1935年1月，中共中央政治局扩大会议在贵州遵义召开，在极端危急的历史关头，确立了毛泽东在党中央和红军的领导地位。',
      '此后部队继续北上，家书的传递依旧依赖交通员与地方组织。'
    ],
    src: '参考：中共中央党史和文献研究院公开资料。'
  },
  {
    id: 'songpan', date: '1935.08', label: '川西北 · 草地行军', x: 530, y: 130,
    title: '1935年8月 · 松潘草地',
    body: [
      '1935年8月，红军穿越川西北松潘草地。草地气候恶劣、补给困难，是长征中极为艰苦的一段路。',
      '在这样的环境里，纸张与笔墨都难以保存，能留下来的文字更显得沉重。'
    ],
    src: '参考：中共中央党史和文献研究院、中国人民革命军事博物馆公开资料。'
  },
  {
    id: 'wuqi', date: '1935.10', label: '陕北吴起镇 · 到达陕北', x: 600, y: 90,
    title: '1935年10月 · 吴起镇',
    body: [
      '1935年10月，中央红军到达陕北吴起镇，历时一年、行程约二万五千里的长征胜利结束。',
      '从于都出发时写下的那封家书，若真的寄到了家里，也许已经过去了很久很久。'
    ],
    src: '参考：中共中央党史和文献研究院公开资料。'
  }
];

/* 公开声信馆藏：仅展示“已授权 + 已审核”的匿名示例 */
const GALLERY = [
  { text: '妈，我在这边挺好的。加班是有点多，但同事都照顾我，你别担心。', meta: '匿名 · 26岁 · 深圳', tag: '已审核' },
  { text: '爸，体检结果出来了，没事。你少抽点烟，我过年尽量回去。', meta: '匿名 · 31岁 · 杭州', tag: '已审核' },
  { text: '今年可能回不去了，项目赶。等忙完这阵，我就回家吃你做的面。', meta: '匿名 · 24岁 · 北京', tag: '已审核' },
  { text: '我换了新工作，工资不高，但挺喜欢的。你们别嫌我折腾。', meta: '匿名 · 28岁 · 成都', tag: '已审核' },
  { text: '奶奶，我学会自己做饭了。你以前总说我照顾不好自己。', meta: '匿名 · 22岁 · 武汉', tag: '已审核' },
  { text: '其实那天我哭了，但电话里我说的是“我很好”。', meta: '匿名 · 34岁 · 西安', tag: '已审核' }
];

/* AI 预设回答：全部限定在史料能支撑的范围内 */
const PRESETS = [
  { key: 'situation', label: '聊聊写下这封家书的时候，身处怎样的境遇' },
  { key: 'why', label: '为什么要告诉家人“我一切都好”' },
  { key: 'hope', label: '心中对家人有着怎样的期盼' },
  { key: 'hearing', label: '回望家书，听听后世的心里话' }
];

const AI_BASE_SRC = '依据：1934年中央红军长征史实与公开出版的红色家书文献整理；AI形象为艺术演绎，非史料原文。';

function aiAnswer(key) {
  const self = currentSelf();
  const me = self && self.text ? self.text.trim() : '';
  switch (key) {
    case 'situation':
      return {
        text: [
          '1934年秋天，中央红军从江西于都出发，开始战略转移。队伍白天隐蔽、夜里行军，身后是追兵，前面是封锁线。',
          '写这封信的时候，他大概刚停下脚，借着一盏油灯，把纸铺在膝盖上。纸张很薄，能写的字不多。',
          '需要说明的是：这封信具体写在哪一站，公开史料并没有完整记载，我不能替历史补细节。能确认的是，那一年一封信要托交通员、交通站辗转送出，能不能寄到家里，谁也说不准。'
        ],
        src: AI_BASE_SRC
      };
    case 'why':
      return {
        text: [
          '因为在那个年代，一句“我很好”，是能寄回家里的最轻、也最重的东西。',
          '轻，是因为它只有几个字；重，是因为写下它的人，正身处生死未卜的战场。他不愿让父母在千里之外，为一个也许回不来的人日夜难安。',
          '报平安不是欺骗，是他能给家里的最后一点安稳。这一点，九十年前和今天，其实是一样的。'
        ],
        src: AI_BASE_SRC
      };
    case 'hope':
      return {
        text: [
          '从这封家书留存下来的字句看，他惦记的是家里的农活、父母的起居、兄弟之间的照应。没有豪言，都是家常。',
          '他盼望的，大概是一个太平年景：仗打完了，人回去了，一家人还能坐在一张桌子上吃饭。',
          '这不是我替他编的愿望，而是那一代人家书里反复出现的朴素念想。'
        ],
        src: AI_BASE_SRC
      };
    case 'hearing':
      if (me) {
        return {
          text: [
            `我读到了你今天写下的这句：“${me}”。`,
            '九十年前，他把“我很好”写给父母；今天，你把“我很好”说给家人。你们的处境并不相同——他面对的是枪炮与生死，你面对的是生活里的疲惫与压力，这两者不能被放在同一个天平上。',
            '但有一件事是相通的：你们都选择把最难的那部分留给自己。这不是软弱，也不是逞强，是普通人爱家人的方式。'
          ],
          src: AI_BASE_SRC
        };
      }
      return {
        text: [
          '我还没有听到你写下的心里话。',
          '你可以先去“人间寸言”写下一句，再回到这里。我不替你说，也不会把你的话传给别人。'
        ],
        src: AI_BASE_SRC
      };
    default:
      return { text: ['这个问题，我只能照着史料回答。'], src: AI_BASE_SRC };
  }
}

/* 受限自由提问：关键词命中才回答，否则明确拒答 */
const ASK_RULES = [
  {
    keys: ['于都', '出发', '长征开始', '哪里'],
    text: [
      '1934年10月，中央红军主力8.6万余人从江西于都河畔集结出发，开始战略转移。于都百姓曾拆下门板、床板架设浮桥，支援部队渡河。',
      '这是理解“家书为什么从江西寄出”的地理起点。'
    ]
  },
  {
    keys: ['湘江', '封锁线', '损失', '减员'],
    text: [
      '1934年11月至12月，中央红军连续突破四道封锁线。湘江战役后，中央红军由出发时的8.6万余人减至3万余人。',
      '这是长征初期损失最惨重的一段行程，也解释了那一年的家书为何稀少。'
    ]
  },
  {
    keys: ['家书', '寄', '邮', '交通', '信怎么', '收到'],
    text: [
      '战地家书多靠交通员、地下交通站、地方党组织或返乡人员辗转带出。部队频繁转移，收信地址无法固定，信件还可能被截留。',
      '因此，能留存至今的一纸平安，本身就是幸存下来的证据。'
    ]
  },
  {
    keys: ['报平安', '我很好', '为什么说好', '瞒'],
    text: [
      '报平安，是让家人能够继续过日子的一种方式。写信的人未必真的安好，但只要还能提笔，就先把“我很好”送到家人眼前。',
      '这不是个别人的选择，而是一代人在极端处境下共同的表达。'
    ]
  },
  {
    keys: ['家人', '父母', '期盼', '团圆', '回家'],
    text: [
      '从家书留存下来的字句看，他惦记的是家里的农活、父母的起居、兄弟之间的照应，盼望的是一个太平年景，能回家团聚。',
      '这些都是家书里反复出现的朴素念想，不是我替他补充的情节。'
    ]
  },
  {
    keys: ['信仰', '革命', '为什么战斗', '意义'],
    text: [
      '史料能告诉我们他做了什么、身处怎样的年代，却不能替他说出内心的全部。',
      '关于信仰，我只能引用公开史料中对那一代红军战士的总体记述：他们中的大多数人，是为了让家人和更多人过上太平日子而走上这条路。'
    ]
  },
  {
    keys: ['录音', '隐私', '上传', '存储', '审核'],
    text: [
      '你的录音和文字默认只保存在本机浏览器，不会上传服务器。只有你主动勾选授权，内容才会进入待人工审核队列；审核通过后，才会以匿名形式出现在公开声信馆藏。',
      '分享链接只包含卡片文字，不包含录音。'
    ]
  }
];

/* ========== 2. 背景飘落信纸碎片 ========== */
(function fragments() {
  const canvas = $('#fragments');
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, pieces = [], raf = null;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = Math.floor(innerWidth * dpr);
    h = canvas.height = Math.floor(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px';
    canvas.style.height = innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = innerWidth < 640 ? 14 : 24;
    pieces = Array.from({ length: count }, () => makePiece(true));
  }

  function makePiece(initial) {
    const size = 6 + Math.random() * 16;
    return {
      x: Math.random() * innerWidth,
      y: initial ? Math.random() * innerHeight : -30,
      w: size * (0.7 + Math.random() * 0.9),
      h: size,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.008,
      vy: 0.12 + Math.random() * 0.32,
      vx: (Math.random() - 0.5) * 0.16,
      a: 0.04 + Math.random() * 0.09,
      sway: Math.random() * Math.PI * 2
    };
  }

  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of pieces) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = `rgba(239,226,198,${p.a})`;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.strokeStyle = `rgba(201,162,39,${p.a * 0.8})`;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
  }

  function loop() {
    for (const p of pieces) {
      p.y += p.vy;
      p.sway += 0.01;
      p.x += p.vx + Math.sin(p.sway) * 0.18;
      p.rot += p.vr;
      if (p.y > innerHeight + 40) Object.assign(p, makePiece(false));
      if (p.x < -40) p.x = innerWidth + 30;
      if (p.x > innerWidth + 40) p.x = -30;
    }
    draw();
    raf = requestAnimationFrame(loop);
  }

  resize();
  draw();
  if (!REDUCED) loop();
  addEventListener('resize', () => { resize(); draw(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    else if (!raf && !REDUCED) loop();
  });
})();

/* ========== 3. 声纹可视化 ========== */
class Wave {
  constructor(canvas, opts = {}) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.colorA = opts.colorA || '#c9a227';
    this.colorB = opts.colorB || null;
    this.bars = opts.bars || 56;
    this.seed = Math.random() * 100;
    this.level = 0.3;
    this.target = 0.3;
    this.t = 0;
    this.raf = null;
    this.samples = null;
    this.hint = opts.hint || 0.26;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    const rect = this.c.getBoundingClientRect();
    const attrH = parseFloat(this.c.getAttribute('height')) || 100;
    this.w = Math.max(rect.width || this.c.parentElement?.clientWidth || 320, 160);
    this.h = Math.max(rect.height || attrH, 60);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.c.width = Math.floor(this.w * dpr);
    this.c.height = Math.floor(this.h * dpr);
    this.c.style.height = this.h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  }

  setTarget(v) { this.target = Math.max(0.02, v); }
  setSamples(arr) { this.samples = arr; }

  start() {
    if (this.raf) return;
    const tick = () => {
      this.t += 0.055;
      this.level += (this.target - this.level) * 0.09;
      this.draw();
      this.raf = requestAnimationFrame(tick);
    };
    tick();
  }

  stop() {
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
    this.level = 0.3;
    this.target = 0.3;
    this.samples = null;
    this.draw();
  }

  signal(i) {
    return Math.abs(
      Math.sin(i * 0.56 + this.t * 2.4) * 0.5 +
      Math.sin(i * 0.19 - this.t * 1.7) * 0.3 +
      Math.sin(i * 1.31 + this.t * 3.8) * 0.2
    );
  }

  draw() {
    const { ctx, w, h } = this;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);

    /* 中轴线 */
    ctx.strokeStyle = 'rgba(201,162,39,.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, this.colorA);
    grad.addColorStop(1, this.colorB || this.colorA);
    ctx.fillStyle = grad;
    ctx.strokeStyle = grad;

    /* 实时麦克风数据：绘制镜像波形线 */
    if (this.samples && this.samples.length) {
      const data = this.samples;
      const step = Math.max(1, Math.floor(data.length / 240));
      ctx.lineWidth = 2;
      ctx.beginPath();
      let first = true;
      for (let i = 0; i < data.length; i += step) {
        const v = (data[i] - 128) / 128;
        const x = (i / data.length) * w;
        const y = h / 2 + v * h * 0.42;
        if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
      }
      ctx.stroke();
      return;
    }

    /* 合成波形柱 */
    const bw = w / this.bars;
    const barW = Math.max(1.6, bw * 0.44);
    /* 静止时保留明显起伏，避免看起来像一条虚线 */
    const lv = Math.max(this.level, this.hint);
    for (let i = 0; i < this.bars; i++) {
      const s = this.signal(i + this.seed);
      const amp = Math.max(4, s * lv * h * 0.46);
      const x = i * bw + (bw - barW) / 2;
      const y = h / 2 - amp;
      const rr = Math.min(barW / 2, 2.2);
      ctx.beginPath();
      ctx.roundRect(x, y, barW, amp * 2, rr);
      ctx.fill();
    }
  }
}

function drawStaticWave(canvas, color = '#b3282d', seed = 1, bars = 40) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(rect.width || 220, 100);
  const h = Math.max(rect.height || 44, 20);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const bw = w / bars;
  ctx.fillStyle = color;
  for (let i = 0; i < bars; i++) {
    const s = Math.abs(Math.sin(i * 0.7 + seed) * 0.6 + Math.sin(i * 0.23 + seed * 2) * 0.4);
    const amp = 2 + s * h * 0.36;
    ctx.globalAlpha = 0.55 + s * 0.4;
    const barW = Math.max(1.2, bw * 0.42);
    ctx.beginPath();
    ctx.roundRect(i * bw + (bw - barW) / 2, h / 2 - amp, barW, amp * 2, 1.6);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ========== 4. 页面路由 / 目录 / Toast ========== */
const SCREENS = $$('.screen');
let currentScreen = 0;

/* 左上角返回：记录访问顺序，回到上一页 */
const backBtn = $('#backBtn');
const navStack = [];

function goBack() {
  const prev = navStack.length ? navStack.pop() : (currentScreen > 0 ? 0 : null);
  if (prev === null) return;
  go(prev, true);
}

if (backBtn) backBtn.addEventListener('click', goBack);

function go(index, isBack) {
  index = Number(index);
  if (Number.isNaN(index)) return;
  if (!isBack && index !== currentScreen) navStack.push(currentScreen);
  currentScreen = index;
  SCREENS.forEach(s => s.classList.toggle('is-active', Number(s.dataset.screen) === index));
  window.scrollTo({ top: 0, behavior: 'auto' });
  closeOverlays();
  if (backBtn) backBtn.hidden = index === 0;

  if (index === 0) resetEnvelope();
  if (index === 1) renderLetters();
  if (index === 2) syncSelfUI();
  if (index === 3) enterModule3();
  if (index === 5) { renderGallery(); }
  if (index === 6) renderCard();

  /* 离开声纹页时停止波形动画，避免后台空转 */
  if (index !== 3 && typeof histWave !== 'undefined') { histWave.stop(); myWave.stop(); }

  /* 切换页面时停止朗读，避免声音跨页 */
  stopAllSpeech();
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-go]');
  if (t) {
    e.preventDefault();
    go(t.dataset.go);
  }
});

/* 目录 */
const navSheet = $('#navSheet'), navMask = $('#navMask');
const NAV_ITEMS = [
  { i: 0, b: '00', t: '首页 · 长按拆信', d: '声纹里的红色信' },
  { i: 1, b: '01', t: '烽火尺素 · 历史原信', d: '欧阳洪长 1934 家书（含备选史料）' },
  { i: 2, b: '02', t: '人间寸言 · 当代心声', d: '写下 / 录下没对家人说的话' },
  { i: 3, b: '03', t: '声纹交汇 · 跨时空对语', d: '两条声线在中间相遇' },
  { i: 4, b: '04', t: '见字如面 · AI先辈叙谈', d: '史料原型艺术演绎' },
  { i: 5, b: '05', t: '红色声纹史料档案馆', d: '公开馆藏 / 书信溯源' },
  { i: 6, b: '06', t: '纪念信笺', d: '生成、下载、分享' }
];
$('#navList').innerHTML = NAV_ITEMS.map(n => `
  <button class="nav-item" data-go="${n.i}">
    <b>${n.b}</b>
    <span>${esc(n.t)}<i>${esc(n.d)}</i></span>
  </button>
`).join('');

let scrollLocks = 0;
function lockScroll(on) {
  scrollLocks = Math.max(0, scrollLocks + (on ? 1 : -1));
  document.body.style.overflow = scrollLocks > 0 ? 'hidden' : '';
}

function openNav() {
  navMask.hidden = false; navSheet.hidden = false;
  requestAnimationFrame(() => { navMask.classList.add('is-open'); navSheet.classList.add('is-open'); });
  lockScroll(true);
}
function closeNav() {
  navMask.classList.remove('is-open'); navSheet.classList.remove('is-open');
  setTimeout(() => { navMask.hidden = true; navSheet.hidden = true; }, 380);
  lockScroll(false);
}
$('#openNav').addEventListener('click', openNav);
$('#closeNav').addEventListener('click', closeNav);
navMask.addEventListener('click', closeNav);

/* 通用弹窗 */
const letterMask = $('#letterMask'), letterModal = $('#letterModal');
const ctxMask = $('#ctxMask'), ctxModal = $('#ctxModal');
const infoMask = $('#infoMask'), infoModal = $('#infoModal');

function showOverlay(mask, panel) {
  mask.hidden = false; panel.hidden = false;
  requestAnimationFrame(() => { mask.classList.add('is-open'); panel.classList.add('is-open'); });
  lockScroll(true);
}
function hideOverlay(mask, panel) {
  mask.classList.remove('is-open'); panel.classList.remove('is-open');
  setTimeout(() => { mask.hidden = true; panel.hidden = true; }, 360);
  lockScroll(false);
}
function closeOverlays() {
  [letterMask, ctxMask, infoMask, navMask].forEach(m => { if (m && !m.hidden) m.click(); });
}

/* Toast */
let toastTimer = null;
function toast(msg, ms = 2600) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), ms);
}

/* ========== 5. 模块 0 · 长按拆信 ========== */
const envelope = $('#envelope');
const ringFg = $('#ringFg');
const pressHint = $('#pressHint');
const RING_LEN = 276.5;
let pressRaf = null, pressStart = 0, pressOpened = false;

function pressStartHandler(e) {
  if (pressOpened) return;
  if (e.type === 'pointerdown' && e.button !== undefined && e.button !== 0) return;
  e.preventDefault();
  pressStart = performance.now();
  pressHint.textContent = '按住不放 · 正在拆封…';

  const tick = () => {
    const p = Math.min(1, (performance.now() - pressStart) / 1200);
    ringFg.style.strokeDashoffset = String(RING_LEN * (1 - p));
    if (p >= 1) { openEnvelope(); return; }
    pressRaf = requestAnimationFrame(tick);
  };
  tick();
}

function pressCancel() {
  if (pressRaf) cancelAnimationFrame(pressRaf);
  pressRaf = null;
  if (!pressOpened) {
    ringFg.style.strokeDashoffset = String(RING_LEN);
    pressHint.textContent = '长按封蜡 1.2 秒 · 拆信';
  }
}

function openEnvelope() {
  if (pressOpened) return;
  pressOpened = true;
  if (pressRaf) cancelAnimationFrame(pressRaf);
  ringFg.style.strokeDashoffset = '0';
  envelope.classList.add('opened');
  pressHint.textContent = '信已拆开…';
  setTimeout(() => {
    go(1);
    toast('信已拆开：这是九十年前的一封家书');
  }, 900);
}

function resetEnvelope() {
  pressOpened = false;
  envelope.classList.remove('opened');
  ringFg.style.strokeDashoffset = String(RING_LEN);
  pressHint.textContent = '长按封蜡 1.2 秒 · 拆信';
}

envelope.addEventListener('pointerdown', pressStartHandler);
envelope.addEventListener('pointerup', pressCancel);
envelope.addEventListener('pointerleave', pressCancel);
envelope.addEventListener('pointercancel', pressCancel);
envelope.addEventListener('contextmenu', e => e.preventDefault());
envelope.addEventListener('dragstart', e => e.preventDefault());
envelope.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnvelope(); }
});

/* ========== 6. 模块 1 · 历史原信 ========== */
let currentLetterTab = 0;

function renderLetters() {
  const tabsEl = $('#letterTabs');
  tabsEl.innerHTML = LETTERS.map((l, i) => `
    <button class="tab ${i === currentLetterTab ? 'is-active' : ''}" data-tab="${i}" role="tab">
      ${esc(l.tab)}<small>${esc(l.tabSub)}</small>
    </button>
  `).join('');

  const letter = LETTERS[currentLetterTab];
  $('#letterGrid').innerHTML = letter.cards.map(c => {
    const saved = Store.data.savedLetters.includes(c.id);
    return `
      <button class="letter-card" data-letter="${letter.id}" data-card="${c.id}">
        <div class="lc-top">
          <span>档案 ${letter.no}</span>
          <span class="lc-badge">${esc(c.badge)}</span>
        </div>
        <h3 class="lc-title">${esc(c.title)}</h3>
        <p class="lc-meta">${esc(c.meta)}</p>
        <p class="lc-excerpt">${esc(c.excerpt)}</p>
        <div class="lc-foot">
          <span>${saved ? '<span class="saved">✔ 已存入档案</span>' : esc(letter.source)}</span>
          <span class="lc-open">展开 →</span>
        </div>
      </button>
    `;
  }).join('');

  $$('#letterTabs .tab').forEach(btn => {
    btn.addEventListener('click', () => {
      currentLetterTab = Number(btn.dataset.tab);
      renderLetters();
    });
  });

  $$('#letterGrid .letter-card').forEach(card => {
    card.addEventListener('click', () => openLetter(card.dataset.letter, card.dataset.card));
  });
}

$('#ymHint').addEventListener('click', () => {
  const i = LETTERS.findIndex(l => l.id === 'zhaoyiman');
  if (i < 0) return;
  currentLetterTab = i;
  renderLetters();
  $('#letterGrid').scrollIntoView({ behavior: 'smooth', block: 'center' });
});

/* 家书弹窗 */
let lmWave = null;
let currentCard = null;
let speakCtl = null;

/* 卡片对应的战争年代历史影像（bilibili 公开纪录片，仅作历史学习教育用途） */
const CTX_VIDEOS = {
  'oy-1': { name: '《寻迹长征·出发》——1934年，八万六千红军从于都出发', bvid: 'BV1UB8d6UEB4' },
  'oy-2': { name: '《凤凰大视野·血浴湘江》——突破封锁线的浴血岁月', bvid: 'BV1JA5T6sEJM' },
  'zl-1': { name: '央视纪录片《红岩家书》——烽火中的家国与亲情', aid: '551935686' },
  'zl-2': { name: '《每日长征·于都河，长征第一渡》——沿真实时间线逐日重走长征', bvid: 'BV15MJi6GEBt' },
  'lx-1': { name: '《长征从这里出发·于都》——长征集结出发地', bvid: 'BV1sH6WY7Eha' },
  'lx-2': { name: '央视纪录片《长征》——二万五千里全景', aid: '971945755' },
  'zym-1': { name: '央视新闻《红色档案》——开往刑场的火车上，赵一曼给儿子留下的绝笔信', bvid: 'BV1UK4y1N7Pn' },
  'zym-2': { name: '《铭记历史 缅怀先烈》——赵一曼：从富家千金到红衣白马的女英雄', bvid: 'BV121pNziEZn' }
};

/* 音频播放器：播放预录真人朗读，AnalyserNode 采样驱动 Wave 波形；失败回退 TTS */
function createAudioPlayer(wave) {
  const p = { el: new Audio(), wave: wave || null, actx: null, analyser: null, wired: false, raf: null, playing: false };
  p.wire = () => {
    if (p.wired) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      p.actx = new AC();
      const src = p.actx.createMediaElementSource(p.el);
      p.analyser = p.actx.createAnalyser();
      p.analyser.fftSize = 512;
      src.connect(p.analyser);
      p.analyser.connect(p.actx.destination);
      p.wired = true;
      return true;
    } catch (e) { return false; }
  };
  p.stop = () => {
    if (p.raf) cancelAnimationFrame(p.raf);
    p.raf = null;
    if (p.playing) { try { p.el.pause(); } catch (e) {} }
    p.playing = false;
    if (p.wave && p.wave.setSamples) p.wave.setSamples(null); /* 退出镜像波形，回到柱状 */
  };
  /* play(src, { onEnd, fallback })：fallback 为音频不可用时的替代（如浏览器 TTS） */
  p.play = async (src, { onEnd, fallback } = {}) => {
    p.stop();
    p.el.src = src;
    const wired = p.wire();
    const finish = () => { p.stop(); if (onEnd) onEnd(); };
    try {
      if (p.actx && p.actx.state === 'suspended') await p.actx.resume();
      await p.el.play();
    } catch (err) {
      if (fallback) fallback(); else finish();
      return;
    }
    p.playing = true;
    p.el.onended = finish;
    p.el.onerror = finish;
    if (p.wave) p.wave.start();
    if (wired) {
      /* 时域样本直喂 Wave.setSamples：与录音实时波形同一渲染路径 */
      const buf = new Uint8Array(p.analyser.fftSize);
      const pump = () => {
        if (!p.playing) return;
        p.analyser.getByteTimeDomainData(buf);
        p.wave.setSamples(buf);
        p.raf = requestAnimationFrame(pump);
      };
      pump();
    } else if (p.wave) p.wave.setTarget(0.9);
  };
  return p;
}
const lmPlayer = createAudioPlayer(null); /* wave 由 openLetter 后延迟绑定 */

function openLetter(letterId, cardId) {
  const letter = LETTERS.find(l => l.id === letterId);
  const card = letter && letter.cards.find(c => c.id === cardId);
  if (!letter || !card) return;
  stopLmAll();
  currentCard = { letter, card };

  $('#lmNo').textContent = letter.no;
  $('#lmTitle').textContent = card.title;
  $('#lmMeta').textContent = `${card.meta} · ${letter.name}`;
  $('#lmSource').textContent = card.badge;

  $('#lmBody').innerHTML = card.body.map(p => {
    if (p.gap) return '<p class="gap">……</p>';
    if (p.note) return `<p class="note">${esc(p.note)}</p>`;
    if (p.hl) return `<p><em class="hl">${esc(p.t)}</em></p>`;
    return `<p>${esc(p.t)}</p>`;
  }).join('');

  const saved = Store.data.savedLetters.includes(card.id);
  const saveBtn = $('#lmSave');
  saveBtn.textContent = saved ? '✔ 已存入档案' : '🔖 存入档案';
  saveBtn.disabled = saved;

  $('#lmListen').textContent = '🎙 聆听家书朗读';
  $('#lmRecord').textContent = Store.data.selfLetter && Store.data.selfLetter.audio ? '🎤 再录一次读信声' : '🎤 录我的读信声';
  $('#lmListenTip').textContent = card.audio
    ? '本段为真人朗读录音；点击「录我的读信声」，你的声音将汇入声纹交汇。'
    : '朗读为预录的自然人声；点击「录我的读信声」，你的声音将汇入声纹交汇。';

  showOverlay(letterMask, letterModal);
  setTimeout(() => {
    if (!lmWave) lmWave = new Wave($('#lmWave'), { colorA: '#b3282d', colorB: '#c9a227', bars: 64, hint: 0.3 });
    else lmWave.resize();
    lmPlayer.wave = lmWave;
    lmWave.setTarget(0.08);
    lmWave.start();
  }, 60);
}

function stopLmAll() {
  lmPlayer.stop();
  if (lmRec.busy) stopLmRec();
  stopSpeak();
}

$('#lmClose').addEventListener('click', () => {
  stopLmAll();
  if (lmWave) lmWave.stop();
  hideOverlay(letterMask, letterModal);
});
letterMask.addEventListener('click', () => {
  stopLmAll();
  if (lmWave) lmWave.stop();
  hideOverlay(letterMask, letterModal);
});

/* 朗读：优先播放预录的自然人声（assets/audio/<卡片id>.mp3），失败回退浏览器语音合成 */
function letterSpeechText(card) {
  const plain = card.body
    .filter(p => p.t && !/^（/.test(p.t))
    .map(p => p.t)
    .join('');
  return `九十年前的一封家书。${plain}`;
}

$('#lmListen').addEventListener('click', () => {
  if (!currentCard) return;
  if (lmRec.busy) stopLmRec();
  if (lmPlayer.playing || speakCtl) {
    lmPlayer.stop();
    stopSpeak();
    $('#lmListen').textContent = '🎙 聆听家书朗读';
    if (lmWave) lmWave.setTarget(0.08);
    return;
  }
  const btn = $('#lmListen');
  const card = currentCard.card;
  lmPlayer.play(card.audio || `assets/audio/${card.id}.mp3`, {
    onEnd: () => {
      btn.textContent = '🎙 聆听家书朗读';
      if (lmWave) lmWave.setTarget(0.08);
    },
    fallback: () => {
      /* 音频文件不可用 → 回退浏览器语音合成 */
      btn.textContent = '■ 停止朗读';
      if (lmWave) { lmWave.setTarget(0.95); lmWave.start(); }
      speakCtl = speak(letterSpeechText(card), {
        rate: 0.82,
        onEnd: () => {
          speakCtl = null;
          btn.textContent = '🎙 聆听家书朗读';
          if (lmWave) lmWave.setTarget(0.08);
        }
      });
    }
  });
  btn.textContent = '■ 停止朗读';
});

/* 录我的读信声：录下自己的声音，直接汇入模块 3 的声纹交汇 */
const lmRec = { stream: null, rec: null, actx: null, analyser: null, raf: null, startAt: 0, chunks: [], busy: false };
const LM_REC_MAX = 20; /* 秒 */

$('#lmRecord').addEventListener('click', () => {
  if (lmRec.busy) stopLmRec();
  else startLmRec();
});

async function startLmRec() {
  if (!currentCard) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast('当前浏览器不支持录音，请改用文字写下心声');
    return;
  }
  try {
    lmRec.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    toast(!window.isSecureContext
      ? '请通过 http://localhost 或 HTTPS 打开后再录音'
      : '麦克风权限未开启，无法录音', 4200);
    return;
  }
  /* 录音与朗读互斥 */
  lmPlayer.stop();
  stopSpeak();
  $('#lmListen').textContent = '🎙 聆听家书朗读';

  const AC = window.AudioContext || window.webkitAudioContext;
  lmRec.actx = new AC();
  if (lmRec.actx.state === 'suspended') await lmRec.actx.resume();
  const source = lmRec.actx.createMediaStreamSource(lmRec.stream);
  lmRec.analyser = lmRec.actx.createAnalyser();
  lmRec.analyser.fftSize = 1024;
  source.connect(lmRec.analyser);

  lmRec.chunks = [];
  try {
    lmRec.rec = new MediaRecorder(lmRec.stream);
  } catch (e) {
    toast('当前浏览器不支持录音编码，请改用文字');
    cleanupLmRec();
    return;
  }
  lmRec.rec.ondataavailable = e => { if (e.data && e.data.size) lmRec.chunks.push(e.data); };
  lmRec.rec.onstop = finalizeLmRec;
  lmRec.rec.start();

  lmRec.startAt = performance.now();
  lmRec.busy = true;
  $('#lmRecord').textContent = '■ 停止录音';
  $('#lmListenTip').textContent = `录音中… 声音只在你的设备里（最长 ${LM_REC_MAX} 秒）`;
  if (lmWave) lmWave.start();

  const buf = new Uint8Array(lmRec.analyser.fftSize);
  const drawLive = () => {
    if (!lmRec.analyser) return;
    lmRec.analyser.getByteTimeDomainData(buf);
    lmWave.setSamples(buf);
    const sec = (performance.now() - lmRec.startAt) / 1000;
    if (sec >= LM_REC_MAX) { stopLmRec(); return; }
    lmRec.raf = requestAnimationFrame(drawLive);
  };
  drawLive();
}

function stopLmRec() {
  if (lmRec.raf) cancelAnimationFrame(lmRec.raf);
  lmRec.raf = null;
  if (lmRec.rec && lmRec.rec.state === 'recording') {
    lmRec.rec._dur = (performance.now() - lmRec.startAt) / 1000;
    lmRec.rec.stop();
  } else {
    cleanupLmRec();
  }
}

function finalizeLmRec() {
  const dur = Math.min(LM_REC_MAX, (lmRec.rec && lmRec.rec._dur) || 0);
  const blob = new Blob(lmRec.chunks, { type: lmRec.chunks[0]?.type || 'audio/webm' });
  cleanupLmRec();

  if (!blob.size) {
    $('#lmListenTip').textContent = '没有录到声音，请再试一次';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    Store.data.selfLetter = Object.assign({}, Store.data.selfLetter || {}, {
      audio: reader.result, duration: Math.max(0.6, dur), ts: Date.now()
    });
    Store.save();
    $('#lmRecord').textContent = '🎤 再录一次读信声';
    $('#lmListenTip').textContent = `已录下 ${dur.toFixed(1)} 秒读信声 · 已汇入「声纹交汇」`;
    toast('读信声已保存，去「声纹交汇」完成两代人的合流');
  };
  reader.readAsDataURL(blob);
}

function cleanupLmRec() {
  if (lmRec.raf) cancelAnimationFrame(lmRec.raf);
  lmRec.raf = null;
  if (lmRec.stream) { lmRec.stream.getTracks().forEach(t => t.stop()); lmRec.stream = null; }
  if (lmRec.actx) { lmRec.actx.close().catch(() => {}); lmRec.actx = null; }
  lmRec.analyser = null;
  lmRec.rec = null;
  lmRec.busy = false;
  $('#lmRecord').textContent = '🎤 录我的读信声';
  if (lmWave) { lmWave.stop(); lmWave.start(); lmWave.setTarget(0.08); }
}

function stopSpeak() {
  if (speakCtl) { speakCtl.cancel(); speakCtl = null; }
  stopAllSpeech();
  if (lmWave) lmWave.setTarget(0.06);
}

/* 烽火处境：战争年代历史影像 + 史料背景 */
$('#lmCtx').addEventListener('click', () => {
  if (!currentCard) return;
  const card = currentCard.card;
  const v = CTX_VIDEOS[card.id] || CTX_VIDEOS['oy-1'];
  const player = v.bvid
    ? `https://player.bilibili.com/player.html?bvid=${v.bvid}&page=1&high_quality=1&danmaku=0&autoplay=0`
    : `https://player.bilibili.com/player.html?aid=${v.aid}&page=1&high_quality=1&danmaku=0&autoplay=0`;
  $('#ctxMTitle').textContent = `${currentCard.letter.name} · 烽火处境`;
  $('#ctxVideoName').textContent = v.name;
  $('#ctxVideoLink').href = v.bvid ? `https://www.bilibili.com/video/${v.bvid}/` : `https://www.bilibili.com/video/av${v.aid}/`;
  $('#ctxIframe').src = player;
  $('#ctxMDoc').innerHTML = card.context;
  showOverlay(ctxMask, ctxModal);
});

function closeCtxModal() {
  /* 断开 iframe，停止视频加载与播放 */
  $('#ctxIframe').removeAttribute('src');
  hideOverlay(ctxMask, ctxModal);
}
$('#ctxModalClose').addEventListener('click', closeCtxModal);
ctxMask.addEventListener('click', closeCtxModal);

/* 存入档案 */
$('#lmSave').addEventListener('click', () => {
  if (!currentCard) return;
  const id = currentCard.card.id;
  if (!Store.data.savedLetters.includes(id)) {
    Store.data.savedLetters.push(id);
    Store.save();
    $('#lmSave').textContent = '✔ 已存入档案';
    $('#lmSave').disabled = true;
    renderLetters();
    toast('已存入本机档案（未上传）');
  }
});

/* ========== 7. 模块 2 · 当代心声 ========== */
const selfText = $('#selfText');
const charCount = $('#charCount');
const recBtn = $('#recBtn');
const recTimer = $('#recTimer');
const recStatus = $('#recStatus');
const recPreviewWrap = $('#recPreviewWrap');
const audioPreview = $('#audioPreview');
const recWave = new Wave($('#recWave'), { colorA: '#8c1b20', colorB: '#d4453f', bars: 70 });

let mediaStream = null, mediaRec = null, audioCtx = null, analyser = null;
let recRaf = null, recStartAt = 0, recChunks = [];
let recData = null; // { dataURL, duration }
let recordTimer = null;

selfText.addEventListener('input', () => {
  charCount.textContent = `${selfText.value.length} / 200`;
});

recBtn.addEventListener('click', () => {
  if (mediaRec && mediaRec.state === 'recording') stopRecording();
  else startRecording();
});

async function startRecording() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast('当前浏览器不支持录音，请改用文字写下心声');
    return;
  }
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (err) {
    const insecure = !window.isSecureContext;
    toast(insecure
      ? '请通过 http://localhost 或 HTTPS 打开后再录音；也可以先用文字写寸言'
      : '麦克风权限未开启，可改用文字写下心声', 4200);
    return;
  }

  const AC = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AC();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  const source = audioCtx.createMediaStreamSource(mediaStream);
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);

  recChunks = [];
  try {
    mediaRec = new MediaRecorder(mediaStream);
  } catch (e) {
    toast('当前浏览器不支持录音编码，请改用文字');
    cleanupRecording();
    return;
  }
  mediaRec.ondataavailable = e => { if (e.data && e.data.size) recChunks.push(e.data); };
  mediaRec.onstop = finalizeRecording;
  mediaRec.start();

  recStartAt = performance.now();
  recBtn.textContent = '■ 停止录音';
  recBtn.classList.remove('btn-red');
  recBtn.classList.add('btn-darkred');
  recStatus.textContent = '录音中… 声音只在你的设备里';
  recStatus.classList.add('is-live');
  recWave.setTarget(0.9);
  recWave.start();

  const buf = new Uint8Array(analyser.fftSize);
  const drawLive = () => {
    if (!analyser) return;
    analyser.getByteTimeDomainData(buf);
    recWave.setSamples(buf);
    const sec = (performance.now() - recStartAt) / 1000;
    recTimer.textContent = `${Math.min(sec, 10).toFixed(1)}s / 10s`;
    if (sec >= 10) { stopRecording(); return; }
    recRaf = requestAnimationFrame(drawLive);
  };
  drawLive();
}

function stopRecording() {
  if (recRaf) cancelAnimationFrame(recRaf);
  recRaf = null;
  if (mediaRec && mediaRec.state === 'recording') {
    const dur = Math.min(10, (performance.now() - recStartAt) / 1000);
    mediaRec.stop();
    // 记录时长，供 finalize 使用
    mediaRec._dur = dur;
  }
  recBtn.textContent = '● 开始录音';
  recBtn.classList.add('btn-red');
  recBtn.classList.remove('btn-darkred');
  recStatus.classList.remove('is-live');
  recTimer.textContent = '最长 10 秒';
  recWave.setTarget(0.06);
}

function finalizeRecording() {
  const dur = (mediaRec && mediaRec._dur) || 0;
  const blob = new Blob(recChunks, { type: recChunks[0]?.type || 'audio/webm' });
  cleanupRecording();

  if (!blob.size) {
    recStatus.textContent = '没有录到声音，请再试一次';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    recData = { dataURL: reader.result, duration: Math.max(0.6, dur) };
    audioPreview.src = recData.dataURL;
    recPreviewWrap.hidden = false;
    recStatus.textContent = `已录制 ${dur.toFixed(1)} 秒 · 尚未保存`;
  };
  reader.readAsDataURL(blob);
}

function cleanupRecording() {
  if (recRaf) cancelAnimationFrame(recRaf);
  recRaf = null;
  if (mediaStream) { mediaStream.getTracks().forEach(t => t.stop()); mediaStream = null; }
  if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
  analyser = null;
  recWave.stop();
}

$('#recDel').addEventListener('click', () => {
  recData = null;
  audioPreview.removeAttribute('src');
  recPreviewWrap.hidden = true;
  recStatus.textContent = '录音已删除';
  toast('录音已从本页删除（尚未保存的内容不会残留）');
});

/* 同步已保存内容到界面 */
function syncSelfUI() {
  const s = Store.data.selfLetter;
  if (s) {
    if (document.activeElement !== selfText) selfText.value = s.text || '';
    charCount.textContent = `${selfText.value.length} / 200`;
    if (s.audio) {
      recData = { dataURL: s.audio, duration: s.duration || 0 };
      audioPreview.src = s.audio;
      recPreviewWrap.hidden = false;
      recStatus.textContent = `已保存录音 ${(s.duration || 0).toFixed(1)} 秒`;
    }
  }
  $('#consent').checked = !!Store.data.consent;
  requestAnimationFrame(() => recWave.resize());
}

/* 本地保存 */
$('#saveLocal').addEventListener('click', () => {
  const text = selfText.value.trim();
  if (!text && !recData) {
    toast('先写一句，或录一段 10 秒以内的声音');
    selfText.focus();
    return;
  }
  Store.data.selfLetter = {
    text,
    audio: recData ? recData.dataURL : null,
    duration: recData ? recData.duration : 0,
    ts: Date.now()
  };
  Store.data.consent = $('#consent').checked;
  if (!Store.save()) return;
  toast('已保存到本机浏览器，不会上传，也不会自动发给家人');
  recStatus.textContent = '已保存到本机';
});

/* 授权公开（进入人工审核队列） */
$('#submitPublic').addEventListener('click', () => {
  const text = selfText.value.trim();
  if (!text) { toast('公开入馆需至少留下一句文字'); return; }
  if (!$('#consent').checked) { toast('请先勾选授权，才会进入审核队列'); return; }
  Store.data.pending.push({ text, ts: Date.now(), status: 'pending' });
  Store.data.consent = true;
  Store.save();
  toast('已提交，等待人工审核；审核通过后才会匿名展示', 3600);
  renderPendingNote();
});

$('#consent').addEventListener('change', e => {
  Store.data.consent = e.target.checked;
  Store.save();
  if (e.target.checked) toast('已勾选授权：内容将进入人工审核队列');
});

function renderPendingNote() {
  const n = Store.data.pending.length;
  const el = $('#pendingNote');
  el.hidden = n === 0;
  if (n) el.textContent = `你有 ${n} 条心声处于「待人工审核」状态（演示版仅记录在本机，不会上传服务器）。审核通过后才会出现在公开馆藏。`;
}

/* ========== 8. 模块 3 · 双声纹交汇 ========== */
const histWave = new Wave($('#histWave'), { colorA: '#c9a227', colorB: '#f0d99a', bars: 64 });
const myWave = new Wave($('#myWave'), { colorA: '#8c1b20', colorB: '#e0625c', bars: 64 });

const m3 = { histDone: false, myDone: false, merged: false, sig: '' };

function selfSignature() {
  const s = Store.data.selfLetter;
  if (!s) return '';
  return `${s.ts || ''}-${(s.text || '').length}-${s.audio ? s.audio.length : 0}`;
}

function currentLetter() { return LETTERS[0]; }

function enterModule3() {
  const sig = selfSignature();
  if (sig !== m3.sig) {
    m3.sig = sig;
    m3.histDone = false;
    m3.myDone = false;
    m3.merged = false;
    $('#mergeStage').classList.remove('is-merging');
    $('#mergeVeil').classList.remove('is-on');
    $('#mergeActions').hidden = true;
  }

  const letter = currentLetter();
  const quote = letter.cards[0].excerpt.replace(/[“”"]/g, '');
  $('#histText').textContent = `“${quote}”`;
  $('#histPlay').disabled = false;
  $('#histPlay').textContent = m3.histDone ? '▶ 再听一次历史之声' : '▶ 播放历史之声';

  const s = currentSelf();
  const hasSelf = !!(s && (s.text || s.audio));
  if (hasSelf) {
    $('#myText').textContent = s.audio
      ? `（我的录音 · ${(s.duration || 0).toFixed(1)} 秒）${s.text ? ' ' + s.text.slice(0, 40) : ''}`
      : `“${s.text.slice(0, 60)}${s.text.length > 60 ? '…' : ''}”`;
    $('#mySrc').textContent = s.audio ? '本人录制 · 仅存本机' : '本人书写 · 仅存本机';
  } else {
    $('#myText').textContent = '还没有留下你的心声。';
    $('#mySrc').textContent = '去「人间寸言」写一句或录一段';
    $('#myPlay').disabled = true;
  }

  histWave.resize(); myWave.resize();
  histWave.setTarget(0.08); myWave.setTarget(0.08);
  histWave.start(); myWave.start();
  refreshMyPlayBtn();

  if (m3.merged) {
    $('#mergeStage').classList.add('is-merging');
    $('#mergeVeil').classList.add('is-on');
    $('#mergeActions').hidden = false;
    $('#mergeTip').textContent = '两代人的牵挂，在此处交汇。';
    requestAnimationFrame(() => drawMerged(1));
  }
}

/* 历史之声：播放预录的自然人声（与家书弹窗同源），失败回退浏览器语音合成 */
const histPlayer = createAudioPlayer(histWave);

$('#histPlay').addEventListener('click', () => {
  const yiman = LETTERS.find(l => l.id === 'zhaoyiman');
  const plain = yiman.cards[0].body.filter(p => p.t).map(p => p.t).join('');
  $('#histPlay').disabled = true;
  $('#myPlay').disabled = true;
  histWave.setTarget(0.95);
  const finishHist = () => {
    histWave.setTarget(0.08);
    m3.histDone = true;
    histWave.stop();
    histWave.start();
    $('#histPlay').disabled = false;
    $('#histPlay').textContent = '▶ 再听一次历史之声';
    refreshMyPlayBtn();
    checkMergeReady();
  };
  histPlayer.play('assets/audio/zym-1.m4a', {
    onEnd: finishHist,
    fallback: () => {
      const ctl = speak(`九十年前的家书。${plain}`, {
        rate: 0.8,
        onEnd: () => { speakCtl = null; finishHist(); }
      });
      speakCtl = ctl;
    }
  });
});

function refreshMyPlayBtn() {
  const s = currentSelf();
  const has = !!(s && (s.text || s.audio));
  $('#myPlay').disabled = !has || !m3.histDone;
  if (has && !m3.histDone) $('#myPlay').textContent = '🎙 播放我的心声（先听历史之声）';
  else $('#myPlay').textContent = m3.myDone ? '🎙 再听一次我的心声' : '🎙 播放我的心声';
}

/* 我的心声 */
$('#myPlay').addEventListener('click', () => {
  const s = currentSelf();
  if (!s) { toast('先去「人间寸言」写下或录下你的心声'); return; }
  $('#myPlay').disabled = true;
  myWave.setTarget(0.95);

  if (s.audio) {
    const audio = new Audio(s.audio);
    const done = () => {
      myWave.setTarget(0.08);
      m3.myDone = true;
      refreshMyPlayBtn();
      checkMergeReady();
    };
    audio.onended = done;
    audio.onerror = done;
    audio.play().catch(() => {
      /* 自动播放被拦截时，退回语音合成 */
      if (s.text) speakSelfText(s.text, done);
      else done();
    });
  } else {
    speakSelfText(s.text, () => {
      myWave.setTarget(0.08);
      m3.myDone = true;
      refreshMyPlayBtn();
      checkMergeReady();
    });
  }
});

function speakSelfText(text, done) {
  speak(`这是我此刻的心声。${text}`, {
    rate: 0.95,
    onEnd: done
  });
}

/* 两段都听完 → 融合 */
function checkMergeReady() {
  if (m3.histDone && m3.myDone && !m3.merged) startMerge();
}

let mergeRaf = null;
function startMerge() {
  m3.merged = true;
  const stage = $('#mergeStage');
  stage.classList.add('is-merging');
  const veil = $('#mergeVeil');
  veil.classList.add('is-on');
  $('#mergeTip').textContent = '金色与朱砂，正在向彼此靠近……';

  const canvas = $('#mergedWave');
  const start = performance.now();
  const dur = REDUCED ? 200 : 2600;

  /* 融合纹样的随机种子在此刻确定，卡片与页面保持一致 */
  Store.data.mergedSeed = makeSeed((Store.data.selfLetter?.text || selfText.value || '') + Date.now());
  Store.data.mergedAt = Date.now();

  const step = () => {
    const p = Math.min(1, (performance.now() - start) / dur);
    drawMerged(p);
    if (p < 1) mergeRaf = requestAnimationFrame(step);
    else {
      $('#mergeTip').textContent = '两代人的牵挂，在此处交汇。';
      $('#mergeActions').hidden = false;
      Store.save();
      toast('声纹已融合，可生成纪念信笺');
    }
  };
  step();
}

/* 融合纹样：金红双色声纹向中间收束 */
function drawMerged(progress) {
  const canvas = $('#mergedWave');
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(rect.width, 240);
  const h = Math.max(rect.height, 160);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const bars = 72;
  const cx = w / 2;
  const seed = Number(Store.data.mergedSeed) || 7;
  const ease = 1 - Math.pow(1 - progress, 3);

  for (let i = 0; i < bars; i++) {
    const nx = i / (bars - 1);
    const dist = Math.abs(nx - 0.5) * 2;
    const base = Math.abs(Math.sin(i * 0.51 + seed * 0.13) * 0.6 + Math.sin(i * 0.19 - seed * 0.07) * 0.4);
    const amp = (4 + base * h * 0.3) * (0.25 + ease * 0.75);

    /* 颜色：两端金、中央朱砂 */
    const g = 1 - dist;
    const col = g > 0.5
      ? `rgba(179,40,45,${0.55 + (g - 0.5) * 0.8})`
      : `rgba(201,162,39,${0.5 + (0.5 - g) * 0.6})`;

    const barW = Math.max(1.4, (w / bars) * 0.42);
    const x = nx * w - barW / 2;
    const y = h / 2 - amp;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, amp * 2, 2);
    ctx.fill();
  }

  /* 两条声线，向中间靠拢 */
  const offset = (1 - ease) * h * 0.42;
  const line = (color, sign) => {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const nx = x / w;
      const y = h / 2 + sign * offset + Math.sin(nx * Math.PI * 6 + seed) * (10 + 18 * (1 - nx)) * ease;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  };
  line('rgba(201,162,39,.75)', -1);
  line('rgba(179,40,45,.75)', 1);

  /* 中心交汇点 */
  ctx.beginPath();
  ctx.arc(cx, h / 2, 4 + ease * 24, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(201,162,39,${0.55 * ease})`;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, h / 2, 3 + ease * 10, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(179,40,45,${0.8 * ease})`;
  ctx.fill();
}

function makeSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 10000);
}

/* ========== 9. 模块 4 · AI 先辈叙谈 ========== */
const presetList = $('#presetList');
presetList.innerHTML = PRESETS.map(p => `
  <button class="preset-btn" data-preset="${p.key}">${esc(p.label)}</button>
`).join('');

let typeToken = 0;
let typingTimer = null;
let lastAiText = '';

function cancelTyping() {
  typeToken++;
  clearTimeout(typingTimer);
  typingTimer = null;
}

async function typeAnswer(paragraphs, src) {
  cancelTyping();
  const box = $('#aiAnswer');
  const token = ++typeToken;
  box.innerHTML = '';
  lastAiText = paragraphs.join('');

  for (const text of paragraphs) {
    if (token !== typeToken) return;
    const p = document.createElement('p');
    box.appendChild(p);
    if (REDUCED) { p.textContent = text; continue; }
    for (let i = 1; i <= text.length; i++) {
      if (token !== typeToken) return;
      p.textContent = text.slice(0, i);
      if (i % 2 === 0) await sleep(16);
    }
    await sleep(120);
  }
  if (token !== typeToken) return;
  const s = document.createElement('p');
  s.className = 'src-line';
  s.textContent = src;
  box.appendChild(s);
  $('#aiSpeak').disabled = false;
}

function aiPlaceholder() {
  const s = Store.data.selfLetter;
  if (s && s.text) {
    $('#aiAnswer').innerHTML = `<p class="ai-placeholder">油灯下，他抬起头：“你写下的那句，我听见了。想先聊哪一段？”</p>`;
  } else {
    $('#aiAnswer').innerHTML = `<p class="ai-placeholder">油灯下，他抬起头：“你想先听哪一段？”</p>`;
  }
}

presetList.addEventListener('click', e => {
  const btn = e.target.closest('[data-preset]');
  if (!btn) return;
  $$('.preset-btn').forEach(b => b.style.borderLeftColor = '');
  btn.style.borderLeftColor = '#b3282d';
  const a = aiAnswer(btn.dataset.preset);
  typeAnswer(a.text, a.src);
});

/* 模式切换 */
$$('.ai-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    $$('.ai-tab').forEach(t => t.classList.toggle('is-active', t === tab));
    const isRead = tab.dataset.mode === 'read';
    $('#aiReadPanel').hidden = !isRead;
    $('#aiAskPanel').hidden = isRead;
  });
});

/* 受限自由提问 */
function answerAsk(q) {
  const text = q.trim();
  if (!text) return null;
  const hit = ASK_RULES.find(r => r.keys.some(k => text.includes(k)));
  if (hit) {
    return { text: hit.text, src: AI_BASE_SRC + '（本回答只陈述公开史料可支撑的内容）' };
  }
  return {
    text: [
      '这个问题超出了这封家书与相关史料的讨论范围。',
      '我只能谈这封信、它所属的年代，以及公开史料能够支撑的内容；不编造情节，也不替历史人物说没有说过的话。'
    ],
    src: '边界提示：超出家书与相关历史范围的问题，不予回答。'
  };
}

function sendAsk() {
  const v = $('#askInput').value;
  const a = answerAsk(v);
  if (!a) { toast('先输入一个问题'); return; }
  $('#askInput').value = '';
  typeAnswer(a.text, a.src);
  lastAiText = a.text.join('');
}
$('#askSend').addEventListener('click', sendAsk);
$('#askInput').addEventListener('keydown', e => { if (e.key === 'Enter') sendAsk(); });

/* 语音播报回答 */
$('#aiSpeak').addEventListener('click', () => {
  if (!lastAiText) return;
  const btn = $('#aiSpeak');
  btn.textContent = '■ 停止播报';
  speakCtl = speak(lastAiText, {
    rate: 0.9,
    onEnd: () => { btn.textContent = '▶ 语音播报这段回答'; speakCtl = null; }
  });
});

/* ========== 10. 模块 5 · 档案馆 ========== */
/* 家书手迹与人物影像：网络公开流传素材，仅作演示 */
const PHOTOS = [
  { src: 'assets/img/jiaxin-1.jpg', title: '画给妹妹的信', meta: '画信 · 1953', desc: '抗美援朝烈士李征明在朝鲜前线写给妹妹的信，铅笔字间画着房屋、课本与钢笔。' },
  { src: 'assets/img/jiaxin-2.jpg', title: '“努力学，争取杀敌”', meta: '画信 · 1953', desc: '同一组画信中的一页，画着持枪冲锋的战士与奖章。' },
  { src: 'assets/img/jiaxin-3.jpg', title: '“亲爱的妹妹”', meta: '手迹 · 1953', desc: '家书手迹，纸面留有折痕，字里画着书本与旧币。' },
  { src: 'assets/img/lizhengming.jpg', title: '24岁，他留在那个春天', meta: '人物 · 1953', desc: '李征明烈士画像与画信影印（图片原注：“24岁 他永远留在了那个春天”）。' },
  { src: 'assets/img/zhushijun.jpg', title: '朱世君给哥哥的信', meta: '摘录 · 排版卡', desc: '后人排版的红色家书摘录卡片，内容为朱世君写给哥哥朱世祥的信。' }
];

const photoMask = $('#photoMask'), photoModal = $('#photoModal');
function closePhoto() { hideOverlay(photoMask, photoModal); }
$('#photoClose').addEventListener('click', closePhoto);
photoMask.addEventListener('click', closePhoto);

function renderPhotos() {
  $('#photoGrid').innerHTML = PHOTOS.map((p, i) => `
    <button class="hx-card" data-photo="${i}">
      <img src="${p.src}" alt="${esc(p.title)}" loading="lazy">
      <span class="hx-info"><b>${esc(p.title)}</b><span>${esc(p.meta)}</span></span>
    </button>
  `).join('');
  $$('#photoGrid .hx-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = PHOTOS[Number(btn.dataset.photo)];
      $('#photoBig').src = p.src;
      $('#photoBig').alt = p.title;
      $('#photoCap').textContent = `${p.title} · ${p.desc}`;
      showOverlay(photoMask, photoModal);
    });
  });
}

$$('.arch-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    $$('.arch-tab').forEach(t => t.classList.toggle('is-active', t === tab));
    const k = tab.dataset.tab;
    $('#galleryPanel').hidden = k !== 'gallery';
    $('#tracePanel').hidden = k !== 'trace';
    $('#photosPanel').hidden = k !== 'photos';
    if (k === 'gallery') renderGallery();
    else if (k === 'trace') renderTrace();
    else renderPhotos();
  });
});

function renderGallery() {
  const items = GALLERY.slice();
  const grid = $('#galleryGrid');
  grid.innerHTML = items.map((it, i) => `
    <article class="g-card" data-idx="${i}">
      <span class="g-no">馆藏 NO.${String(i + 1).padStart(2, '0')}</span>
      <span class="g-stamp">已审核<br>匿名</span>
      <p>${esc(it.text)}</p>
      <canvas class="g-wave" height="44"></canvas>
      <div class="g-meta"><span>${esc(it.meta)}</span><span>${esc(it.tag)}</span></div>
    </article>
  `).join('');

  $$('#galleryGrid .g-card').forEach((card, i) => {
    const cv = card.querySelector('canvas');
    requestAnimationFrame(() => drawStaticWave(cv, '#8c1b20', i * 3.7 + 1, 36));
  });
  renderPendingNote();
}

$('#randomPick').addEventListener('click', () => {
  const cards = $$('#galleryGrid .g-card');
  if (!cards.length) return;
  cards.forEach(c => c.classList.remove('is-focus'));
  const pick = cards[Math.floor(Math.random() * cards.length)];
  pick.classList.add('is-focus');
  pick.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
  toast('随手翻开一页陌生人的心里话');
});

function renderTrace() {
  const tl = $('#timeline');
  tl.innerHTML = TRACE.map(n => `
    <button class="tl-node" data-trace="${n.id}">
      <span class="tl-date">${esc(n.date)}</span>
      <span class="tl-label">${esc(n.label)}</span>
    </button>
  `).join('');

  const pins = $('#mapPins');
  pins.innerHTML = TRACE.map(n => `
    <g data-trace="${n.id}" role="button" tabindex="0" aria-label="${esc(n.label)}">
      <circle cx="${n.x}" cy="${n.y}" r="9"></circle>
      <text x="${n.x + 14}" y="${n.y + 4}">${esc(n.date)}</text>
    </g>
  `).join('');

  $$('[data-trace]').forEach(el => {
    el.addEventListener('click', () => openTrace(el.dataset.trace));
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTrace(el.dataset.trace); }
    });
  });

  $('#refList').innerHTML = `
    <h4>权威参考史料（建议逐条核对）</h4>
    <ul>
      <li>中共中央党史和文献研究院 · 中国共产党历史相关公开资料：<a href="https://www.dswxyjy.org.cn" target="_blank" rel="noopener">www.dswxyjy.org.cn</a></li>
      <li>中央档案馆 / 国家档案局 · 公开档案与红色家书文献：<a href="https://www.saac.gov.cn" target="_blank" rel="noopener">www.saac.gov.cn</a></li>
      <li>中国国家博物馆 · 革命文物与家书藏品公开信息：<a href="https://www.chnmuseum.cn" target="_blank" rel="noopener">www.chnmuseum.cn</a></li>
      <li>中国人民革命军事博物馆 · 长征史实公开资料：<a href="http://www.jb.mil.cn" target="_blank" rel="noopener">www.jb.mil.cn</a></li>
      <li>中国共产党新闻网 · 红色家书专题：<a href="http://cpc.people.com.cn" target="_blank" rel="noopener">cpc.people.com.cn</a></li>
    </ul>
    <p class="tiny">说明：以上为公开机构入口，具体书信版本、页码与释文请以正式出版物为准；本项目演示版不替代史料原件。</p>
  `;
}

function openTrace(id) {
  const n = TRACE.find(t => t.id === id);
  if (!n) return;
  $('#imTitle').textContent = n.title;
  $('#imBody').innerHTML = `
    ${n.body.map(p => `<p>${esc(p)}</p>`).join('')}
    <p class="src">${esc(n.src)}</p>
  `;
  showOverlay(infoMask, infoModal);
}
$('#imClose').addEventListener('click', () => hideOverlay(infoMask, infoModal));
infoMask.addEventListener('click', () => hideOverlay(infoMask, infoModal));

/* ========== 11. 模块 6 · 纪念信笺 ========== */
let sharedCard = null;   // 从分享链接进入时，只包含文字，不含录音

function cardData() {
  const letter = currentLetter();
  let quote = letter.cards[0].excerpt.replace(/[“”"]/g, '');
  const s = currentSelf();
  let text = s && s.text ? s.text.trim() : '';
  if (!text) text = '我很好，请勿挂念。';
  const seed = Store.data.mergedSeed || makeSeed(text + quote);
  return { quote, text, seed, name: letter.name, meta: letter.cards[0].meta, date: new Date() };
}

function renderCard() {
  drawCard($('#cardCanvas'), sharedCard || cardData());
}

function drawCard(canvas, data) {
  const ctx = canvas.getContext('2d');
  const W = 900, H = 1200;
  canvas.width = W;
  canvas.height = H;

  /* 旧信笺底色 */
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#f7eeda');
  bg.addColorStop(0.55, '#eee0c2');
  bg.addColorStop(1, '#dcc7a0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  /* 纸纤维 */
  let s = data.seed;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = `rgba(120,80,40,${rand() * 0.05})`;
    ctx.fillRect(rand() * W, rand() * H, rand() * 2 + 0.4, rand() * 2 + 0.4);
  }

  /* 双线边框 */
  ctx.strokeStyle = 'rgba(201,162,39,.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 38, W - 76, H - 76);
  ctx.strokeStyle = 'rgba(140,27,32,.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(50, 50, W - 100, H - 100);

  /* 四角装饰 */
  ctx.strokeStyle = 'rgba(140,27,32,.45)';
  ctx.lineWidth = 1.4;
  const corners = [[64, 64, 1, 1], [W - 64, 64, -1, 1], [64, H - 64, 1, -1], [W - 64, H - 64, -1, -1]];
  corners.forEach(([x, y, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(x, y + 22 * sy);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 22 * sx, y);
    ctx.stroke();
  });

  ctx.textAlign = 'center';

  /* 顶部标识 */
  ctx.fillStyle = '#8a6a4a';
  ctx.font = '20px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('红 色 声 纹 · 纪 念 信 笺', W / 2, 118);

  /* 主标题 */
  ctx.fillStyle = '#8c1b20';
  ctx.font = '700 56px "Songti SC","STSong","SimSun",serif';
  ctx.fillText('声纹里的红色信', W / 2, 208);

  ctx.fillStyle = '#5a3a24';
  ctx.font = '28px "Songti SC","STSong","SimSun",serif';
  ctx.fillText('我很好，请勿挂念', W / 2, 258);

  /* 分隔线 */
  ctx.strokeStyle = 'rgba(140,27,32,.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(300, 296);
  ctx.lineTo(600, 296);
  ctx.stroke();

  /* 家书摘录 */
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8a6a4a';
  ctx.font = '18px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('九十年前 · 家书摘录', 96, 350);

  ctx.fillStyle = '#3a281c';
  ctx.font = '32px "Songti SC","STSong","SimSun",serif';
  const quoteLines = wrapText(ctx, `“${data.quote}”`, 690).slice(0, 3);
  quoteLines.forEach((ln, i) => ctx.fillText(ln, 96, 402 + i * 52));

  /* 红色竖线 */
  ctx.fillStyle = 'rgba(140,27,32,.55)';
  const qBottom = 402 + (quoteLines.length - 1) * 52 + 22;
  ctx.fillRect(72, 352, 3, qBottom - 352);

  ctx.fillStyle = '#8a6a4a';
  ctx.font = '17px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(`—— ${data.name} · ${data.meta}`, 96, qBottom + 34);

  /* 融合声纹带 */
  const bandY = 600, bandH = 170;
  ctx.strokeStyle = 'rgba(201,162,39,.22)';
  ctx.beginPath();
  ctx.moveTo(96, bandY + bandH / 2);
  ctx.lineTo(W - 96, bandY + bandH / 2);
  ctx.stroke();

  const bars = 64;
  const innerW = W - 192;
  for (let i = 0; i < bars; i++) {
    const nx = i / (bars - 1);
    const dist = Math.abs(nx - 0.5) * 2;
    const base = Math.abs(
      Math.sin(i * 0.51 + data.seed * 0.013) * 0.6 +
      Math.sin(i * 0.19 - data.seed * 0.007) * 0.4
    );
    const amp = 5 + base * 52;
    const red = dist < 0.5;
    ctx.fillStyle = red ? 'rgba(179,40,45,.82)' : 'rgba(201,162,39,.85)';
    const bw = Math.max(2, innerW / bars * 0.44);
    const x = 96 + nx * innerW - bw / 2;
    ctx.beginPath();
    ctx.roundRect(x, bandY + bandH / 2 - amp, bw, amp * 2, 2);
    ctx.fill();
  }

  /* 我的心里话 */
  ctx.fillStyle = '#8a6a4a';
  ctx.font = '18px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('我的心里话', 96, 812);

  ctx.fillStyle = '#2b1d15';
  ctx.font = '30px "Songti SC","STSong","SimSun",serif';
  const bodyLines = wrapText(ctx, data.text, 690).slice(0, 5);
  bodyLines.forEach((ln, i) => ctx.fillText(ln, 96, 868 + i * 50));

  /* 印章 */
  const sealX = W - 148, sealY = 1030;
  ctx.save();
  ctx.translate(sealX, sealY);
  ctx.rotate(-0.12);
  ctx.strokeStyle = 'rgba(140,27,32,.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140,27,32,.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(140,27,32,.85)';
  ctx.textAlign = 'center';
  ctx.font = '700 22px "Songti SC","STSong","SimSun",serif';
  ctx.fillText('声纹', 0, -4);
  ctx.font = '700 22px "Songti SC","STSong","SimSun",serif';
  ctx.fillText('为信', 0, 26);
  ctx.restore();

  /* 页脚 */
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6b5038';
  ctx.font = '20px "Songti SC","STSong","SimSun",serif';
  ctx.fillText('以声为纹 · 以信为桥', W / 2, 1092);

  const d = data.date;
  const dateStr = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  ctx.fillStyle = '#8a6a4a';
  ctx.font = '17px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(dateStr, W / 2, 1128);

  ctx.fillStyle = 'rgba(120,90,60,.75)';
  ctx.font = '14px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('家书摘录据公开史料整理 · AI形象为艺术演绎 · 录音仅存本机', W / 2, 1158);
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of String(text)) {
    if (ch === '\n') { lines.push(line); line = ''; continue; }
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/* 下载 */
$('#downloadCard').addEventListener('click', () => {
  const canvas = $('#cardCanvas');
  const data = sharedCard || cardData();
  drawCard(canvas, data);
  const a = document.createElement('a');
  a.download = `声纹里的红色信-${Date.now()}.png`;
  a.href = canvas.toDataURL('image/png');
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast('图片已保存到本地');
});

/* 分享（仅文字卡片） */
$('#copyShare').addEventListener('click', async () => {
  const data = sharedCard || cardData();
  const payload = { q: data.quote, t: data.text, n: data.name, s: data.seed };
  const base = location.href.split('#')[0];
  const url = `${base}#card=${encodeURIComponent(JSON.stringify(payload))}`;
  const shareText =
`【声纹里的红色信 · 纪念信笺】
九十年前的家书：「${data.quote}」
我的心里话：${data.text}
—— 以声为纹，以信为桥
（录音仅保存在我的本机，不随分享上传）
${url}`;

  try {
    await navigator.clipboard.writeText(shareText);
    toast('分享文案已复制；录音仍只在本机');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = shareText;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('分享文案已复制；录音仍只在本机'); }
    catch (err) { toast('复制失败，可手动保存卡片图片'); }
    ta.remove();
  }
});

$('#restart').addEventListener('click', () => {
  m3.histDone = m3.myDone = m3.merged = false;
  sharedCard = null;
  $('#mergeStage').classList.remove('is-merging');
  $('#mergeVeil').classList.remove('is-on');
  $('#mergeActions').hidden = true;
  toast('回到首页，可以再走一遍');
});

/* 分享卡片落地：只带文字，不带音频 */
function consumeSharedCard() {
  const m = location.hash.match(/#card=(.+)$/);
  if (!m) return false;
  try {
    const p = JSON.parse(decodeURIComponent(m[1]));
    if (!p || typeof p.t !== 'string') return false;
    sharedCard = {
      quote: String(p.q || '').slice(0, 120),
      text: String(p.t).slice(0, 200),
      seed: Number(p.s) || 7,
      name: String(p.n || '欧阳洪长'),
      meta: '1934年 · 中央红军战略转移途中',
      date: new Date()
    };
    go(6);
    toast('已打开一封分享来的纪念信笺');
    return true;
  } catch (e) { return false; }
}

/* ========== 语音合成封装 ========== */
function ttsSupported() { return 'speechSynthesis' in window; }
let zhVoice = null;

function pickVoice() {
  if (!ttsSupported()) return;
  const voices = speechSynthesis.getVoices();
  zhVoice = voices.find(v => /zh-CN/i.test(v.lang) && /female|Xiaoxiao|Ting|Hui|Sinji/i.test(v.name))
    || voices.find(v => /zh-CN/i.test(v.lang))
    || voices.find(v => /^zh/i.test(v.lang))
    || null;
}
if (ttsSupported()) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

function speak(text, { rate = 0.85, onEnd } = {}) {
  stopAllSpeech();
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    onEnd && onEnd();
  };

  if (!ttsSupported()) {
    const dur = Math.min(16000, 1800 + text.length * 140);
    const timer = setTimeout(finish, dur);
    return { cancel() { clearTimeout(timer); } };
  }

  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  u.rate = rate;
  u.pitch = 0.95;
  if (zhVoice) u.voice = zhVoice;
  u.onend = finish;
  u.onerror = finish;
  speechSynthesis.speak(u);

  /* 兜底：部分浏览器 onend 不触发，按字数估算并强制收尾 */
  const est = Math.min(60000, 2600 + text.length * 210);
  const safety = setTimeout(() => {
    try { speechSynthesis.cancel(); } catch (e) {}
    finish();
  }, est);
  return {
    cancel() {
      clearTimeout(safety);
      finished = true;
      speechSynthesis.cancel();
    }
  };
}

function stopAllSpeech() {
  if (ttsSupported()) {
    try { speechSynthesis.cancel(); } catch (e) {}
  }
}

/* ========== 12. 启动 ========== */
Store.load();

/* 全局点击：关闭遮罩时清理语音 */
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!letterModal.hidden) { stopLmAll(); if (lmWave) lmWave.stop(); hideOverlay(letterMask, letterModal); }
    else if (!ctxModal.hidden) closeCtxModal();
    else if (!photoModal.hidden) closePhoto();
    else if (!infoModal.hidden) hideOverlay(infoMask, infoModal);
    else if (!navSheet.hidden) closeNav();
  }
});

/* 页面离开前停止播放 */
window.addEventListener('pagehide', stopAllSpeech);

/* 首次渲染 */
renderLetters();
syncSelfUI();
renderGallery();

/* 支持 #m=3 这类直达链接，便于分享某个模块 */
if (!consumeSharedCard()) {
  const mm = location.hash.match(/#m=(\d)$/);
  if (mm) go(Number(mm[1]));
}

/* 让浏览器解锁音频（部分移动端需要一次用户手势） */
document.addEventListener('pointerdown', function unlock() {
  if (window.AudioContext || window.webkitAudioContext) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const c = new AC();
      c.resume().then(() => c.close()).catch(() => {});
    } catch (e) {}
  }
  document.removeEventListener('pointerdown', unlock);
}, { once: true });
