import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import {
  CURATED_QUESTIONS,
  buildQuestionIssueUrl,
  findSimilarQuestion,
  type CuratedQuestion,
  type LifeStage,
  type QuestionColor,
} from './data/questions';
import {
  clearByokKey,
  getByokStatus,
  sendCoachMessage,
  setByokKey,
  type ByokProvider,
  type ByokStatus,
  type ChatTurn,
  type CoachMode,
} from './lib/coachClient';
import {
  copySkillMarkdown,
  downloadSkillMarkdown,
  getSkillFilename,
} from './lib/skillExporter';
import {
  buildBarcodeBars,
  buildTicketNumber,
  getTicketDateInfo,
  renderExhibitionTicket,
  type RenderedExhibitionTicket,
} from './lib/exhibitionTicket';
import {
  loadFilteredArchivePioneers,
  type ArchivePioneer,
} from './lib/archiveLoader';
import InfiniteGalleryCorridor from './components/InfiniteGalleryCorridor';
import './App.css';

type SceneId = 'hero' | 'wall' | 'salon' | 'gallery' | 'gifts';
type Lang = 'zh' | 'en';
type HallTabId = 0 | 1 | 2 | 3 | 4;
type TemperamentFilter = 'all' | 'NT' | 'NF' | 'SJ' | 'SP';

interface FigureProfile {
  id: string;
  nameZh: string;
  nameEn: string;
  signature: string;
  mbti: string;
  temperament: 'NT' | 'NF' | 'SJ' | 'SP';
  era: string;
  wordmark: string;
  fieldZh: string;
  fieldEn: string;
  bioZh: string;
  bioEn: string;
  monogram: string;
  color: QuestionColor | 'silver';
  portraitUrl: string;
  chaptersZh: [string, string, string, string, string];
  chaptersEn: [string, string, string, string, string];
}

interface MbtiMeta {
  code: string;
  archetypeZh: string;
  archetypeEn: string;
  blindSpotZh: string;
  blindSpotEn: string;
}

const HALL_TAB_LABELS: Array<{ zh: string; en: string }> = [
  { zh: '思维方法', en: 'Thinking' },
  { zh: '认知体系', en: 'Cognition' },
  { zh: '行动策略', en: 'Strategy' },
  { zh: '代表作品', en: 'Key Works' },
  { zh: '影响力', en: 'Impact' },
];

const TEMPERAMENT_FILTERS: Array<{ id: TemperamentFilter; zh: string; en: string }> = [
  { id: 'all', zh: '全部', en: 'All' },
  { id: 'NT', zh: 'NT 理性', en: 'NT Analysts' },
  { id: 'NF', zh: 'NF 理想', en: 'NF Diplomats' },
  { id: 'SJ', zh: 'SJ 守护', en: 'SJ Sentinels' },
  { id: 'SP', zh: 'SP 行动', en: 'SP Explorers' },
];

const FLAGSHIP_FIGURES: FigureProfile[] = [
  {
    id: 'ruth-bader-ginsburg',
    nameZh: '鲁斯·巴德·金斯伯格',
    nameEn: 'Ruth Bader Ginsburg',
    signature: 'ruth.',
    mbti: 'INTJ',
    temperament: 'NT',
    era: '1933–2020',
    wordmark: 'DISSENT',
    fieldZh: '法学家与大法官',
    fieldEn: 'Jurist & Supreme Court Justice',
    bioZh: '长期推动性别平等判例演进，成为美国最高法院历史上的标志性人物。',
    bioEn: 'Built landmark legal precedents advancing gender equality before and on the US Supreme Court.',
    monogram: '金',
    color: 'plum',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ruth_Bader_Ginsburg_2016_portrait_cropped.jpg?width=900',
    chaptersZh: [
      '按顺序选择能撬动全局的典型案例',
      '在立场相左时依然保持清晰克制的论证，用逻辑和耐心推动结构性改变。',
      '即使一时少数，也认真写下未来读者可以援引的异议意见书。',
      '长期代理与撰写美国最高法院平等判例与异议意见书',
      '推动制度层面的性别平等与程序正义，成为跨世代法律行动者的坐标。',
    ],
    chaptersEn: [
      'Sequence strategic cases that shift precedent',
      'Keep arguments lucid even across sharp disagreement, relying on patient structural reasoning.',
      'Write careful dissents that serve future readers and courts.',
      'Landmark equality briefs and Supreme Court dissenting opinions',
      'Advanced institutional gender equality through law.',
    ],
  },
  {
    id: 'marie-curie',
    nameZh: '玛丽·居里',
    nameEn: 'Marie Curie',
    signature: 'marie.',
    mbti: 'INTJ',
    temperament: 'NT',
    era: '1867–1934',
    wordmark: 'RADIUM',
    fieldZh: '物理与化学科学家',
    fieldEn: 'Physicist & Chemist',
    bioZh: '首位获得诺贝尔奖的女性，也是唯一在两个不同科学领域获奖的科学家。',
    bioEn: 'First woman to win a Nobel Prize, and the only scientist honored in two distinct scientific fields.',
    monogram: '居',
    color: 'cobalt',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Marie_Curie_c1920.jpg?width=900',
    chaptersZh: [
      '以原始实验数据校准判断，而非追随外界风声',
      '将宏大谜题拆解为可重复验证的小步骤，用严谨记录替代情绪化焦虑。',
      '在资源匮乏里守住长期专注的节律，每天推进一段真实可核实的实验。',
      '放射性研究与镭、钋元素的分离与命名',
      '首位跨物理与化学两度获得诺贝尔奖的科学家。',
    ],
    chaptersEn: [
      'Anchor judgment in primary data, not noise',
      'Break vast mysteries into repeatable steps and careful measurements.',
      'Guard long-horizon focus under scarcity with daily verified work.',
      'Isolation of radium and polonium and radioactivity research',
      'Only scientist awarded Nobels in two distinct sciences.',
    ],
  },
  {
    id: 'virginia-woolf',
    nameZh: '弗吉尼亚·伍尔夫',
    nameEn: 'Virginia Woolf',
    signature: 'virginia.',
    mbti: 'INFP',
    temperament: 'NF',
    era: '1882–1941',
    wordmark: 'ROOM',
    fieldZh: '现代主义作家与文学评论家',
    fieldEn: 'Modernist Writer & Critic',
    bioZh: '以意识流写作及《一间自己的房间》对女性写作独立空间的讨论闻名。',
    bioEn: 'Renowned for modernist prose and examining women’s need for independent space and income to create.',
    monogram: '伍',
    color: 'silver',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/George_Charles_Beresford_-_Virginia_Woolf_in_1902_-_Restoration.jpg?width=900',
    chaptersZh: [
      '先捍卫每天不被打扰的独立时间与心理边界',
      '承认物质独立与个人空间是创作自由的地基，而非自私的奢求。',
      '允许思绪先自由流动，再在第二轮进入结构编辑。',
      '《一间自己的房间》《达洛卫夫人》《到灯塔去》',
      '深刻塑造现代主义文学与女性写作独立议题。',
    ],
    chaptersEn: [
      'Protect uninterrupted daily solitude first',
      'Recognize financial room and physical space as creative bedrock.',
      'Let perception flow before editing structure.',
      'A Room of One’s Own, Mrs Dalloway, To the Lighthouse',
      'Shaped modernist literature and conversations on creative autonomy.',
    ],
  },
  {
    id: 'tu-youyou',
    nameZh: '屠呦呦',
    nameEn: 'Tu Youyou',
    signature: 'youyou.',
    mbti: 'ISTJ',
    temperament: 'SJ',
    era: '1930–',
    wordmark: 'HERB',
    fieldZh: '药学家',
    fieldEn: 'Pharmaceutical Chemist',
    bioZh: '因发现青蒿素并显著降低疟疾死亡率获得诺贝尔生理学或医学奖。',
    bioEn: 'Awarded the Nobel Prize in Physiology or Medicine for discovering artemisinin against malaria.',
    monogram: '屠',
    color: 'emerald',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/D810_4987_Tu_Youyou,_medicine_(22945001843)_(cropped).jpg?width=900',
    chaptersZh: [
      '在旧文献里重新寻找被忽略的关键线索',
      '遇到反复失败时首先怀疑提取方法与温度条件，而不是否定问题本身。',
      '把复杂任务拆解为有清晰编号的实验日志，逐项核验。',
      '发现青蒿素并建立低温乙醚提取工艺',
      '大幅降低全球疟疾死亡率，获诺贝尔生理学或医学奖。',
    ],
    chaptersEn: [
      'Re-read overlooked clues in prior archives',
      'Question the extraction method after failures instead of giving up on the problem.',
      'Log every iteration into numbered trials.',
      'Discovery and low-temperature extraction of artemisinin',
      'Saved millions of lives against malaria worldwide.',
    ],
  },
  {
    id: 'ada-lovelace',
    nameZh: '阿达·洛芙莱斯',
    nameEn: 'Ada Lovelace',
    signature: 'ada.',
    mbti: 'ENTP',
    temperament: 'NT',
    era: '1815–1852',
    wordmark: 'ORBIT',
    fieldZh: '数学家与计算先驱',
    fieldEn: 'Mathematician & Computing Pioneer',
    bioZh: '为巴贝奇分析机编写了被公认为最早的计算机算法说明。',
    bioEn: 'Authored what is widely recognized as the first algorithm intended for a computing machine.',
    monogram: '达',
    color: 'charcoal',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ada_Lovelace_portrait.jpg?width=800',
    chaptersZh: [
      '把诗意想象与严格数学证明放在同一张工作台上',
      '追问工具除了算数之外，还能如何表达抽象关系与结构之美。',
      '用清晰注释把复杂的抽象跃迁写给后来者。',
      '《分析机概论》附注及伯努利数算法说明',
      '预见通用计算机器超越纯数值演算的可能性。',
    ],
    chaptersEn: [
      'Pair poetic imagination with formal proof',
      'Ask what structures a tool can express beyond arithmetic.',
      'Document abstractions clearly for future minds.',
      'Notes on the Analytical Engine with the first algorithm',
      'Envisioned general-purpose computing beyond arithmetic.',
    ],
  },
  {
    id: 'toni-morrison',
    nameZh: '托妮·莫里森',
    nameEn: 'Toni Morrison',
    signature: 'toni.',
    mbti: 'INFJ',
    temperament: 'NF',
    era: '1931–2019',
    wordmark: 'VIVA',
    fieldZh: '小说家与编辑',
    fieldEn: 'Novelist & Editor',
    bioZh: '首位获得诺贝尔文学奖的非裔美国女性，以厚重的历史叙事见长。',
    bioEn: 'First Black woman to win the Nobel Prize in Literature, celebrated for lyrical historical fiction.',
    monogram: '莫',
    color: 'vermilion',
    portraitUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Toni_Morrison_%283x4_cropped%29.jpg',
    chaptersZh: [
      '去写那本你在书架上一直还没看到的书',
      '在日常工作与家庭职责缝隙里，建立不可动摇的晨间写作窗口。',
      '先忠实记录真实经验与质感，再在修订中打磨语言节奏。',
      '《宠儿》《最蓝的眼睛》等诺奖文学代表作',
      '首位获得诺贝尔文学奖的非裔美国女性。',
    ],
    chaptersEn: [
      'Write the book you still cannot find on the shelf',
      'Carve a steady morning window amid obligations.',
      'Record lived texture first, refine cadence later.',
      'Beloved, The Bluest Eye, and landmark essays',
      'First Black woman to win the Nobel Prize in Literature.',
    ],
  },
  {
    id: 'jane-goodall',
    nameZh: '珍·古道尔',
    nameEn: 'Jane Goodall',
    signature: 'jane.',
    mbti: 'INFJ',
    temperament: 'NF',
    era: '1934–',
    wordmark: 'ROOTS',
    fieldZh: '灵长类学家与环保倡导者',
    fieldEn: 'Primatologist & Conservationist',
    bioZh: '通过长期野外观察革新了人类对黑猩猩工具使用与社会行为的认识。',
    bioEn: 'Transformed scientific understanding of chimpanzee tool use and social bonds through patient fieldwork.',
    monogram: '珍',
    color: 'amber',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Jane_Goodall_2015_(cropped).jpg?width=900',
    chaptersZh: [
      '在急着贴标签之前，先长时间安静地观察',
      '把微小的日常田野记录积累成可靠而动人的证据。',
      '用耐心与尊重换取陌生环境的信任。',
      '贡贝森林长期黑猩猩野外研究与生态倡导',
      '重塑人类对动物智能与自然共生的理解。',
    ],
    chaptersEn: [
      'Observe quietly before rushing to label',
      'Compound small daily logs into solid evidence.',
      'Earn trust in unfamiliar territory with patience.',
      'Gombe chimpanzee field research and global conservation',
      'Reshaped understanding of animal intelligence and empathy.',
    ],
  },
  {
    id: 'grace-hopper',
    nameZh: '格蕾丝·霍珀',
    nameEn: 'Grace Hopper',
    signature: 'grace.',
    mbti: 'ENTJ',
    temperament: 'NT',
    era: '1906–1992',
    wordmark: 'COMPILE',
    fieldZh: '计算机科学家',
    fieldEn: 'Computer Scientist',
    bioZh: '推动早期编译器开发并深刻影响 COBOL 等高级编程语言的诞生。',
    bioEn: 'Pioneered early compiler technology and helped shape machine-independent programming languages.',
    monogram: '霍',
    color: 'slate',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Commodore_Grace_M._Hopper,_USN_(covered).jpg?width=900',
    chaptersZh: [
      '质疑「我们一直都是这么做的」惯性说法',
      '把重复的手工劳动抽象成可复用、可传播的工具。',
      '用直观比喻向非技术者讲清复杂系统概念。',
      '早期编译器 A-0 与 COBOL 语言推动工作',
      '让编程逐步脱离机器码，惠及更广泛的开发者。',
    ],
    chaptersEn: [
      'Challenge habits kept solely by inertia',
      'Abstract repetitive labor into reusable tools.',
      'Explain technical ideas with concrete metaphors.',
      'Early A-0 compiler and COBOL standardization work',
      'Made programming accessible beyond raw machine code.',
    ],
  },
];

const MBTI_LIST: MbtiMeta[] = [
  { code: 'INTJ', archetypeZh: '战略建筑师', archetypeEn: 'Strategic Architect', blindSpotZh: '容易在心里推演到 100% 才行动，忽略小步试错带来的真实反馈。', blindSpotEn: 'Can over-model internally before testing small, real-world feedback.' },
  { code: 'INTP', archetypeZh: '概念解构者', archetypeEn: 'Concept Analyst', blindSpotZh: '容易沉迷于更优雅的逻辑框架，而推迟做出当下足够好的决定。', blindSpotEn: 'May chase a cleaner theory while postponing a good-enough choice.' },
  { code: 'ENTJ', archetypeZh: '秩序推进者', archetypeEn: 'Order Builder', blindSpotZh: '习惯用效率衡量一切，可能无意中跳过自己的疲惫与情绪信号。', blindSpotEn: 'Often optimizes for velocity while muting fatigue or emotional cues.' },
  { code: 'ENTP', archetypeZh: '边界破局者', archetypeEn: 'Boundary Breaker', blindSpotZh: '看见太多可能性后容易分散精力，忘记给一个核心实验足够时间。', blindSpotEn: 'Sees abundant paths and may scatter energy before one experiment matures.' },
  { code: 'INFJ', archetypeZh: '静水流深者', archetypeEn: 'Quiet Visionary', blindSpotZh: '倾向提前替别人承担情绪后果，迟迟不肯划出清楚的个人边界。', blindSpotEn: 'Tends to pre-absorb others’ feelings and delay clear boundaries.' },
  { code: 'INFP', archetypeZh: '价值守护者', archetypeEn: 'Value Keeper', blindSpotZh: '害怕行动不够纯粹而陷入反复自我审视，错过从粗糙开始的机会。', blindSpotEn: 'Fears imperfect action and may stall instead of starting rough.' },
  { code: 'ENFJ', archetypeZh: '共振连接者', archetypeEn: 'Resonant Connector', blindSpotZh: '擅长照顾集体氛围，却容易把自己的真实需求排到最后一位。', blindSpotEn: 'Great at holding space for everyone else while putting personal needs last.' },
  { code: 'ENFP', archetypeZh: '灵感点火者', archetypeEn: 'Spark Seeker', blindSpotZh: '对新鲜感极度敏感，在需要枯燥重复沉淀的阶段容易自我怀疑。', blindSpotEn: 'Thrives on novelty and may doubt herself during quiet, repetitive mastery.' },
  { code: 'ISTJ', archetypeZh: '基石守望者', archetypeEn: 'Steady Steward', blindSpotZh: '习惯对承诺高度负责，哪怕环境已变也难以先为自己松绑。', blindSpotEn: 'Stays deeply loyal to past commitments even after conditions shift.' },
  { code: 'ISFJ', archetypeZh: '温柔支撑者', archetypeEn: 'Quiet Anchor', blindSpotZh: '把体贴当成本能，拒绝他人期待时会产生不必要的愧疚感。', blindSpotEn: 'Treats accommodation as duty and feels guilty when setting limits.' },
  { code: 'ESTJ', archetypeZh: '现实执行者', archetypeEn: 'Practical Driver', blindSpotZh: '面对不确定性时倾向靠加倍努力控制局面，忽略允许自己停一下。', blindSpotEn: 'Meets uncertainty with extra control rather than strategic pauses.' },
  { code: 'ESFJ', archetypeZh: '关系织造者', archetypeEn: 'Harmony Weaver', blindSpotZh: '容易用外界反馈确认自身价值，害怕表达不同意见引发摩擦。', blindSpotEn: 'May tie self-worth to harmony and avoid healthy friction.' },
  { code: 'ISTP', archetypeZh: '冷静实测者', archetypeEn: 'Calm Tester', blindSpotZh: '习惯独处消化问题，有时忽略向信任的人求助能大幅降低成本。', blindSpotEn: 'Processes problems alone when asking a trusted ally would lighten the load.' },
  { code: 'ISFP', archetypeZh: '直觉创作者', archetypeEn: 'Intuitive Maker', blindSpotZh: '重视当下的真实感受，但在谈报酬与长期规划时容易提前退让。', blindSpotEn: 'Honors present authenticity yet may under-advocate in long-term negotiations.' },
  { code: 'ESTP', archetypeZh: '即时行动者', archetypeEn: 'Direct Mover', blindSpotZh: '擅长快速破局，偶尔会在情绪尚未沉淀时就急着翻篇。', blindSpotEn: 'Solves fast in the moment while sometimes skipping deeper reflection.' },
  { code: 'ESFP', archetypeZh: '在场体验者', archetypeEn: 'Present Creator', blindSpotZh: '容易被他人的即时反应牵引，忘记留出不被打扰的独处思考窗口。', blindSpotEn: 'Tunes into the room easily and can forget to guard quiet solo thinking time.' },
];

const QUIZ_ROUNDS = [
  { qZh: '周末终于空出一天，你更想怎么恢复精力？', qEn: 'With a free weekend day, how do you recharge first?', aZh: '关掉消息，一个人安静阅读或整理思绪', aEn: 'Mute messages and enjoy quiet solo thinking', bZh: '约信任的人聊聊近况或出门看展', bEn: 'Meet a trusted friend or explore an exhibition', letterA: 'I', letterB: 'E' },
  { qZh: '面对一个模糊的新机会，你最先关注什么？', qEn: 'Facing an ambiguous opportunity, what catches your eye first?', aZh: '它背后隐藏的长期趋势与新可能', aEn: 'Long-term patterns and new possibilities', bZh: '眼前已经明确的事实、资源与步骤', bEn: 'Concrete facts, resources, and first steps', letterA: 'N', letterB: 'S' },
  { qZh: '做困难决定时，你更信任哪一把尺子？', qEn: 'For a tough choice, which compass do you trust more?', aZh: '逻辑一致性与可验证的客观标准', aEn: 'Logical consistency and objective criteria', bZh: '我的内在价值感以及对他人的真实影响', bEn: 'Inner values and human impact', letterA: 'T', letterB: 'F' },
  { qZh: '推进一项重要计划时，哪种节奏让你更安心？', qEn: 'Which pace makes you feel calmer on an important project?', aZh: '提前划出明确里程碑和截止时间', aEn: 'Clear milestones and firm checkpoints', bZh: '保留弹性，边做边根据反馈调整', bEn: 'Flexible room to adapt as feedback arrives', letterA: 'J', letterB: 'P' },
  { qZh: '此刻走进博物馆，你最想带走哪件礼物？', qEn: 'Stepping inside today, what would you love to take home?', aZh: '一把把困惑拆清楚的冷静视角', aEn: 'A lucid lens to untangle one dilemma', bZh: '一份允许自己慢下来尝试的底气', bEn: 'Permission to test slowly without self-blame', letterA: 'T', letterB: 'F' },
];

const DAILY_CARDS = [
  { id: 'c1', day: 'DAY 001', mbti: 'INTJ', figureZh: '玛丽·居里', figureEn: 'Marie Curie', promptZh: '今天只区分一件事：哪一个担心是「真实的数据」，哪一个只是「还没发生的想象」？', promptEn: 'Separate one worry today: what is real data, and what is merely an unhappened scenario?' },
  { id: 'c2', day: 'DAY 002', mbti: 'INFP', figureZh: '弗吉尼亚·伍尔夫', figureEn: 'Virginia Woolf', promptZh: '为自己留出 45 分钟不被打扰的空间：不为了取悦谁，只为了听见你自己的句子。', promptEn: 'Guard 45 uninterrupted minutes today—only to hear your own sentence.' },
  { id: 'c3', day: 'DAY 003', mbti: 'ISTJ', figureZh: '屠呦呦', figureEn: 'Tu Youyou', promptZh: '把你正在犹豫的大决定拆成一个本周就能验证的小实验。', promptEn: 'Break one intimidating decision into a tiny experiment you can test this week.' },
  { id: 'c4', day: 'DAY 004', mbti: 'INFJ', figureZh: '珍·古道尔', figureEn: 'Jane Goodall', promptZh: '如果把「讨好别人」的精力抽回 20%，你最想把它投向哪一件长期的事？', promptEn: 'If you reclaimed 20% of your accommodating energy, which long craft would receive it?' },
  { id: 'c5', day: 'DAY 005', mbti: 'ENTJ', figureZh: '格蕾丝·霍珀', figureEn: 'Grace Hopper', promptZh: '写下一句你最近常说「我们一直都是这么做的」的事，问自己它现在还成立吗？', promptEn: 'Write one habit kept only by "we have always done it this way"—does it still serve you?' },
];

const PILL_ROTATIONS = [-4, 2, -2, 3, -5, 1, -3, 4];
const STORAGE_KEY_CUSTOM_QS = 'wam_custom_questions_v2';
const STORAGE_KEY_COUNTS = 'wam_resonance_counts_v2';
const CANONICAL_SITE_URL = 'https://awakening.mangofolio.com/';
const ARCHIVE_PAGE_SIZE = 20;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors.
  }
}

function pickRandomThree(items: FigureProfile[], excludeIds: string[] = []): FigureProfile[] {
  const pool = items.filter((f) => !excludeIds.includes(f.id));
  const source = pool.length >= 3 ? pool : items;
  return [...source].sort(() => Math.random() - 0.5).slice(0, 3);
}

const TEMPERAMENT_COLORS: Record<'NT' | 'NF' | 'SJ' | 'SP', QuestionColor> = {
  NT: 'cobalt',
  NF: 'plum',
  SJ: 'emerald',
  SP: 'amber',
};

const TEMPERAMENT_LABELS: Record<'NT' | 'NF' | 'SJ' | 'SP', { zh: string; en: string }> = {
  NT: { zh: '理性分析者', en: 'Analyst' },
  NF: { zh: '理想外交家', en: 'Diplomat' },
  SJ: { zh: '稳健守护者', en: 'Sentinel' },
  SP: { zh: '行动探索者', en: 'Explorer' },
};

function archivePioneerToFlagship(entry: ArchivePioneer): FigureProfile {
  const nameZh = entry.name.trim();
  const nameEn = (entry.nameEn || entry.name).trim();
  const safeTemperament: FigureProfile['temperament'] =
    entry.temperament === 'OTHER' ? 'NF' : entry.temperament;
  const tempLabel = TEMPERAMENT_LABELS[safeTemperament];
  const color = TEMPERAMENT_COLORS[safeTemperament] || 'slate';
  const fieldZh = entry.field?.trim() || `${entry.mbti} ${tempLabel.zh}`;
  const fieldEn = entry.field?.trim() || `${entry.mbti} ${tempLabel.en}`;
  const bioZh = entry.bio?.trim() || entry.works?.trim() || fieldZh;
  const bioEn = entry.bio?.trim() || entry.works?.trim() || fieldEn;
  const worksText = entry.works?.trim();
  const eraText = entry.era?.trim();
  const sigSeed = nameEn.split(/[\s·•]+/)[0].toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, '') || 'pioneer';

  return {
    id: entry.id,
    nameZh,
    nameEn,
    signature: `${sigSeed.slice(0, 12)}.`,
    mbti: entry.mbti,
    temperament: safeTemperament,
    era: eraText || '',
    wordmark: entry.mbti,
    fieldZh,
    fieldEn,
    bioZh,
    bioEn,
    monogram: nameZh.charAt(0) || nameEn.charAt(0).toUpperCase() || '她',
    color,
    portraitUrl: '',
    chaptersZh: [
      bioZh,
      `${entry.mbti}（${entry.temperament} · ${tempLabel.zh}）视角下的 ${fieldZh} 档案。`,
      worksText
        ? `可参考她在「${fieldZh}」中的代表实践：${worksText}。`
        : `从她所在的领域（${fieldZh}${eraText ? ` · ${eraText}` : ''}）出发，把问题拆解为眼前可核实的一小步。`,
      worksText || `${fieldZh}相关实践（馆藏名录暂未单列作品条目）`,
      `${eraText ? `${eraText} · ` : ''}${fieldZh}。${bioZh}`,
    ],
    chaptersEn: [
      bioEn,
      `${entry.mbti} (${entry.temperament} · ${tempLabel.en}) archive note in ${fieldEn}.`,
      worksText
        ? `Reference work in ${fieldEn}: ${worksText}.`
        : `Anchored in ${fieldEn}${eraText ? ` (${eraText})` : ''}, start with one concrete step you can test today.`,
      worksText || `Verified ${fieldEn} archive entry (no separate works list recorded).`,
      `${eraText ? `${eraText} · ` : ''}${fieldEn}. ${bioEn}`,
    ],
  };
}

function buildCuratedCoachReply(
  mode: CoachMode,
  lang: Lang,
  mbtiMeta: MbtiMeta,
  figure: FigureProfile,
  userMessage: string
): string {
  const figName = lang === 'zh' ? figure.nameZh : figure.nameEn;
  const figBio = lang === 'zh' ? figure.bioZh : figure.bioEn;
  if (mode === 'coach') {
    return lang === 'zh'
      ? `收到你的想法：「${userMessage.slice(0, 36)}${userMessage.length > 36 ? '…' : ''}」。\n从 ${mbtiMeta.code} 常见盲区来看：${mbtiMeta.blindSpotZh}\n\n我不替你下决定——你觉得此刻真正拦住你的，是资源不足，还是担心第一步不够完美？`
      : `I hear you.\nA common ${mbtiMeta.code} blind spot here: ${mbtiMeta.blindSpotEn}\n\nWithout deciding for you: is what holds you back a lack of resources, or fear of an imperfect first step?`;
  }
  return lang === 'zh'
    ? `顾问模式建议（${mbtiMeta.code} · 参考 ${figName}）：\n1. 先写出 1 个硬限制和 2 个其实可调整的假设。\n2. 借镜她专注核心问题的方式（${figBio}），设计一个 48 小时可验证的小动作。\n3. 约定两周后复盘，不把今天当成终身判决。`
    : `Advisor mode (${mbtiMeta.code}):\n1. List one hard constraint and two negotiable assumptions.\n2. Run one small 48-hour test for real feedback.\n3. Set a two-week review instead of treating today as final.`;
}

function buildFigureReply(
  figure: FigureProfile,
  tabIdx: HallTabId,
  lang: Lang,
  userMsg: string
): string {
  const name = lang === 'zh' ? figure.nameZh : figure.nameEn;
  const insight = lang === 'zh' ? figure.chaptersZh[tabIdx] : figure.chaptersEn[tabIdx];
  const label = lang === 'zh' ? HALL_TAB_LABELS[tabIdx].zh : HALL_TAB_LABELS[tabIdx].en;
  return lang === 'zh'
    ? `（馆藏精选回应 · ${name}）关于「${userMsg.slice(0, 32)}」，结合「${label}」切面来看：${insight}。可以先从你手边最具体的一件小事开始练习，而不是等外部条件全部就绪。`
    : `(Curated archive · ${name}) On "${userMsg.slice(0, 32)}", from her ${label} note: ${insight}. Start with one concrete step within reach today.`;
}

function PortraitImg({ figure, className }: { figure: FigureProfile; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [figure.id, figure.portraitUrl]);

  const isLightField = figure.color === 'linen' || figure.color === 'amber';
  if (!figure.portraitUrl || failed) {
    return (
      <span
        className={`portrait-fallback-mono ${isLightField ? 'is-light-mono' : ''}`}
        aria-hidden="true"
      >
        {figure.monogram}
      </span>
    );
  }
  return (
    <img
      src={figure.portraitUrl}
      alt={figure.nameEn}
      loading="eager"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={
        className || `portrait-layer ${isLightField ? 'portrait-blend-light' : 'portrait-blend-dark'}`
      }
    />
  );
}

function CinemaPortrait({ figure, lang, className }: { figure: FigureProfile; lang: Lang; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [figure.id, figure.portraitUrl]);

  if (!figure.portraitUrl || failed) {
    return (
      <div className={`cinema-portrait-monogram cf-${figure.color}`} aria-label={figure.nameEn}>
        <div className="cinema-portrait-monogram-char">{figure.monogram}</div>
        <div className="cinema-portrait-monogram-name">
          {lang === 'zh' ? figure.nameZh : figure.nameEn}
        </div>
      </div>
    );
  }

  return (
    <img
      src={figure.portraitUrl}
      alt={lang === 'zh' ? figure.nameZh : figure.nameEn}
      loading="eager"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className || 'cinema-portrait-img'}
    />
  );
}

function PioneerChipAvatar({ figure }: { figure: FigureProfile }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [figure.id, figure.portraitUrl]);

  if (!figure.portraitUrl || failed) {
    return (
      <span className={`pioneer-chip-swatch cf-${figure.color}`}>
        {figure.monogram}
      </span>
    );
  }
  return (
    <span className={`pioneer-chip-swatch cf-${figure.color}`}>
      <img
        src={figure.portraitUrl}
        alt={figure.nameEn}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="pioneer-chip-img"
      />
    </span>
  );
}

export default function App() {
  const [scene, setScene] = useState<SceneId>('hero');
  const [lang, setLang] = useState<Lang>('zh');
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  // Hero triptych (desktop) + auto-advancing horizontal carousel (mobile)
  const [heroFigures, setHeroFigures] = useState<FigureProfile[]>(() => [
    FLAGSHIP_FIGURES[0],
    FLAGSHIP_FIGURES[1],
    FLAGSHIP_FIGURES[2],
  ]);
  const [heroSeed, setHeroSeed] = useState(1);
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const heroTouchStartX = useRef<number | null>(null);

  const [showQuiz, setShowQuiz] = useState(false);
  const [showMbtiPicker, setShowMbtiPicker] = useState(false);
  const [quizStep, setQuizStep] = useState(0);
  const [quizLetters, setQuizLetters] = useState<string[]>([]);

  // Scene 02
  const [customQuestions, setCustomQuestions] = useState<CuratedQuestion[]>(() =>
    safeReadJson<CuratedQuestion[]>(STORAGE_KEY_CUSTOM_QS, [])
  );
  const [extraCounts, setExtraCounts] = useState<Record<string, number>>(() =>
    safeReadJson<Record<string, number>>(STORAGE_KEY_COUNTS, {})
  );
  const [stageFilter, setStageFilter] = useState<'all' | LifeStage>('all');
  const [dropSeed, setDropSeed] = useState(1);
  const [spotlightId, setSpotlightId] = useState<string | null>(null);
  const [showAskModal, setShowAskModal] = useState(false);
  const [askText, setAskText] = useState('');
  const [askStage, setAskStage] = useState<LifeStage>('30s');
  const [wallToast, setWallToast] = useState<{ text: string; issueUrl?: string } | null>(null);

  // Scene 03: Solutions & Dialogue Desk
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>(CURATED_QUESTIONS[5].id);
  const [pairOffset, setPairOffset] = useState<number>(0);
  const [customActiveFigure, setCustomActiveFigure] = useState<FigureProfile | null>(null);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(1);
  const [activeHallTab, setActiveHallTab] = useState<HallTabId>(0);
  const [selectedMbti, setSelectedMbti] = useState<string>('INFJ');
  const [figureMessages, setFigureMessages] = useState<ChatTurn[]>([]);
  const [figureDraft, setFigureDraft] = useState('');
  const [coachMode, setCoachMode] = useState<CoachMode>('coach');
  const [coachMessages, setCoachMessages] = useState<ChatTurn[]>([]);
  const [coachDraft, setCoachDraft] = useState('');
  const [isSendingCoach, setIsSendingCoach] = useState(false);
  const [coachNotice, setCoachNotice] = useState('');
  const figEndRef = useRef<HTMLDivElement | null>(null);
  const coachEndRef = useRef<HTMLDivElement | null>(null);

  // Scene 04: Flagship 8 + Full Filtered Archive
  const [temperamentFilter, setTemperamentFilter] = useState<TemperamentFilter>('all');
  const [activeGalleryFigure, setActiveGalleryFigure] = useState<FigureProfile | null>(null);
  const [wordmarkSeed, setWordmarkSeed] = useState(1);
  const [savedPlateIds, setSavedPlateIds] = useState<string[]>([]);
  const [archiveQuery, setArchiveQuery] = useState('');
  const [archiveFilter, setArchiveFilter] = useState<TemperamentFilter>('all');
  const [archiveVisibleCount, setArchiveVisibleCount] = useState(ARCHIVE_PAGE_SIZE);
  const [archiveExpandedAll, setArchiveExpandedAll] = useState(false);
  const [selectedArchiveEntry, setSelectedArchiveEntry] = useState<ArchivePioneer | null>(null);

  // Scene 05: Ticket Preview Modal + BYOK + Souvenirs
  const [ticketFigureId, setTicketFigureId] = useState<string | null>(null);
  const [isGeneratingTicket, setIsGeneratingTicket] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [ticketResult, setTicketResult] = useState<RenderedExhibitionTicket | null>(null);
  const [ticketError, setTicketError] = useState('');
  const [byokStatus, setByokStatus] = useState<ByokStatus>(() => getByokStatus());
  const [byokProvider, setByokProvider] = useState<ByokProvider>('gemini');
  const [byokKeyInput, setByokKeyInput] = useState('');
  const [byokEndpointInput, setByokEndpointInput] = useState('');
  const [byokModelInput, setByokModelInput] = useState('');
  const [showByokModal, setShowByokModal] = useState(false);
  const [showSocialModal, setShowSocialModal] = useState(false);
  const [posterNotice, setPosterNotice] = useState('');
  const [skillFeedback, setSkillFeedback] = useState('');
  const [ticketCopied, setTicketCopied] = useState(false);
  const [dailyIndex, setDailyIndex] = useState(0);
  const [checkedInDays, setCheckedInDays] = useState(1);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const isFullscreenHall = scene === 'gallery' && activeGalleryFigure !== null;
  const isDarkNav = scene === 'hero';
  const dateInfo = useMemo(() => getTicketDateInfo(), []);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // Full Archive explicitly loaded from ALL `app/src/data/personalities*.ts` & `allPersonalities.ts`
  // Descends into `women[]`, filters out removed male/fictional entries & deduplicates by name
  const fullArchive = useMemo<ArchivePioneer[]>(() => {
    const seeds: ArchivePioneer[] = FLAGSHIP_FIGURES.map((f) => ({
      id: f.id,
      name: f.nameZh,
      nameEn: f.nameEn,
      mbti: f.mbti,
      temperament: f.temperament,
      field: f.fieldZh,
      era: f.era,
      bio: f.bioZh,
      works: f.chaptersZh[3],
    }));
    return loadFilteredArchivePioneers(seeds);
  }, []);

  const filteredArchive = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    return fullArchive.filter((entry) => {
      if (archiveFilter !== 'all' && entry.temperament !== archiveFilter) return false;
      if (!q) return true;
      const hay = `${entry.name} ${entry.nameEn || ''} ${entry.mbti} ${entry.field} ${entry.bio} ${entry.works || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [fullArchive, archiveQuery, archiveFilter]);

  const displayedArchive = useMemo(
    () => (archiveExpandedAll ? filteredArchive : filteredArchive.slice(0, archiveVisibleCount)),
    [filteredArchive, archiveVisibleCount, archiveExpandedAll]
  );

  const allQuestions = useMemo(
    () =>
      [...CURATED_QUESTIONS, ...customQuestions].map((q) => ({
        ...q,
        resonanceCount: q.resonanceCount + (extraCounts[q.id] || 0),
      })),
    [customQuestions, extraCounts]
  );

  const filteredQuestions = useMemo(
    () => (stageFilter === 'all' ? allQuestions : allQuestions.filter((q) => q.stage === stageFilter)),
    [allQuestions, stageFilter]
  );

  const spotlightQuestion = useMemo(
    () => filteredQuestions.find((q) => q.id === spotlightId) || null,
    [filteredQuestions, spotlightId]
  );

  const activeQuestion = useMemo(
    () => allQuestions.find((q) => q.id === selectedQuestionId) || CURATED_QUESTIONS[0],
    [allQuestions, selectedQuestionId]
  );

  const deskPair: [FigureProfile, FigureProfile] = useMemo(() => {
    if (customActiveFigure) {
      const peer =
        FLAGSHIP_FIGURES.find(
          (f) => f.temperament === customActiveFigure.temperament && f.id !== customActiveFigure.id
        ) || FLAGSHIP_FIGURES[pairOffset % FLAGSHIP_FIGURES.length];
      return [customActiveFigure, peer];
    }
    const a = FLAGSHIP_FIGURES[pairOffset % FLAGSHIP_FIGURES.length];
    const b = FLAGSHIP_FIGURES[(pairOffset + 1) % FLAGSHIP_FIGURES.length];
    return [a, b];
  }, [customActiveFigure, pairOffset]);

  const activeFigure = deskPair[activeSlot];

  const ticketFigure = useMemo(() => {
    if (ticketFigureId) {
      if (customActiveFigure && customActiveFigure.id === ticketFigureId) {
        return customActiveFigure;
      }
      const picked = FLAGSHIP_FIGURES.find((f) => f.id === ticketFigureId);
      if (picked) return picked;
    }
    return activeGalleryFigure || activeFigure;
  }, [ticketFigureId, customActiveFigure, activeGalleryFigure, activeFigure]);

  const ticketPlateIdx = useMemo(
    () => FLAGSHIP_FIGURES.findIndex((f) => f.id === ticketFigure.id),
    [ticketFigure.id]
  );
  const ticketPlateNo = String((ticketPlateIdx >= 0 ? ticketPlateIdx : 0) + 1).padStart(2, '0');
  const ticketNo = useMemo(
    () => buildTicketNumber(dateInfo.compact, selectedMbti, ticketPlateIdx),
    [dateInfo.compact, selectedMbti, ticketPlateIdx]
  );
  const ticketBarcodeBars = useMemo(() => buildBarcodeBars(ticketNo, 320, 42), [ticketNo]);

  const currentMbtiMeta = useMemo(
    () => MBTI_LIST.find((m) => m.code === selectedMbti) || MBTI_LIST[0],
    [selectedMbti]
  );

  const visibleGalleryFigures = useMemo(
    () =>
      temperamentFilter === 'all'
        ? FLAGSHIP_FIGURES
        : FLAGSHIP_FIGURES.filter((f) => f.temperament === temperamentFilter),
    [temperamentFilter]
  );

  const skillInput = useMemo(
    () => ({
      mbti: currentMbtiMeta.code,
      archetypeZh: currentMbtiMeta.archetypeZh,
      archetypeEn: currentMbtiMeta.archetypeEn,
      blindSpotZh: currentMbtiMeta.blindSpotZh,
      blindSpotEn: currentMbtiMeta.blindSpotEn,
      reflectionNotes: coachMessages
        .filter((m) => m.role === 'user')
        .map((m) => m.content)
        .slice(-5),
      preferredLang: lang,
      matchedFigureNames: [activeFigure.nameZh, activeFigure.nameEn],
    }),
    [currentMbtiMeta, coachMessages, lang, activeFigure]
  );

  const shareMessage = useMemo(
    () =>
      lang === 'zh'
        ? `我刚在「女性觉醒博物馆」领取了「${ticketFigure.nameZh}」主题展览纪念票根（${ticketNo} · ${currentMbtiMeta.code} ${currentMbtiMeta.archetypeZh}），探讨了「${activeQuestion.pillZh}」。你现在的纠结，有人已经走过。`
        : `I just collected my ${ticketFigure.nameEn} exhibition ticket stub at the Women's Awakening Museum (${ticketNo} · ${currentMbtiMeta.code}), exploring "${activeQuestion.pillEn}".`,
    [lang, ticketNo, currentMbtiMeta, ticketFigure, activeQuestion]
  );

  const shareUrl = useMemo(
    () =>
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? window.location.origin
        : CANONICAL_SITE_URL,
    []
  );

  const weiboShareUrl = useMemo(
    () =>
      `https://service.weibo.com/share/share.php?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(
        shareMessage
      )}`,
    [shareUrl, shareMessage]
  );

  const twitterShareUrl = useMemo(
    () =>
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessage)}&url=${encodeURIComponent(
        shareUrl
      )}`,
    [shareMessage, shareUrl]
  );

  // Mobile hero auto-advancing carousel every 4.2s (pauses on touch/hover)
  useEffect(() => {
    if (scene !== 'hero' || heroPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % 3);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [scene, heroPaused, heroSeed]);

  useEffect(() => {
    if (scene !== 'wall' || filteredQuestions.length === 0) return;
    const timer = window.setTimeout(() => {
      const idx = Math.floor(Math.random() * filteredQuestions.length);
      setSpotlightId(filteredQuestions[idx].id);
    }, 760);
    return () => window.clearTimeout(timer);
  }, [scene, dropSeed, stageFilter, filteredQuestions.length]);

  useEffect(() => {
    figEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [figureMessages]);

  useEffect(() => {
    coachEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [coachMessages, isSendingCoach]);

  function navigateToScene(next: SceneId) {
    setScene(next);
    setShowMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openDeskWithQuestion(q: CuratedQuestion) {
    setCustomActiveFigure(null);
    setSelectedQuestionId(q.id);
    const figIdx = FLAGSHIP_FIGURES.findIndex((f) => f.id === q.roleModelId);
    if (figIdx >= 0) {
      setPairOffset(figIdx);
      setActiveSlot(0);
    }
    setActiveHallTab(0);
    setFigureMessages([]);
    setCoachMessages([]);
    setCoachNotice('');
    navigateToScene('salon');
  }

  function openDeskWithFigure(fig: FigureProfile) {
    setCustomActiveFigure(null);
    const idx = FLAGSHIP_FIGURES.findIndex((f) => f.id === fig.id);
    setPairOffset(idx >= 0 ? idx : 0);
    setActiveSlot(0);
    setTicketFigureId(fig.id);
    setSelectedMbti(fig.mbti);
    setActiveHallTab(0);
    setFigureMessages([]);
    setCoachMessages([]);
    setCoachNotice('');
    navigateToScene('salon');
  }

  function openDeskFromArchive(entry: ArchivePioneer) {
    setSelectedArchiveEntry(null);
    const flagshipMatch = FLAGSHIP_FIGURES.find(
      (f) => f.id === entry.id || f.nameZh === entry.name
    );
    if (flagshipMatch) {
      openDeskWithFigure(flagshipMatch);
      return;
    }
    const profile = archivePioneerToFlagship(entry);
    setCustomActiveFigure(profile);
    setActiveSlot(0);
    setTicketFigureId(profile.id);
    setSelectedMbti(entry.mbti);
    setActiveHallTab(0);
    setFigureMessages([
      {
        role: 'assistant',
        content:
          lang === 'zh'
            ? `（馆藏名录 · ${profile.nameZh} · ${profile.mbti}）${profile.era ? `${profile.era} · ` : ''}${profile.fieldZh}。${profile.bioZh}${entry.works ? `\n代表作品：${entry.works}` : ''}`
            : `(Archive · ${profile.nameEn} · ${profile.mbti}) ${profile.era ? `${profile.era} · ` : ''}${profile.fieldEn}. ${profile.bioEn}${entry.works ? `\nKey works: ${entry.works}` : ''}`,
      },
    ]);
    setCoachMessages([]);
    setCoachNotice('');
    navigateToScene('salon');
  }

  function handleCycleQuestion() {
    const idx = allQuestions.findIndex((q) => q.id === activeQuestion.id);
    const next = allQuestions[(idx + 1) % allQuestions.length];
    openDeskWithQuestion(next);
  }

  function handleCyclePair() {
    setCustomActiveFigure(null);
    setPairOffset((prev) => (prev + 2) % FLAGSHIP_FIGURES.length);
    setActiveSlot(0);
    setFigureMessages([]);
  }

  function handleQuizAnswer(letter: string) {
    const next = [...quizLetters, letter];
    if (quizStep < QUIZ_ROUNDS.length - 1) {
      setQuizLetters(next);
      setQuizStep(quizStep + 1);
      return;
    }
    setSelectedMbti(`${next[0]}${next[1]}${next[2]}${next[3]}`);
    setQuizLetters([]);
    setQuizStep(0);
    setShowQuiz(false);
    navigateToScene('salon');
  }

  function handleShuffleHero() {
    setHeroFigures((prev) =>
      pickRandomThree(
        FLAGSHIP_FIGURES,
        prev.map((p) => p.id)
      )
    );
    setHeroSlideIdx(0);
    setHeroSeed((s) => s + 1);
  }

  function handleHeroTouchStart(e: React.TouchEvent) {
    setHeroPaused(true);
    heroTouchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleHeroTouchEnd(e: React.TouchEvent) {
    const startX = heroTouchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (startX !== null && endX !== null) {
      const delta = endX - startX;
      if (Math.abs(delta) > 40) {
        setHeroSlideIdx((prev) => (delta < 0 ? (prev + 1) % 3 : (prev + 2) % 3));
      }
    }
    heroTouchStartX.current = null;
    window.setTimeout(() => setHeroPaused(false), 3000);
  }

  function handleRandomSpotlight() {
    if (filteredQuestions.length <= 1) return;
    const others = filteredQuestions.filter((q) => q.id !== spotlightId);
    setSpotlightId(others[Math.floor(Math.random() * others.length)].id);
  }

  function handleAskSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = askText.trim();
    if (!cleaned) return;
    const match = findSimilarQuestion(cleaned, allQuestions);
    if (match) {
      const nextCounts = {
        ...extraCounts,
        [match.question.id]: (extraCounts[match.question.id] || 0) + 1,
      };
      setExtraCounts(nextCounts);
      safeWriteJson(STORAGE_KEY_COUNTS, nextCounts);
      setSpotlightId(match.question.id);
      setWallToast({
        text:
          lang === 'zh'
            ? `已为你合并到相似问题「${match.question.pillZh}」，共鸣数 +1。`
            : `Merged with similar question "${match.question.pillEn}" (+1 resonance).`,
      });
    } else {
      const colorPool: QuestionColor[] = ['cobalt', 'vermilion', 'emerald', 'plum', 'amber', 'slate', 'charcoal'];
      const newQ: CuratedQuestion = {
        id: `q-user-${Date.now()}`,
        stage: askStage,
        zh: cleaned,
        en: cleaned,
        pillZh: cleaned.slice(0, 14),
        pillEn: cleaned.slice(0, 26),
        resonanceCount: 1,
        roleModelId: 'marie-curie',
        roleModelNameZh: '玛丽·居里',
        roleModelNameEn: 'Marie Curie',
        coachHookZh: '先分辨哪些是可控变量，再设计一个小步实验。',
        coachHookEn: 'Separate controllable variables, then design one small test.',
        mbtiAngles: [selectedMbti],
        color: colorPool[customQuestions.length % colorPool.length],
        tags: [askStage],
      };
      const nextCustom = [...customQuestions, newQ];
      setCustomQuestions(nextCustom);
      safeWriteJson(STORAGE_KEY_CUSTOM_QS, nextCustom);
      setStageFilter('all');
      setDropSeed((s) => s + 1);
      setSpotlightId(newQ.id);
      setWallToast({
        text:
          lang === 'zh'
            ? '新问题已落入共鸣墙！点击右侧可将它提交为 GitHub Issue 并入馆藏代码。'
            : 'Your new question dropped onto the wall! Submit via GitHub Issue to merge into the repo.',
        issueUrl: buildQuestionIssueUrl(cleaned, askStage, lang),
      });
    }
    setAskText('');
    setShowAskModal(false);
  }

  function handleAskFigure(raw?: string) {
    const text = (raw ?? figureDraft).trim();
    if (!text) return;
    setFigureMessages((prev) => [
      ...prev,
      { role: 'user', content: text },
      { role: 'assistant', content: buildFigureReply(activeFigure, activeHallTab, lang, text) },
    ]);
    setFigureDraft('');
  }

  async function handleSendCoach(raw?: string) {
    const text = (raw ?? coachDraft).trim();
    if (!text || isSendingCoach) return;
    const historySnapshot = coachMessages.slice(-8);
    setCoachMessages((prev) => [...prev, { role: 'user', content: text }]);
    setCoachDraft('');
    setCoachNotice('');

    if (!byokStatus.armed) {
      const curated = buildCuratedCoachReply(coachMode, lang, currentMbtiMeta, activeFigure, text);
      setCoachMessages((prev) => [...prev, { role: 'assistant', content: curated }]);
      setCoachNotice(
        lang === 'zh'
          ? '馆藏精选回应 · 想开启实时 AI 深度对话？去 05 带走专属 SKILL.md 或填入你自己的 Key（仅存内存）。'
          : 'Curated archive reflection · For live AI depth, export your SKILL.md or arm your own key (RAM only) in Scene 05.'
      );
      return;
    }

    setIsSendingCoach(true);
    try {
      const res = await sendCoachMessage({
        message: text,
        mode: coachMode,
        mbti: currentMbtiMeta.code,
        lang,
        history: historySnapshot,
        matchedFigures: [
          {
            id: activeFigure.id,
            name: lang === 'zh' ? activeFigure.nameZh : activeFigure.nameEn,
            mbti: activeFigure.mbti,
            bio: lang === 'zh' ? activeFigure.bioZh : activeFigure.bioEn,
          },
        ],
      });
      setCoachMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
      setCoachNotice(
        lang === 'zh'
          ? `已接入你的本地 Key（${res.source === 'byok-gemini' ? 'Gemini' : 'OpenAI 兼容'} · 仅存内存）`
          : `Connected via your local key (${res.source === 'byok-gemini' ? 'Gemini' : 'OpenAI-compatible'} · RAM only)`
      );
    } catch {
      const curated = buildCuratedCoachReply(coachMode, lang, currentMbtiMeta, activeFigure, text);
      setCoachMessages((prev) => [...prev, { role: 'assistant', content: curated }]);
      setCoachNotice(
        lang === 'zh'
          ? '本地 Key 直连受网络或 CORS 限制，已切换为馆藏精选回应。'
          : 'Your local key could not reach the endpoint; showing a curated archive reflection.'
      );
    } finally {
      setIsSendingCoach(false);
    }
  }

  function handleSaveByok(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setByokStatus(
      setByokKey({
        provider: byokProvider,
        apiKey: byokKeyInput,
        endpoint: byokProvider === 'openai' ? byokEndpointInput : undefined,
        model: byokModelInput || undefined,
      })
    );
    setByokKeyInput('');
  }

  function handleClearByok() {
    clearByokKey();
    setByokStatus(getByokStatus());
    setByokKeyInput('');
  }

  async function handleCopySkill() {
    const ok = await copySkillMarkdown(skillInput);
    setSkillFeedback(
      ok
        ? lang === 'zh'
          ? `已复制 ${getSkillFilename(currentMbtiMeta.code)} 到剪贴板`
          : `Copied ${getSkillFilename(currentMbtiMeta.code)}`
        : lang === 'zh'
        ? '复制失败，请点击下载纪念卡。'
        : 'Copy failed—please use Download.'
    );
    window.setTimeout(() => setSkillFeedback(''), 2600);
  }

  function handleDownloadSkill() {
    const filename = downloadSkillMarkdown(skillInput);
    setSkillFeedback(lang === 'zh' ? `已下载 ${filename}` : `Downloaded ${filename}`);
    window.setTimeout(() => setSkillFeedback(''), 2600);
  }

  async function handleCopyTicket() {
    const text =
      lang === 'zh'
        ? `女性觉醒博物馆 · 展览纪念票根\n票号：${ticketNo}\n同行先驱：${ticketFigure.nameZh}（${ticketFigure.mbti}）\n人格原型：${currentMbtiMeta.code} · ${currentMbtiMeta.archetypeZh}\n带着的问题：${activeQuestion.pillZh}\n${CANONICAL_SITE_URL}`
        : `Women's Awakening Museum · Exhibition Ticket Stub\nTicket: ${ticketNo}\nPioneer: ${ticketFigure.nameEn} (${ticketFigure.mbti})\nMBTI: ${currentMbtiMeta.code} · ${currentMbtiMeta.archetypeEn}\nQuestion: ${activeQuestion.pillEn}\n${CANONICAL_SITE_URL}`;
    try {
      await navigator.clipboard.writeText(text);
      setTicketCopied(true);
      window.setTimeout(() => setTicketCopied(false), 2400);
    } catch {
      setTicketCopied(false);
    }
  }

  function handleToggleSavePlate(id: string) {
    setSavedPlateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleCheckInToday() {
    if (checkedInToday) return;
    setCheckedInToday(true);
    setCheckedInDays((d) => d + 1);
  }

  function getTicketRenderPayload() {
    return {
      ticketNo,
      dateLabel: dateInfo.label,
      plateNo: ticketPlateNo,
      wordmark: ticketFigure.wordmark,
      monogram: ticketFigure.monogram,
      colorKey: ticketFigure.color,
      portraitUrl: ticketFigure.portraitUrl,
      figureName: lang === 'zh' ? ticketFigure.nameZh : ticketFigure.nameEn,
      figureNameEn: ticketFigure.nameEn,
      era: ticketFigure.era,
      field: lang === 'zh' ? ticketFigure.fieldZh : ticketFigure.fieldEn,
      mbti: currentMbtiMeta.code,
      archetype: lang === 'zh' ? currentMbtiMeta.archetypeZh : currentMbtiMeta.archetypeEn,
      question: lang === 'zh' ? activeQuestion.pillZh : activeQuestion.pillEn,
      lang,
    };
  }

  async function handleOpenTicketModal() {
    setTicketModalOpen(true);
    setTicketError('');
    setPosterNotice('');
    setTicketResult(null);
    setIsGeneratingTicket(true);
    try {
      const rendered = await renderExhibitionTicket(getTicketRenderPayload());
      setTicketResult(rendered);
      setPosterNotice(
        rendered.usedPortrait
          ? lang === 'zh'
            ? '✓ 已生成高清 JPG 展览票根（含真实先驱肖像），长按图片可保存或直接发给微信朋友。'
            : '✓ High-res JPG ticket generated with real portrait — press & hold to save or share.'
          : lang === 'zh'
          ? '✓ 已生成高清 JPG 展览票根（色域艺术版），长按图片可保存或直接发给微信朋友。'
          : '✓ High-res JPG ticket generated (color-field edition) — press & hold to save or share.'
      );
    } catch {
      setTicketError(
        lang === 'zh'
          ? '生成票根图片失败，请稍后重试，或直接截图左侧票根预览。'
          : 'Could not generate the ticket image. Please retry or screenshot the preview.'
      );
    } finally {
      setIsGeneratingTicket(false);
    }
  }

  function handleDownloadTicketJpg() {
    if (!ticketResult) return;
    const a = document.createElement('a');
    a.href = ticketResult.dataUrl;
    a.download = ticketResult.filename || 'awakening-ticket.jpg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  async function handleNativeShare() {
    if (!canNativeShare) return;
    try {
      const rendered = ticketResult || (await renderExhibitionTicket(getTicketRenderPayload()));
      if (!ticketResult) setTicketResult(rendered);
      const file = new File([rendered.blob], rendered.filename || 'awakening-ticket.jpg', {
        type: 'image/jpeg',
      });
      if (
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: lang === 'zh' ? '女性觉醒博物馆 · 展览纪念票根' : "Women's Awakening Museum Ticket",
          text: shareMessage,
          files: [file],
        });
        return;
      }
      await navigator.share({
        title: lang === 'zh' ? '女性觉醒博物馆' : "Women's Awakening Museum",
        text: shareMessage,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet.
    }
  }

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(`${shareMessage}\n${shareUrl}`);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2400);
    } catch {
      setShareCopied(false);
    }
  }

  const navItems: Array<[SceneId, string]> = [
    ['hero', lang === 'zh' ? '01 入场' : '01 Entry'],
    ['wall', lang === 'zh' ? '02 问题墙' : '02 Wall'],
    ['salon', lang === 'zh' ? '03 解法与对话' : '03 Dialogue'],
    ['gallery', lang === 'zh' ? '04 肖像长廊' : '04 Gallery'],
    ['gifts', lang === 'zh' ? '05 领礼' : '05 Gifts'],
  ];

  const figureStarters =
    lang === 'zh'
      ? ['怎么用到日常', '核心方法论', '今天练一句']
      : ['Daily use', 'Core method', 'One line to practice'];
  const coachStarters =
    lang === 'zh'
      ? ['怕选错', '如何开始尝试', '定第一步']
      : ['Fear wrong choice', 'How to start', 'Pick step one'];

  const activeDailyCard = DAILY_CARDS[dailyIndex % DAILY_CARDS.length];
  const activeGalleryIdx = activeGalleryFigure
    ? FLAGSHIP_FIGURES.findIndex((f) => f.id === activeGalleryFigure.id)
    : -1;
  const activeGallerySaved = activeGalleryFigure
    ? savedPlateIds.includes(activeGalleryFigure.id)
    : false;
  const plateIndexLabel = `0${activeGalleryIdx + 1}`.slice(-2);

  return (
    <div className={`museum-root ${scene === 'hero' ? 'is-dark-scene' : ''}`}>
      {/* Floating Translucent Glass Header — suppressed inside Scene 04 fullscreen hall */}
      {!isFullscreenHall && (
        <header className={`museum-nav ${isDarkNav ? 'is-glass-dark' : 'is-glass-light'}`}>
          <button type="button" className="museum-brand" onClick={() => navigateToScene('hero')}>
            <span className="museum-brand-slash">/</span>
            <span className="museum-brand-text">
              {lang === 'zh' ? '女性觉醒博物馆' : 'Awakening Museum'}
            </span>
          </button>

          <div className="museum-nav-center">
            <nav className="museum-pill-track" aria-label="Museum scenes">
              {navItems.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`museum-tab ${scene === id ? 'is-active' : ''}`}
                  onClick={() => navigateToScene(id)}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>

          <div className="museum-nav-right">
            <button
              type="button"
              className="nav-pill-btn"
              onClick={() => setLang((prev) => (prev === 'zh' ? 'en' : 'zh'))}
            >
              {lang === 'zh' ? '中 / EN' : 'EN / 中'}
            </button>
            <button
              type="button"
              className="nav-pill-btn"
              onClick={() => navigateToScene('salon')}
            >
              {lang === 'zh' ? `${currentMbtiMeta.code}Coach 陪逛中` : `${currentMbtiMeta.code}Coach`}
            </button>
          </div>

          <div className="museum-mobile-actions">
            <button
              type="button"
              className="nav-pill-btn"
              onClick={() => setLang((prev) => (prev === 'zh' ? 'en' : 'zh'))}
            >
              {lang === 'zh' ? '中/EN' : 'EN/中'}
            </button>
            <button
              type="button"
              className="nav-pill-btn"
              aria-expanded={showMobileMenu}
              aria-label="Open menu"
              onClick={() => setShowMobileMenu((prev) => !prev)}
            >
              {showMobileMenu ? (lang === 'zh' ? '收起' : 'Close') : (lang === 'zh' ? '菜单' : 'Menu')}
            </button>
          </div>
        </header>
      )}

      {/* Mobile Navigation Drawer */}
      {showMobileMenu && !isFullscreenHall && (
        <div className="mobile-menu-backdrop" onClick={() => setShowMobileMenu(false)}>
          <nav
            className="mobile-menu-sheet"
            aria-label="Mobile menu"
            onClick={(e) => e.stopPropagation()}
          >
            {navItems.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`mobile-menu-item ${scene === id ? 'is-active' : ''}`}
                onClick={() => navigateToScene(id)}
              >
                <span>{label}</span>
                <span>→</span>
              </button>
            ))}
            <button
              type="button"
              className="mobile-menu-coach"
              onClick={() => navigateToScene('salon')}
            >
              {lang === 'zh'
                ? `${currentMbtiMeta.code}Coach 陪逛中 · 点击进入对话`
                : `${currentMbtiMeta.code}Coach · Open Dialogue`}
            </button>
          </nav>
        </div>
      )}

      {/* Scene 01: Full-Bleed 100vh Triptych (Desktop) + Auto Carousel (Mobile) */}
      {scene === 'hero' && (
        <section
          className="hero-stage scene-animate"
          key={`hero-${heroSeed}`}
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          onTouchStart={handleHeroTouchStart}
          onTouchEnd={handleHeroTouchEnd}
        >
          <div className="hero-mobile-dots" role="tablist" aria-label="Featured pioneers">
            {heroFigures.map((fig, idx) => (
              <button
                key={fig.id}
                type="button"
                role="tab"
                aria-selected={heroSlideIdx === idx}
                aria-label={lang === 'zh' ? fig.nameZh : fig.nameEn}
                className={`hero-dot-btn ${heroSlideIdx === idx ? 'is-active' : ''}`}
                onClick={() => setHeroSlideIdx(idx)}
              />
            ))}
          </div>

          <div
            className="monolith-grid"
            style={
              typeof window !== 'undefined' && window.innerWidth <= 768
                ? { transform: `translateX(-${heroSlideIdx * 33.3333}%)` }
                : undefined
            }
          >
            {heroFigures.map((fig, idx) => (
              <button
                key={`${fig.id}-${heroSeed}`}
                type="button"
                className={`monolith-card cf-${fig.color}`}
                style={{ animationDelay: `${idx * 110}ms` }}
                onClick={() => openDeskWithFigure(fig)}
              >
                <PortraitImg figure={fig} />
                <div className="monolith-caption-top">
                  <span className="monolith-caption-code">
                    0{idx + 1} · {fig.wordmark}
                  </span>
                  <span className="monolith-caption-name">
                    {lang === 'zh' ? fig.nameZh : fig.nameEn}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="hero-overlay-bottom">
            <div className="hero-title-block">
              <div className="hero-eyebrow-row">
                <span className="hero-eyebrow-line" aria-hidden="true" />
                <span className="hero-overlay-eyebrow">
                  {lang === 'zh'
                    ? 'EXHIBITION NO. 01 · 觉醒 · 表达 · 改变'
                    : 'EXHIBITION NO. 01 · AWAKEN · VOICE · CHANGE'}
                </span>
                <button type="button" className="hero-shuffle-pill" onClick={handleShuffleHero}>
                  ↻ {lang === 'zh' ? '换一组' : 'Shuffle'}
                </button>
              </div>
              <h1 className="hero-overlay-title">
                {lang === 'zh' ? (
                  <>
                    女性觉醒
                    <br />
                    博物馆
                  </>
                ) : (
                  <>
                    WOMEN’S
                    <br />
                    AWAKENING
                  </>
                )}
              </h1>
              <p className="hero-overlay-subtitle">
                {lang === 'zh'
                  ? '你现在的纠结，有人已经走过。'
                  : 'The doubt you carry today has already been walked through.'}
              </p>
            </div>

            <div className="hero-right-caption">
              {lang === 'zh'
                ? `${fullArchive.length} 位真实女性 · 16 型人格 · 365 日觉醒卡`
                : `${fullArchive.length} Real Women · 16 MBTI · 365 Daily Cards`}
            </div>
          </div>

          <footer className="hero-dock">
            <button type="button" className="dock-enter-btn" onClick={() => navigateToScene('wall')}>
              {lang === 'zh' ? '入场' : 'Enter'}
            </button>
            <div className="hero-dock-links">
              <button
                type="button"
                className="dock-link"
                onClick={() => {
                  setQuizStep(0);
                  setQuizLetters([]);
                  setShowQuiz(true);
                }}
              >
                01 {lang === 'zh' ? '先认识自己' : 'Meet Yourself'}
              </button>
              <button type="button" className="dock-link" onClick={() => navigateToScene('wall')}>
                02 {lang === 'zh' ? '问题墙' : 'Problem Wall'}
              </button>
              <button type="button" className="dock-link" onClick={() => navigateToScene('gallery')}>
                03 {lang === 'zh' ? '肖像长廊' : 'Portrait Gallery'}
              </button>
            </div>
          </footer>
        </section>
      )}

      {/* Scene 02: Full-viewport 24-pill Resonance Wall */}
      {scene === 'wall' && (
        <section className="wall-scene scene-animate" key="scene-wall">
          <div className="wall-watermark" aria-hidden="true">
            {lang === 'zh' ? '共鸣' : 'RESONANCE'}
          </div>

          <div className="wall-topbar">
            <div className="wall-title-wrap">
              <h1 className="wall-title">{lang === 'zh' ? '共鸣墙' : 'Resonance Wall'}</h1>
              <span className="wall-sub">{filteredQuestions.length} QUESTIONS</span>
            </div>

            <div className="wall-controls">
              {(['all', '20s', '30s', '40s', '50+'] as const).map((stage) => (
                <button
                  key={stage}
                  type="button"
                  className={`stage-pill ${stageFilter === stage ? 'is-active' : ''}`}
                  onClick={() => {
                    setStageFilter(stage);
                    setDropSeed((s) => s + 1);
                  }}
                >
                  {stage === 'all' ? (lang === 'zh' ? '全部' : 'All') : stage}
                </button>
              ))}
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setSpotlightId(null);
                  setDropSeed((s) => s + 1);
                }}
              >
                ↻ {lang === 'zh' ? '重落' : 'Re-drop'}
              </button>
              <button type="button" className="btn-primary" onClick={() => setShowAskModal(true)}>
                + {lang === 'zh' ? '投下我的困惑' : 'Drop a question'}
              </button>
            </div>
          </div>

          {wallToast && (
            <div className="wall-toast">
              <span>{wallToast.text}</span>
              {wallToast.issueUrl && (
                <a href={wallToast.issueUrl} target="_blank" rel="noreferrer" className="wall-toast-link">
                  ↗ {lang === 'zh' ? '并入馆藏代码' : 'Merge into repo'}
                </a>
              )}
            </div>
          )}

          <div className="peek-zone">
            {spotlightQuestion && (
              <div className="peek-card" key={spotlightQuestion.id}>
                <div className="peek-meta">
                  <span className="peek-stage">{spotlightQuestion.stage}</span>
                  <span>
                    {lang === 'zh'
                      ? `${spotlightQuestion.resonanceCount} 人共鸣`
                      : `${spotlightQuestion.resonanceCount} resonated`}
                  </span>
                  <span>·</span>
                  <span>
                    {lang === 'zh'
                      ? spotlightQuestion.roleModelNameZh
                      : spotlightQuestion.roleModelNameEn}
                  </span>
                </div>
                <p className="peek-question">
                  {lang === 'zh' ? spotlightQuestion.zh : spotlightQuestion.en}
                </p>
                <p className="peek-hook">
                  {lang === 'zh' ? spotlightQuestion.coachHookZh : spotlightQuestion.coachHookEn}
                </p>
                <div className="peek-footer">
                  <span className="peek-whisper">
                    {lang === 'zh'
                      ? '点开任意一枚胶囊，看看她们的解法'
                      : 'Click any capsule to explore its path'}
                  </span>
                  <div className="peek-buttons">
                    <button type="button" className="btn-outline" onClick={handleRandomSpotlight}>
                      {lang === 'zh' ? '换一枚' : 'Another'}
                    </button>
                    <button
                      type="button"
                      className="btn-brass"
                      onClick={() => openDeskWithQuestion(spotlightQuestion)}
                    >
                      {lang === 'zh' ? '打开看看解法 →' : 'Open dialogue →'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="wall-pile" key={dropSeed}>
            {filteredQuestions.map((q, index) => {
              const rot = PILL_ROTATIONS[index % PILL_ROTATIONS.length];
              const isSpot = q.id === spotlightId;
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`wall-pill cf-${q.color} ${isSpot ? 'is-spotlight' : ''}`}
                  style={
                    {
                      '--pill-rot': `${rot}deg`,
                      animationDelay: isSpot ? '0ms' : `${Math.min(index * 28, 520)}ms`,
                    } as CSSProperties
                  }
                  onClick={() => {
                    if (isSpot) {
                      openDeskWithQuestion(q);
                    } else {
                      setSpotlightId(q.id);
                    }
                  }}
                >
                  <span>{lang === 'zh' ? q.pillZh : q.pillEn}</span>
                  <span className="wall-pill-count">· {q.resonanceCount}</span>
                  <span className="wall-pill-arrow" aria-hidden="true">↗</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Scene 03: Solutions & Dialogue Desk */}
      {scene === 'salon' && (
        <section className="desk-scene scene-animate" key={`desk-${activeQuestion.id}`}>
          <div className="desk-inner">
            <div className="desk-eyebrow">
              <span className="desk-eyebrow-slash">/</span>
              <span>SCENE 03 / SOLUTIONS & DIALOGUE DESK</span>
            </div>

            <div className="desk-context-row">
              <button
                type="button"
                className="desk-mbti-trigger"
                onClick={() => setShowMbtiPicker(true)}
                title="Switch MBTI"
              >
                {currentMbtiMeta.code} · {lang === 'zh' ? currentMbtiMeta.archetypeZh : currentMbtiMeta.archetypeEn} ▾
              </button>
              <span>{lang === 'zh' ? '正在探索：' : 'is exploring:'}</span>
            </div>

            <div className="desk-header-row">
              <h1 className="desk-question-title">
                {lang === 'zh' ? activeQuestion.pillZh : activeQuestion.pillEn}
              </h1>
              <div className="desk-header-actions">
                <button type="button" className="btn-outline" onClick={handleCycleQuestion}>
                  {lang === 'zh' ? '换一道题' : 'Next question'}
                </button>
                <button type="button" className="btn-outline" onClick={handleCyclePair}>
                  {lang === 'zh' ? '看其他人的解法 →' : 'Other pioneers →'}
                </button>
              </div>
            </div>

            <div className="desk-pair-grid">
              {deskPair.map((fig, idx) => {
                const isSelected = activeSlot === idx;
                return (
                  <button
                    key={fig.id}
                    type="button"
                    className={`desk-portrait-card cf-${fig.color} ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      setActiveSlot(idx as 0 | 1);
                      setTicketFigureId(fig.id);
                      setFigureMessages([]);
                    }}
                  >
                    <PortraitImg figure={fig} />
                    <div className="desk-portrait-meta">
                      <div>
                        <div className="desk-portrait-mbti">{fig.mbti}</div>
                        <div className="desk-portrait-name">
                          {lang === 'zh' ? fig.nameZh : fig.nameEn}
                        </div>
                      </div>
                      <span className="desk-portrait-status">
                        {isSelected
                          ? lang === 'zh'
                            ? '对话中'
                            : 'Active'
                          : lang === 'zh'
                          ? '选她 →'
                          : 'Select →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="hall-tabs-row">
              {HALL_TAB_LABELS.map((tab, idx) => (
                <button
                  key={tab.en}
                  type="button"
                  className={`hall-tab-pill ${activeHallTab === idx ? 'is-active' : ''}`}
                  onClick={() => setActiveHallTab(idx as HallTabId)}
                >
                  {lang === 'zh' ? tab.zh : tab.en}
                </button>
              ))}
            </div>

            <div className="insight-strip" key={`${activeFigure.id}-${activeHallTab}`}>
              <strong>
                {lang === 'zh' ? activeFigure.nameZh : activeFigure.nameEn} ·{' '}
                {lang === 'zh' ? HALL_TAB_LABELS[activeHallTab].zh : HALL_TAB_LABELS[activeHallTab].en}：
              </strong>
              {lang === 'zh'
                ? activeFigure.chaptersZh[activeHallTab]
                : activeFigure.chaptersEn[activeHallTab]}
            </div>

            <div className="dual-dialogue-grid">
              <div className="dialogue-box">
                <div className="dialogue-box-head">
                  <span className="dialogue-box-title">
                    {lang === 'zh'
                      ? `与 ${activeFigure.nameZh} 对话`
                      : `Dialogue with ${activeFigure.nameEn}`}
                  </span>
                  <span className="dialogue-box-tag">{activeFigure.mbti}</span>
                </div>

                <div className="dialogue-box-thread">
                  <div className="box-msg is-assistant">
                    {lang === 'zh'
                      ? `（馆藏精选回应）你好，关于「${activeQuestion.pillZh}」，可参考的方向是：${activeFigure.chaptersZh[activeHallTab]}`
                      : `(Curated archive) On "${activeQuestion.pillEn}", one grounded angle is: ${activeFigure.chaptersEn[activeHallTab]}`}
                  </div>
                  {figureMessages.map((turn, idx) => (
                    <div
                      key={idx}
                      className={`box-msg ${turn.role === 'user' ? 'is-user' : 'is-assistant'}`}
                    >
                      {turn.content}
                    </div>
                  ))}
                  <div ref={figEndRef} />
                </div>

                <div className="box-starters">
                  {figureStarters.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      className="box-chip"
                      onClick={() => handleAskFigure(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <form
                  className="box-composer"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskFigure();
                  }}
                >
                  <input
                    className="box-input"
                    value={figureDraft}
                    onChange={(e) => setFigureDraft(e.target.value)}
                    placeholder={lang === 'zh' ? '向她提问...' : 'Ask her...'}
                  />
                  <button type="submit" className="btn-crimson">
                    {lang === 'zh' ? '提问' : 'Ask'}
                  </button>
                </form>

                <div className="box-footnote">
                  {lang === 'zh'
                    ? '馆藏精选回应 · 基于已核实人物档案，不编造历史引语。'
                    : 'Curated archive · Grounded in verified gallery notes, zero fabricated quotes.'}
                </div>
              </div>

              <div className="dialogue-box">
                <div className="dialogue-box-head">
                  <span className="dialogue-box-title">
                    {currentMbtiMeta.code}Coach {lang === 'zh' ? '对话' : 'Dialogue'}
                  </span>
                  <div className="seg-toggle">
                    <button
                      type="button"
                      className={`seg-btn ${coachMode === 'coach' ? 'is-active' : ''}`}
                      onClick={() => setCoachMode('coach')}
                    >
                      {lang === 'zh' ? '教练模式' : 'Coach'}
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${coachMode === 'advisor' ? 'is-active' : ''}`}
                      onClick={() => setCoachMode('advisor')}
                    >
                      {lang === 'zh' ? '顾问模式' : 'Advisor'}
                    </button>
                  </div>
                </div>

                <div className="dialogue-box-thread">
                  <div className="box-msg is-assistant">
                    {lang === 'zh'
                      ? `你好，我是陪你逛展的 ${currentMbtiMeta.code}Coach。\n默认「教练模式」只倾听提问不替你决定；你说“给我建议/切顾问”时我才给方案与第一步。`
                      : `Hi, I am your ${currentMbtiMeta.code}Coach.\nCoach mode asks questions without deciding for you; switch to Advisor for 2–3 concrete options and a first step.`}
                  </div>
                  {coachMessages.map((turn, idx) => (
                    <div
                      key={idx}
                      className={`box-msg ${turn.role === 'user' ? 'is-user' : 'is-assistant'}`}
                    >
                      {turn.content}
                    </div>
                  ))}
                  {isSendingCoach && (
                    <div className="box-msg is-assistant">
                      {lang === 'zh' ? '正在思考回应…' : 'Thinking…'}
                    </div>
                  )}
                  <div ref={coachEndRef} />
                </div>

                <div className="box-starters">
                  {coachStarters.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      className="box-chip"
                      onClick={() => void handleSendCoach(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <form
                  className="box-composer"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSendCoach();
                  }}
                >
                  <input
                    className="box-input"
                    value={coachDraft}
                    onChange={(e) => setCoachDraft(e.target.value)}
                    placeholder={
                      lang === 'zh'
                        ? '聊你的顾虑，或说“给我建议”...'
                        : 'Share your hesitation, or ask for options...'
                    }
                  />
                  <button type="submit" className="btn-primary" disabled={isSendingCoach}>
                    {lang === 'zh' ? '发送' : 'Send'}
                  </button>
                </form>

                <div className="box-footnote">
                  {coachNotice || (
                    byokStatus.armed ? (
                      lang === 'zh' ? (
                        `已接入你的本地 Key（${byokStatus.provider} · 仅存内存）`
                      ) : (
                        `Connected via your local key (${byokStatus.provider} · RAM only)`
                      )
                    ) : (
                      <>
                        {lang === 'zh'
                          ? '馆藏精选回应 · 想开启实时 AI 深度对话？'
                          : 'Curated archive reflection · For live AI depth, '}
                        <button
                          type="button"
                          className="share-quiet-link"
                          style={{ padding: 0, fontSize: 11 }}
                          onClick={() => navigateToScene('gifts')}
                        >
                          {lang === 'zh'
                            ? '去 05 带走专属 SKILL.md 或填入你自己的 Key（仅存内存）'
                            : 'export SKILL.md or arm your own key (RAM only) in Scene 05'}
                        </button>
                      </>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="desk-bottom-actions">
              <button type="button" className="btn-primary" onClick={() => navigateToScene('gallery')}>
                {lang === 'zh' ? '继续去逛完整肖像长廊 →' : 'Explore Portrait Gallery →'}
              </button>
              <button type="button" className="btn-crimson" onClick={() => navigateToScene('gifts')}>
                {lang === 'zh' ? '结束观展 · 领三件礼物 →' : 'Finish Visit · Claim Gifts →'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Scene 04: 2-Column Mobile Cinema Poster Grid + Full Pioneer Archive */}
      {scene === 'gallery' && (
        <section
          className={`gallery-scene scene-animate ${isFullscreenHall ? 'is-fullscreen-hall' : ''}`}
          key={`gallery-${activeGalleryFigure?.id || `wall-${temperamentFilter}`}`}
        >
          {!activeGalleryFigure ? (
            <div className="exhibition-wall-inner">
              <div className="exhibition-wall-head">
                <div>
                  <div className="hero-eyebrow">SCENE 04 · CINEMA-POSTER EXHIBITION WALL</div>
                  <h1 className="gallery-title">
                    {lang === 'zh' ? '肖像长廊' : 'Portrait Gallery'}
                  </h1>
                  <p className="gallery-subtitle">
                    {lang === 'zh'
                      ? '八幅色域电影海报，记录八种穿透时代的清醒与定力。向下滑动可检索馆藏全部人物名录。'
                      : 'Eight color-field cinema posters honoring distinct ways of seeing. Scroll down to browse the full pioneer archive.'}
                  </p>
                </div>

                <div className="gallery-filter-strip" role="group" aria-label="Filter portraits">
                  {TEMPERAMENT_FILTERS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`filter-minimal-btn ${temperamentFilter === item.id ? 'is-active' : ''}`}
                      onClick={() => setTemperamentFilter(item.id)}
                    >
                      {lang === 'zh' ? item.zh : item.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cinema-wall-grid">
                {visibleGalleryFigures.map((fig, idx) => {
                  const globalIdx = FLAGSHIP_FIGURES.findIndex((item) => item.id === fig.id);
                  const colPos = idx % 3;
                  const staggerClass =
                    colPos === 1 ? 'is-offset-mid' : colPos === 2 ? 'is-offset-low' : '';
                  const plateNo = `0${globalIdx + 1}`.slice(-2);

                  return (
                    <button
                      key={fig.id}
                      type="button"
                      className={`cinema-wall-item ${staggerClass}`}
                      style={{ animationDelay: `${idx * 75}ms` }}
                      onClick={() => {
                        setActiveGalleryFigure(fig);
                        setTicketFigureId(fig.id);
                        setWordmarkSeed((s) => s + 1);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <div className={`wall-poster-frame cf-${fig.color}`}>
                        <span className="wall-poster-index">{plateNo}</span>
                        <div className="wall-poster-keyword" aria-hidden="true">
                          {fig.wordmark}
                        </div>
                        <div className="wall-poster-portrait-card">
                          <CinemaPortrait
                            figure={fig}
                            lang={lang}
                            className="wall-poster-portrait-img"
                          />
                        </div>
                        <span className="wall-poster-hover-cta">Enter Hall →</span>
                      </div>

                      <div className="wall-poster-caption">
                        <span className="wall-poster-name">
                          {lang === 'zh' ? fig.nameZh : fig.nameEn}
                        </span>
                        <span className="wall-poster-meta">
                          {fig.era} · {fig.mbti}
                        </span>
                      </div>
                      <div className="wall-poster-field">
                        {lang === 'zh' ? fig.fieldZh : fig.fieldEn}
                      </div>
                    </button>
                  );
                })}
              </div>
              <InfiniteGalleryCorridor
                pioneers={fullArchive}
                lang={lang}
                onSelectPioneer={(entry) => setSelectedArchiveEntry(entry)}
              />

              {/* Full Browsable Pioneer Archive */}
              <div className="archive-section" id="pioneer-archive">
                <div className="archive-head">
                  <div>
                    <div className="hero-eyebrow">FULL PIONEER ARCHIVE</div>
                    <h2 className="archive-title">
                      {lang === 'zh'
                        ? `馆藏全部人物名录 · 共 ${fullArchive.length} 位真实女性先驱`
                        : `Full Pioneer Archive · ${fullArchive.length} Real Women Pioneers`}
                    </h2>
                    <p className="archive-count">
                      {lang === 'zh'
                        ? '已完整合并全部馆藏分卷、去重并过滤非真实女性条目'
                        : 'Merged across all archive shards, deduplicated & curated'}
                      {filteredArchive.length !== fullArchive.length && (
                        <>
                          {lang === 'zh'
                            ? ` · 当前匹配 ${filteredArchive.length} 位`
                            : ` · ${filteredArchive.length} matching`}
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="archive-toolbar">
                  <input
                    type="search"
                    className="archive-search"
                    value={archiveQuery}
                    onChange={(e) => {
                      setArchiveQuery(e.target.value);
                      setArchiveVisibleCount(ARCHIVE_PAGE_SIZE);
                      setArchiveExpandedAll(false);
                    }}
                    placeholder={
                      lang === 'zh'
                        ? '按姓名 / 领域 / 作品搜索…'
                        : 'Search by name, field, or work…'
                    }
                    aria-label="Search pioneers"
                  />

                  <div className="gallery-filter-strip" role="group" aria-label="Archive temperament filter">
                    {TEMPERAMENT_FILTERS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`filter-minimal-btn ${archiveFilter === item.id ? 'is-active' : ''}`}
                        onClick={() => {
                          setArchiveFilter(item.id);
                          setArchiveVisibleCount(ARCHIVE_PAGE_SIZE);
                          setArchiveExpandedAll(false);
                        }}
                      >
                        {lang === 'zh' ? item.zh : item.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="archive-grid">
                  {displayedArchive.map((entry) => (
                    <button
                      key={`${entry.id}-${entry.name}`}
                      type="button"
                      className="archive-card"
                      onClick={() => setSelectedArchiveEntry(entry)}
                    >
                      <div className="archive-card-top">
                        <span className="archive-card-name">
                          {lang === 'zh' ? entry.name : entry.nameEn || entry.name}
                        </span>
                        <span className="archive-card-mbti">{entry.mbti}</span>
                      </div>
                      {(entry.field || entry.era) && (
                        <div className="archive-card-meta">
                          {[entry.era, entry.field].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      {entry.bio && <p className="archive-card-bio">{entry.bio}</p>}
                      <span className="archive-card-cta">
                        {lang === 'zh' ? '查看档案 · 和她对话 →' : 'View profile · Dialogue →'}
                      </span>
                    </button>
                  ))}
                </div>

                {filteredArchive.length > ARCHIVE_PAGE_SIZE && (
                  <div className="archive-more-wrap">
                    {!archiveExpandedAll && displayedArchive.length < filteredArchive.length && (
                      <>
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() => setArchiveVisibleCount((c) => c + ARCHIVE_PAGE_SIZE)}
                        >
                          {lang === 'zh'
                            ? `加载更多（剩余 ${filteredArchive.length - displayedArchive.length} 位）`
                            : `Load more (${filteredArchive.length - displayedArchive.length} remaining)`}
                        </button>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => setArchiveExpandedAll(true)}
                        >
                          {lang === 'zh'
                            ? `展开全部 (${filteredArchive.length})`
                            : `Show all (${filteredArchive.length})`}
                        </button>
                      </>
                    )}
                    {(archiveExpandedAll || displayedArchive.length >= filteredArchive.length) && (
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => {
                          setArchiveExpandedAll(false);
                          setArchiveVisibleCount(ARCHIVE_PAGE_SIZE);
                        }}
                      >
                        {lang === 'zh' ? '收起' : 'Collapse'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="cinema-hall-wrap">
              <div className={`cinema-poster cf-${activeGalleryFigure.color}`}>
                <div className="cinema-corner-top">
                  <button
                    type="button"
                    className="cinema-anchor-btn"
                    onClick={() => setActiveGalleryFigure(null)}
                  >
                    {lang === 'zh' ? '← 返回长廊' : '← Gallery'}
                  </button>
                  <span className="cinema-anchor-index">{plateIndexLabel} / 08</span>
                  <button
                    type="button"
                    className="cinema-anchor-btn"
                    onClick={() => {
                      const nextFig =
                        FLAGSHIP_FIGURES[(activeGalleryIdx + 1) % FLAGSHIP_FIGURES.length];
                      setActiveGalleryFigure(nextFig);
                      setTicketFigureId(nextFig.id);
                      setWordmarkSeed((s) => s + 1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    {lang === 'zh' ? '下一位 →' : 'Next →'}
                  </button>
                </div>

                <div
                  className="cinema-giant-wordmark"
                  key={`wm-${activeGalleryFigure.id}-${wordmarkSeed}`}
                  aria-hidden="true"
                >
                  {activeGalleryFigure.wordmark}
                </div>

                <div className="cinema-portrait-frame" key={`pt-${activeGalleryFigure.id}-${wordmarkSeed}`}>
                  <CinemaPortrait figure={activeGalleryFigure} lang={lang} />
                </div>

                <div className="cinema-bottom-bar">
                  <div className="cinema-bottom-left">
                    <h1 className="cinema-bl-name">
                      {lang === 'zh' ? activeGalleryFigure.nameZh : activeGalleryFigure.nameEn}
                    </h1>
                    <div className="cinema-bl-era">
                      {activeGalleryFigure.era} · {lang === 'zh' ? activeGalleryFigure.fieldZh : activeGalleryFigure.fieldEn}
                    </div>
                    <p className="cinema-bl-tagline">
                      {lang === 'zh' ? activeGalleryFigure.bioZh : activeGalleryFigure.bioEn}
                    </p>
                    <button
                      type="button"
                      className="cinema-replay-link"
                      onClick={() => setWordmarkSeed((s) => s + 1)}
                    >
                      Replay ↻
                    </button>
                  </div>

                  <div className="cinema-bottom-center">Scroll to explore</div>

                  <div className="cinema-bottom-right">
                    <div className="cinema-signature">{activeGalleryFigure.signature}</div>
                    <div className="cinema-mbti-tag">{activeGalleryFigure.mbti}</div>
                  </div>
                </div>
              </div>

              <div className="cinema-dossier-band">
                <div className="cinema-dossier-inner">
                  <div className="dossier-header-row">
                    <div>
                      <div className="dossier-eyebrow">
                        PLATE {plateIndexLabel} · {activeGalleryFigure.nameEn} · {activeGalleryFigure.mbti}
                      </div>
                      <h2 className="dossier-name">
                        {lang === 'zh' ? activeGalleryFigure.nameZh : activeGalleryFigure.nameEn}
                      </h2>
                    </div>

                    <div className="dossier-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => openDeskWithFigure(activeGalleryFigure)}
                      >
                        {lang === 'zh' ? '邀请她进入对话' : 'Invite to dialogue'}
                      </button>
                      <button
                        type="button"
                        className={`dossier-save-btn ${activeGallerySaved ? 'is-saved' : ''}`}
                        onClick={() => handleToggleSavePlate(activeGalleryFigure.id)}
                      >
                        {activeGallerySaved
                          ? lang === 'zh'
                            ? '已收藏'
                            : 'Saved'
                          : lang === 'zh'
                          ? '收藏'
                          : 'Save'}
                      </button>
                      <button
                        type="button"
                        className="btn-crimson"
                        onClick={() => {
                          setTicketFigureId(activeGalleryFigure.id);
                          navigateToScene('gifts');
                        }}
                      >
                        {lang === 'zh' ? '去领三件礼物 →' : 'Claim 3 gifts →'}
                      </button>
                    </div>
                  </div>

                  <div className="dossier-table" role="table">
                    {HALL_TAB_LABELS.map((tab, idx) => (
                      <div className="dossier-row" role="row" key={tab.en}>
                        <div className="dossier-label" role="rowheader">
                          {lang === 'zh' ? tab.zh : tab.en}
                        </div>
                        <div className="dossier-value" role="cell">
                          {lang === 'zh'
                            ? activeGalleryFigure.chaptersZh[idx]
                            : activeGalleryFigure.chaptersEn[idx]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Scene 05: Museum Souvenirs + Collectible Exhibition Ticket Stub */}
      {scene === 'gifts' && (
        <section className="gifts-scene scene-animate" key="scene-gifts">
          <div className="gifts-inner">
            <div className="desk-eyebrow">
              <span className="desk-eyebrow-slash">/</span>
              <span>SCENE 05 / MUSEUM SOUVENIRS</span>
            </div>
            <h1 className="gallery-title" style={{ marginTop: 8 }}>
              {lang === 'zh' ? '带走你的三件馆藏礼物' : 'Take Home Three Museum Souvenirs'}
            </h1>
            <p className="souvenir-subtitle">
              {lang === 'zh'
                ? '选一位同行先驱印在专属展览票根上，带走入展记忆、Coach SKILL.md 与 365 日觉醒卡。'
                : 'Choose a pioneer for your collectible exhibition ticket stub, alongside your Coach SKILL.md and daily card stack.'}
            </p>

            {/* 3-Card Museum Plinth */}
            <div className="museum-plinth">
              {/* Left: Perforated Gold-Border Cream Ticket */}
              <div className="souvenir-slot">
                <div className="souvenir-card-surface souvenir-ticket">
                  <div className="ticket-shimmer" aria-hidden="true" />
                  <div className="ticket-head-row">
                    <div>
                      <div className="ticket-stub-kicker">ADMISSION STUB</div>
                      <div className="ticket-stub-heading">
                        {lang === 'zh' ? '女性觉醒博物馆' : 'Awakening Museum'}
                      </div>
                    </div>
                    <div className="ticket-seal-round" aria-label="Museum seal">
                      <span>觉醒</span>
                      <span>藏印</span>
                    </div>
                  </div>

                  <div className="ticket-fields">
                    <div>
                      <div className="ticket-field-label">TICKET NO.</div>
                      <div className="ticket-field-value">{ticketNo}</div>
                    </div>
                    <div>
                      <div className="ticket-field-label">MBTI</div>
                      <div className="ticket-field-value">{currentMbtiMeta.code}</div>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div className="ticket-field-label">
                        {lang === 'zh' ? '带着的问题' : 'QUESTION'}
                      </div>
                      <div className="ticket-field-value">
                        {lang === 'zh' ? activeQuestion.pillZh : activeQuestion.pillEn}
                      </div>
                    </div>
                  </div>

                  <div className="ticket-echo-box">
                    {lang === 'zh'
                      ? `同行先驱：${ticketFigure.nameZh}（${ticketFigure.mbti}）— ${ticketFigure.chaptersZh[0]}`
                      : `Pioneer: ${ticketFigure.nameEn} (${ticketFigure.mbti}) — ${ticketFigure.chaptersEn[0]}`}
                  </div>

                  <div className="ticket-barcode-row">
                    <svg width="150" height="30" viewBox="0 0 320 42" preserveAspectRatio="none" aria-label="Barcode">
                      {ticketBarcodeBars.map((bar, i) => (
                        <rect key={i} x={bar.x} y="0" width={bar.width} height={bar.height} fill="#23201d" />
                      ))}
                    </svg>
                    <span style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--ink-muted)' }}>
                      {dateInfo.label}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-outline souvenir-slot-btn"
                  onClick={() => void handleCopyTicket()}
                >
                  {ticketCopied
                    ? lang === 'zh'
                      ? '✓ 已复制票根文字'
                      : '✓ Ticket copied'
                    : lang === 'zh'
                    ? '复制票根文字'
                    : 'Copy ticket text'}
                </button>
              </div>

              {/* Center: Matte Black-Gold {MBTI}Coach Collector Card */}
              <div className="souvenir-slot">
                <div className="souvenir-card-surface souvenir-coach-card">
                  <div>
                    <div className="coach-card-top">
                      <span className="coach-card-badge">PERSONAL AGENT</span>
                      <span className="coach-card-badge">DUAL-MODE</span>
                    </div>

                    <h2 className="coach-card-heading">{currentMbtiMeta.code}Coach</h2>
                    <div className="coach-card-archetype">
                      {lang === 'zh' ? currentMbtiMeta.archetypeZh : currentMbtiMeta.archetypeEn}
                    </div>

                    <div className="coach-card-rows">
                      <div className="coach-card-row">
                        <strong>{lang === 'zh' ? '盲区守望' : 'Blind Spot'}</strong>
                        {lang === 'zh' ? currentMbtiMeta.blindSpotZh : currentMbtiMeta.blindSpotEn}
                      </div>
                      <div className="coach-card-row">
                        <strong>{lang === 'zh' ? '双模式' : 'Modes'}</strong>
                        {lang === 'zh'
                          ? '默认教练模式只提问不替你决定；切顾问模式才给 2–3 个选项与第一步。'
                          : 'Coach mode asks first; Advisor mode offers 2–3 concrete options.'}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="coach-card-actions">
                      <button
                        type="button"
                        className="btn-gold-outline"
                        onClick={() => void handleCopySkill()}
                      >
                        {lang === 'zh' ? '复制 Prompt' : 'Copy Prompt'}
                      </button>
                      <button
                        type="button"
                        className="btn-gold-outline"
                        onClick={handleDownloadSkill}
                      >
                        {lang === 'zh' ? '下载纪念卡' : 'Download Card'}
                      </button>
                    </div>
                    {skillFeedback && (
                      <div style={{ marginTop: 8, fontSize: 11.5, color: '#f0cf87', textAlign: 'center' }}>
                        {skillFeedback}
                      </div>
                    )}
                    <button
                      type="button"
                      className="coach-byok-toggle"
                      onClick={() => setShowByokModal(true)}
                    >
                      {byokStatus.armed
                        ? lang === 'zh'
                          ? `已接入你的本地 Key（${byokStatus.provider} · 仅存内存）`
                          : `Connected via your local key (${byokStatus.provider} · RAM only)`
                        : lang === 'zh'
                        ? '或自带 API Key（仅存内存）'
                        : 'Or bring your own API Key (RAM only)'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: 3-Layer Fanned Awakening Card Stack */}
              <div className="souvenir-slot">
                <div className="souvenir-card-surface souvenir-stack-wrap">
                  <div
                    className="fanned-stage"
                    onClick={() => setDailyIndex((prev) => (prev + 1) % DAILY_CARDS.length)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setDailyIndex((prev) => (prev + 1) % DAILY_CARDS.length);
                      }
                    }}
                    aria-label="Flip next awakening card"
                  >
                    <div className="fanned-card layer-crimson" aria-hidden="true" />
                    <div className="fanned-card layer-beige" aria-hidden="true" />
                    <div className="fanned-card layer-front" key={activeDailyCard.id}>
                      <div className="fanned-top-row">
                        <span>{activeDailyCard.day} · {lang === 'zh' ? '人物原声' : 'VOICE'}</span>
                        <span>
                          {dailyIndex + 1} / {DAILY_CARDS.length}
                        </span>
                      </div>
                      <p className="fanned-quote">
                        {lang === 'zh' ? activeDailyCard.promptZh : activeDailyCard.promptEn}
                      </p>
                      <div className="fanned-author-row">
                        <span>
                          — {lang === 'zh' ? activeDailyCard.figureZh : activeDailyCard.figureEn}
                        </span>
                        <span style={{ fontSize: 10.5, letterSpacing: '0.12em', color: 'var(--ink-muted)' }}>
                          {activeDailyCard.mbti}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="stack-footer-bar">
                    <span className="stack-streak">
                      {lang === 'zh' ? `已连续打卡 ${checkedInDays} 天` : `${checkedInDays}-day streak`}
                    </span>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={handleCheckInToday}
                      disabled={checkedInToday}
                    >
                      {checkedInToday
                        ? lang === 'zh'
                          ? '✓ 今日已打卡'
                          : '✓ Checked in'
                        : lang === 'zh'
                        ? '今日觉醒打卡'
                        : 'Check in today'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Collectible Exhibition Ticket Stub Studio (Live Preview + Pioneer Picker + Share) */}
            <div className="ticket-studio">
              {/* Left: Live Collectible Exhibition Ticket Stub */}
              <div className="ex-ticket-shell" key={ticketFigure.id}>
                <div
                  className={`ex-ticket-visual cf-${ticketFigure.color} ${
                    ticketFigure.color === 'linen' ? 'is-light-field' : ''
                  }`}
                >
                  <div className="ex-ticket-visual-top">
                    <span>EXHIBITION NO. 01 · PLATE {ticketPlateNo}</span>
                    <span>ADMISSION TICKET</span>
                  </div>
                  <div className="ex-ticket-wordmark" aria-hidden="true">
                    {ticketFigure.wordmark}
                  </div>
                  <div className="ex-ticket-portrait-box">
                    <CinemaPortrait
                      figure={ticketFigure}
                      lang={lang}
                      className="ex-ticket-portrait-img"
                    />
                  </div>
                  <div className="ex-ticket-visual-caption">
                    {ticketFigure.era} · {lang === 'zh' ? ticketFigure.fieldZh : ticketFigure.fieldEn}
                  </div>
                </div>

                <div className="ex-ticket-tear" aria-hidden="true" />

                <div className="ex-ticket-body">
                  <div className="ex-ticket-brand">
                    {lang === 'zh'
                      ? "女性觉醒博物馆 · Women's Awakening Museum"
                      : "WOMEN'S AWAKENING MUSEUM"}
                  </div>

                  <div className="ex-ticket-pioneer-row">
                    <div>
                      <div className="ex-ticket-pioneer-name">
                        {lang === 'zh' ? ticketFigure.nameZh : ticketFigure.nameEn}
                      </div>
                      <div className="ex-ticket-pioneer-en">{ticketFigure.nameEn}</div>
                    </div>
                    <span className="ex-ticket-mbti-badge">
                      {currentMbtiMeta.code} · {lang === 'zh' ? currentMbtiMeta.archetypeZh : currentMbtiMeta.archetypeEn}
                    </span>
                  </div>

                  <div className="ex-ticket-q-label">
                    {lang === 'zh' ? '本次探索的问题' : 'QUESTION EXPLORED'}
                  </div>
                  <p className="ex-ticket-q-text">
                    「{lang === 'zh' ? activeQuestion.pillZh : activeQuestion.pillEn}」
                  </p>
                  <p className="ex-ticket-motto">
                    {lang === 'zh'
                      ? '你现在的纠结，有人已经走过。'
                      : 'The doubt you carry today has already been walked through.'}
                  </p>

                  <div className="ex-ticket-meta-row">
                    <div className="ex-ticket-meta-group">
                      <div>
                        <div className="ticket-field-label">TICKET NO.</div>
                        <div className="ticket-field-value">{ticketNo}</div>
                      </div>
                      <div>
                        <div className="ticket-field-label">DATE</div>
                        <div className="ticket-field-value">{dateInfo.label}</div>
                      </div>
                    </div>
                    <div className="ticket-seal-round" aria-label="Museum seal">
                      <span>觉醒</span>
                      <span>藏印</span>
                    </div>
                  </div>
                </div>

                <div className="ex-ticket-barcode-footer">
                  <svg
                    className="ex-ticket-barcode-svg"
                    viewBox="0 0 320 42"
                    preserveAspectRatio="none"
                    aria-label={`Barcode ${ticketNo}`}
                  >
                    {ticketBarcodeBars.map((bar, i) => (
                      <rect
                        key={i}
                        x={bar.x}
                        y="0"
                        width={bar.width}
                        height={bar.height}
                        fill="#1E1B18"
                      />
                    ))}
                  </svg>
                  <div className="ex-ticket-barcode-no">{ticketNo}</div>
                  <div className="ex-ticket-barcode-url">awakening.mangofolio.com</div>
                </div>
              </div>

              {/* Right: Pioneer Selector + Download & Social Sharing */}
              <div className="ticket-studio-controls">
                <div>
                  <div className="hero-eyebrow">COLLECTIBLE EXHIBITION TICKET</div>
                  <h2 className="ticket-studio-title">
                    {lang === 'zh'
                      ? '生成你的展览式纪念票根'
                      : 'Mint Your Exhibition Ticket Stub'}
                  </h2>
                  <p className="ticket-studio-desc">
                    {lang === 'zh'
                      ? '默认跟随你在展厅里刚刚遇见的先驱，也可以在下方自由切换。点击生成 720×1240 高清竖版 JPG（含真实黑白肖像、打孔撕线与条形码），微信 / 手机端长按图片即可保存到相册或直接作为照片发送给朋友。'
                      : 'Defaults to the pioneer you just explored, or pick any pioneer below. Generates a crisp 720×1240 vertical JPG with real B&W portrait, perforated tear line, and barcode — press & hold to save to Photos or share natively.'}
                  </p>
                </div>

                <div>
                  <div className="pioneer-picker-label">
                    {lang === 'zh' ? '选一位同行先驱上票面' : 'Choose a pioneer for your ticket'}
                  </div>
                  <div className="pioneer-picker-grid" role="group" aria-label="Choose pioneer for ticket">
                    {FLAGSHIP_FIGURES.map((fig) => {
                      const isActive = fig.id === ticketFigure.id;
                      return (
                        <button
                          key={fig.id}
                          type="button"
                          className={`pioneer-chip ${isActive ? 'is-active' : ''}`}
                          onClick={() => {
                            setTicketFigureId(fig.id);
                            setPosterNotice('');
                          }}
                        >
                          <PioneerChipAvatar figure={fig} />
                          <span>{lang === 'zh' ? fig.nameZh.split('·').pop() : fig.nameEn.split(' ').pop()}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="invite-share-row">
                  <button
                    type="button"
                    className="btn-crimson"
                    disabled={isGeneratingTicket}
                    onClick={() => void handleOpenTicketModal()}
                  >
                    {isGeneratingTicket
                      ? lang === 'zh'
                        ? '正在生成票根图…'
                        : 'Generating…'
                      : lang === 'zh'
                      ? '生成展览票根图'
                      : 'Generate Ticket Image'}
                  </button>

                  {canNativeShare && (
                    <button
                      type="button"
                      className="share-platform-btn"
                      onClick={() => void handleNativeShare()}
                    >
                      {lang === 'zh' ? '系统分享' : 'System Share'}
                    </button>
                  )}

                  <a
                    href={weiboShareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="share-platform-btn"
                  >
                    {lang === 'zh' ? '微博' : 'Weibo'}
                  </a>

                  <a
                    href={twitterShareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="share-platform-btn"
                  >
                    X / Twitter
                  </a>

                  <button
                    type="button"
                    className="share-platform-btn"
                    onClick={() => setShowSocialModal(true)}
                  >
                    {lang === 'zh' ? '微信 / 小红书' : 'WeChat / RED'}
                  </button>

                  <button
                    type="button"
                    className="share-quiet-link"
                    onClick={() => void handleCopyShareLink()}
                  >
                    {shareCopied
                      ? lang === 'zh'
                        ? '✓ 已复制'
                        : '✓ Copied'
                      : lang === 'zh'
                      ? '复制链接'
                      : 'Copy link'}
                  </button>
                </div>

                {posterNotice && (
                  <div style={{ fontSize: 12.5, color: '#6b5224', fontWeight: 600 }}>
                    {posterNotice}
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      setActiveGalleryFigure(null);
                      navigateToScene('gallery');
                    }}
                  >
                    {lang === 'zh' ? '← 再逛肖像长廊' : '← Back to Gallery'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Modal: Curated Archive Pioneer Detail Sheet */}
      {selectedArchiveEntry && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={selectedArchiveEntry.name}
          onClick={() => setSelectedArchiveEntry(null)}
        >
          <div className="modal-card archive-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="archive-modal-header">
              <div>
                <div className="archive-modal-badges">
                  <span className="archive-card-mbti">{selectedArchiveEntry.mbti}</span>
                  <span className="archive-modal-temp">
                    {selectedArchiveEntry.temperament}{' '}
                     {lang === 'zh'
                      ? TEMPERAMENT_LABELS[selectedArchiveEntry.temperament === 'OTHER' ? 'NF' : selectedArchiveEntry.temperament].zh
                      : TEMPERAMENT_LABELS[selectedArchiveEntry.temperament === 'OTHER' ? 'NF' : selectedArchiveEntry.temperament].en}

                  </span>
                </div>
                <h2 className="archive-modal-title">
                  {lang === 'zh'
                    ? selectedArchiveEntry.name
                    : selectedArchiveEntry.nameEn || selectedArchiveEntry.name}
                </h2>
                {selectedArchiveEntry.nameEn &&
                  selectedArchiveEntry.nameEn !== selectedArchiveEntry.name && (
                    <div className="archive-modal-subtitle">{selectedArchiveEntry.nameEn}</div>
                  )}
              </div>
              <button
                type="button"
                className="archive-modal-close"
                aria-label={lang === 'zh' ? '关闭详情' : 'Close details'}
                onClick={() => setSelectedArchiveEntry(null)}
              >
                ×
              </button>
            </div>

            {(selectedArchiveEntry.era || selectedArchiveEntry.field) && (
              <div className="archive-modal-meta">
                {[selectedArchiveEntry.era, selectedArchiveEntry.field].filter(Boolean).join(' · ')}
              </div>
            )}

            <p className="archive-modal-body">
              {selectedArchiveEntry.bio ||
                selectedArchiveEntry.field ||
                (lang === 'zh' ? '馆藏已核验人物条目。' : 'Verified museum archive entry.')}
            </p>

            {selectedArchiveEntry.works && (
              <div className="archive-modal-works">
                <div className="archive-modal-works-label">
                  {lang === 'zh' ? '代表作品 / 主要成就' : 'Key Works / Achievements'}
                </div>
                <div className="archive-modal-works-text">{selectedArchiveEntry.works}</div>
              </div>
            )}

            <div className="archive-modal-actions">
              <button
                type="button"
                className="btn-crimson"
                onClick={() => openDeskFromArchive(selectedArchiveEntry)}
              >
                {lang === 'zh' ? '进入她的主对话 →' : 'Open her main dialogue →'}
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setSelectedArchiveEntry(null)}
              >
                {lang === 'zh' ? '关闭' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Actual Generated Ticket JPG Preview (WeChat / Mobile Long-Press Gold Standard) */}
      {ticketModalOpen && (
        <div
          className="ticket-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'zh' ? '展览纪念票根图片预览' : 'Exhibition ticket image preview'}
          onClick={() => setTicketModalOpen(false)}
        >
          <div className="ticket-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="ticket-modal-head">
              <h2 className="ticket-modal-title">
                {lang === 'zh' ? '你的展览纪念票根' : 'Your Exhibition Ticket'}
              </h2>
              <button
                type="button"
                className="ticket-modal-close"
                onClick={() => setTicketModalOpen(false)}
              >
                {lang === 'zh' ? '关闭' : 'Close'}
              </button>
            </div>

            {isGeneratingTicket && (
              <div className="ticket-modal-loading">
                <span>
                  {lang === 'zh'
                    ? '正在合成高清票根与真实黑白肖像…'
                    : 'Composing high-res JPG ticket & portrait…'}
                </span>
              </div>
            )}

            {!isGeneratingTicket && ticketError && (
              <div className="ticket-modal-error">{ticketError}</div>
            )}

            {!isGeneratingTicket && ticketResult && (
              <>
                <img
                  src={ticketResult.dataUrl}
                  alt={
                    lang === 'zh'
                      ? `${ticketFigure.nameZh} 展览纪念票根`
                      : `${ticketFigure.nameEn} exhibition ticket`
                  }
                  className="ticket-preview-img"
                />
                <p className="ticket-modal-hint">
                  {lang === 'zh'
                    ? '长按上方图片 →「保存到相册」或「直接发送给微信朋友」（以原生照片格式发出）'
                    : 'Press and hold the image above → Save to Photos or send directly as a native photo'}
                </p>
                <div className="ticket-modal-actions">
                  <button
                    type="button"
                    className="btn-crimson"
                    onClick={handleDownloadTicketJpg}
                  >
                    {lang === 'zh' ? '下载 .jpg 图片' : 'Download .jpg'}
                  </button>
                  {canNativeShare && (
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => void handleNativeShare()}
                    >
                      {lang === 'zh' ? '系统分享' : 'System Share'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => setTicketModalOpen(false)}
                  >
                    {lang === 'zh' ? '完成' : 'Done'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal: WeChat / Xiaohongshu Share Guidance */}
      {showSocialModal && (
        <div className="modal-backdrop" onClick={() => setShowSocialModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">
              {lang === 'zh' ? '分享到微信朋友圈 / 小红书' : 'Share to WeChat / Xiaohongshu'}
            </h2>
            <p className="modal-desc">
              {lang === 'zh'
                ? '点击下方「生成展览票根图」，在弹窗中长按高清 JPG 图片保存到相册或直接发给微信朋友，再粘贴下方文案即可。'
                : 'Tap "Generate Ticket Image" to open the crisp JPG preview, long-press to save or send natively in WeChat, then paste the caption below.'}
            </p>
            <div className="share-copy-preview">{`${shareMessage}\n${shareUrl}`}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn-outline" onClick={() => void handleCopyShareLink()}>
                {shareCopied ? (lang === 'zh' ? '✓ 文案已复制' : '✓ Copied') : (lang === 'zh' ? '复制文案' : 'Copy caption')}
              </button>
              <button
                type="button"
                className="btn-crimson"
                disabled={isGeneratingTicket}
                onClick={() => {
                  setShowSocialModal(false);
                  void handleOpenTicketModal();
                }}
              >
                {lang === 'zh' ? '生成展览票根图' : 'Generate Ticket Image'}
              </button>
              <button type="button" className="btn-outline" onClick={() => setShowSocialModal(false)}>
                {lang === 'zh' ? '关闭' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Memory-Only BYOK API Key Drawer */}
      {showByokModal && (
        <div className="modal-backdrop" onClick={() => setShowByokModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">
              {lang === 'zh' ? '自带 API Key（仅存内存）' : 'Bring Your Own API Key (RAM Only)'}
            </h2>
            <div className="privacy-seal-dark">
              {lang === 'zh'
                ? '安全承诺：你的 Key 仅存当前页面内存变量，绝不写入 localStorage / sessionStorage，也不会上传到我们的服务器，刷新页面即刻清空。'
                : 'Your key lives strictly in JS memory—never written to localStorage, sessionStorage, or our servers. Refreshing clears it immediately.'}
            </div>
            <form onSubmit={handleSaveByok} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="field-label" htmlFor="byok-provider">Provider</label>
                <select
                  id="byok-provider"
                  className="field-select"
                  value={byokProvider}
                  onChange={(e) => setByokProvider(e.target.value as ByokProvider)}
                >
                  <option value="gemini">Google Gemini REST API</option>
                  <option value="openai">OpenAI Compatible</option>
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="byok-key">API Key</label>
                <input
                  id="byok-key"
                  type="password"
                  className="field-input"
                  autoComplete="off"
                  value={byokKeyInput}
                  onChange={(e) => setByokKeyInput(e.target.value)}
                  placeholder={byokProvider === 'gemini' ? 'AIza...' : 'sk-...'}
                />
              </div>
              {byokProvider === 'openai' && (
                <div>
                  <label className="field-label" htmlFor="byok-endpoint">Endpoint</label>
                  <input
                    id="byok-endpoint"
                    className="field-input"
                    value={byokEndpointInput}
                    onChange={(e) => setByokEndpointInput(e.target.value)}
                    placeholder="https://api.openai.com/v1"
                  />
                </div>
              )}
              <div>
                <label className="field-label" htmlFor="byok-model">Model</label>
                <input
                  id="byok-model"
                  className="field-input"
                  value={byokModelInput}
                  onChange={(e) => setByokModelInput(e.target.value)}
                  placeholder={byokProvider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'}
                />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {byokStatus.armed
                    ? lang === 'zh'
                      ? `已接入你的本地 Key：${byokStatus.provider} (${byokStatus.model})`
                      : `Armed: ${byokStatus.provider} (${byokStatus.model})`
                    : lang === 'zh'
                    ? '当前为馆藏精选回应（无需 Key，不消耗任何额度）'
                    : 'Curated archive mode (no key required)'}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn-outline" onClick={handleClearByok}>
                    {lang === 'zh' ? '立即清除' : 'Clear'}
                  </button>
                  <button type="submit" className="btn-brass">
                    {lang === 'zh' ? '仅本次启用' : 'Arm for session'}
                  </button>
                  <button type="button" className="btn-outline" onClick={() => setShowByokModal(false)}>
                    {lang === 'zh' ? '完成' : 'Done'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: 16 MBTI Quick Picker */}
      {showMbtiPicker && (
        <div className="modal-backdrop" onClick={() => setShowMbtiPicker(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{lang === 'zh' ? '切换你的 MBTI 视角' : 'Switch your MBTI lens'}</h2>
            <p className="modal-desc">
              {lang === 'zh'
                ? '选择后将同步更新 Coach 的盲区提示、票根原型与导出 SKILL.md。'
                : 'Updates Coach blind spot, ticket archetype, and exported SKILL.md.'}
            </p>
            <div className="mbti-picker-grid">
              {MBTI_LIST.map((m) => (
                <button
                  key={m.code}
                  type="button"
                  className={`mbti-picker-btn ${m.code === selectedMbti ? 'is-active' : ''}`}
                  onClick={() => {
                    setSelectedMbti(m.code);
                    const flagshipIdx = FLAGSHIP_FIGURES.findIndex((f) => f.mbti === m.code);
                    if (flagshipIdx >= 0) {
                      setCustomActiveFigure(null);
                      setPairOffset(flagshipIdx);
                      setActiveSlot(0);
                    } else {
                      const archMatch = fullArchive.find((p) => p.mbti === m.code);
                      if (archMatch) {
                        setCustomActiveFigure(archivePioneerToFlagship(archMatch));
                      }
                    }
                    setShowMbtiPicker(false);
                  }}


                >
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{m.code}</div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>{lang === 'zh' ? m.archetypeZh : m.archetypeEn}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: 5-round Soul Resonance Mini-Game */}
      {showQuiz && (
        <div className="modal-backdrop" onClick={() => setShowQuiz(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="hero-eyebrow">
              {lang === 'zh'
                ? `先认识自己 · 第 ${quizStep + 1} / ${QUIZ_ROUNDS.length} 题`
                : `MEET YOURSELF · ${quizStep + 1} / ${QUIZ_ROUNDS.length}`}
            </div>
            <h2 className="modal-title">
              {lang === 'zh' ? QUIZ_ROUNDS[quizStep].qZh : QUIZ_ROUNDS[quizStep].qEn}
            </h2>
            <p className="modal-desc">
              {lang === 'zh'
                ? '完成后将自动签发你的纪念票根，并匹配你的 {MBTI}Coach。'
                : 'Finish to mint your souvenir ticket and match your MBTI Coach.'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button type="button" className="quiz-option" onClick={() => handleQuizAnswer(QUIZ_ROUNDS[quizStep].letterA)}>
                {lang === 'zh' ? QUIZ_ROUNDS[quizStep].aZh : QUIZ_ROUNDS[quizStep].aEn}
              </button>
              <button type="button" className="quiz-option" onClick={() => handleQuizAnswer(QUIZ_ROUNDS[quizStep].letterB)}>
                {lang === 'zh' ? QUIZ_ROUNDS[quizStep].bZh : QUIZ_ROUNDS[quizStep].bEn}
              </button>
            </div>
            <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn-outline" onClick={() => setShowQuiz(false)}>
                {lang === 'zh' ? '关闭' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Drop a new question onto Resonance Wall */}
      {showAskModal && (
        <div className="modal-backdrop" onClick={() => setShowAskModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{lang === 'zh' ? '投下我的困惑' : 'Drop a question'}</h2>
            <p className="modal-desc">
              {lang === 'zh'
                ? '相似问题会自动合并计数（+1）；全新问题会落入墙面，并生成并入仓库的 GitHub Issue 链接。'
                : 'Similar questions merge automatically (+1). Brand-new questions drop onto the wall with a GitHub Issue link.'}
            </p>
            <form onSubmit={handleAskSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="field-label" htmlFor="ask-stage">{lang === 'zh' ? '所处阶段' : 'Life Stage'}</label>
                <select
                  id="ask-stage"
                  className="field-select"
                  value={askStage}
                  onChange={(e) => setAskStage(e.target.value as LifeStage)}
                >
                  <option value="20s">20s</option>
                  <option value="30s">30s</option>
                  <option value="40s">40s</option>
                  <option value="50+">50+</option>
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="ask-text">{lang === 'zh' ? '你的困惑' : 'Your question'}</label>
                <textarea
                  id="ask-text"
                  className="field-textarea"
                  value={askText}
                  onChange={(e) => setAskText(e.target.value)}
                  placeholder={lang === 'zh' ? '例如：三十岁想换行业，但担心沉没成本太大…' : 'e.g., I want to switch fields in my 30s…'}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn-outline" onClick={() => setShowAskModal(false)}>{lang === 'zh' ? '取消' : 'Cancel'}</button>
                <button type="submit" className="btn-primary">{lang === 'zh' ? '投下并匹配' : 'Drop & Match'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
