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
  generateSkillMarkdown,
  getSkillFilename,
} from './lib/skillExporter';
import './App.css';

type SceneId = 'hero' | 'wall' | 'salon' | 'gallery' | 'gifts';
type Lang = 'zh' | 'en';
type HallTabId = 0 | 1 | 2 | 3 | 4;

interface FigureProfile {
  id: string;
  nameZh: string;
  nameEn: string;
  mbti: string;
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

const FLAGSHIP_FIGURES: FigureProfile[] = [
  {
    id: 'ruth-bader-ginsburg',
    nameZh: '鲁斯·巴德·金斯伯格',
    nameEn: 'Ruth Bader Ginsburg',
    mbti: 'INTJ',
    era: '1933–2020',
    wordmark: 'DISSENT',
    fieldZh: '法学家与大法官',
    fieldEn: 'Jurist & Supreme Court Justice',
    bioZh: '长期推动性别平等判例演进，成为美国最高法院历史上的标志性人物。',
    bioEn: 'Built landmark legal precedents advancing gender equality before and on the US Supreme Court.',
    monogram: '金',
    color: 'plum',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ruth_Bader_Ginsburg_2016_portrait_cropped.jpg?width=900',
    chaptersZh: ['按顺序选择能撬动全局的典型案例', '在立场相左时依然保持清晰克制的论证', '即使一时少数，也认真写下未来可用的异议', '长期代理与撰写美国最高法院平等判例与异议意见书', '推动制度层面的性别平等与程序正义'],
    chaptersEn: ['Sequence strategic cases that shift precedent', 'Keep arguments lucid even across sharp disagreement', 'Write careful dissents that serve future readers', 'Landmark equality briefs and Supreme Court dissenting opinions', 'Advanced institutional gender equality through law'],
  },
  {
    id: 'marie-curie',
    nameZh: '玛丽·居里',
    nameEn: 'Marie Curie',
    mbti: 'INTJ',
    era: '1867–1934',
    wordmark: 'RADIUM',
    fieldZh: '物理与化学科学家',
    fieldEn: 'Physicist & Chemist',
    bioZh: '首位获得诺贝尔奖的女性，也是唯一在两个不同科学领域获奖的科学家。',
    bioEn: 'First woman to win a Nobel Prize, and the only scientist honored in two distinct scientific fields.',
    monogram: '居',
    color: 'cobalt',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Marie_Curie_c1920.jpg?width=900',
    chaptersZh: ['以原始实验数据校准判断，而非追随风声', '将宏大谜题拆解为可重复验证的小步骤', '在资源匮乏里守住长期专注的节律', '放射性研究与镭、钋元素的分离与命名', '首位跨物理与化学两度获得诺贝尔奖的科学家'],
    chaptersEn: ['Anchor judgment in primary data, not noise', 'Break vast mysteries into repeatable steps', 'Guard long-horizon focus under scarcity', 'Isolation of radium and polonium and radioactivity research', 'Only scientist awarded Nobels in two distinct sciences'],
  },
  {
    id: 'virginia-woolf',
    nameZh: '弗吉尼亚·伍尔夫',
    nameEn: 'Virginia Woolf',
    mbti: 'INFP',
    era: '1882–1941',
    wordmark: 'ROOM',
    fieldZh: '现代主义作家与文学评论家',
    fieldEn: 'Modernist Writer & Critic',
    bioZh: '以意识流写作及《一间自己的房间》对女性写作独立空间的讨论闻名。',
    bioEn: 'Renowned for modernist prose and examining women’s need for independent space and income to create.',
    monogram: '伍',
    color: 'silver',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/George_Charles_Beresford_-_Virginia_Woolf_in_1902_-_Restoration.jpg?width=900',
    chaptersZh: ['先捍卫每天不被打扰的独立时间', '承认物质独立是创作自由的地基', '允许思绪先流动，再进行结构编辑', '《一间自己的房间》《达洛卫夫人》《到灯塔去》', '深刻塑造现代主义文学与女性写作独立议题'],
    chaptersEn: ['Protect uninterrupted daily solitude first', 'Recognize financial room as creative bedrock', 'Let perception flow before editing structure', 'A Room of One’s Own, Mrs Dalloway, To the Lighthouse', 'Shaped modernist literature and conversations on creative autonomy'],
  },
  {
    id: 'tu-youyou',
    nameZh: '屠呦呦',
    nameEn: 'Tu Youyou',
    mbti: 'ISTJ',
    era: '1930–',
    wordmark: 'HERB',
    fieldZh: '药学家',
    fieldEn: 'Pharmaceutical Chemist',
    bioZh: '因发现青蒿素并显著降低疟疾死亡率获得诺贝尔生理学或医学奖。',
    bioEn: 'Awarded the Nobel Prize in Physiology or Medicine for discovering artemisinin against malaria.',
    monogram: '屠',
    color: 'emerald',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/D810_4987_Tu_Youyou,_medicine_(22945001843)_(cropped).jpg?width=900',
    chaptersZh: ['在旧文献里重新寻找被忽略的线索', '遇到反复失败时首先怀疑提取方法', '把复杂任务拆解为有记录的实验编号', '发现青蒿素并建立低温乙醚提取工艺', '大幅降低全球疟疾死亡率，获诺贝尔生理学或医学奖'],
    chaptersEn: ['Re-read overlooked clues in prior archives', 'Question the extraction method after failures', 'Log every iteration into numbered trials', 'Discovery and low-temperature extraction of artemisinin', 'Saved millions of lives against malaria worldwide'],
  },
  {
    id: 'ada-lovelace',
    nameZh: '阿达·洛芙莱斯',
    nameEn: 'Ada Lovelace',
    mbti: 'ENTP',
    era: '1815–1852',
    wordmark: 'ORBIT',
    fieldZh: '数学家与计算先驱',
    fieldEn: 'Mathematician & Computing Pioneer',
    bioZh: '为巴贝奇分析机编写了被公认为最早的计算机算法说明。',
    bioEn: 'Authored what is widely recognized as the first algorithm intended for a computing machine.',
    monogram: '达',
    color: 'charcoal',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ada_Lovelace_portrait.jpg?width=800',
    chaptersZh: ['把诗意想象与严格数学证明放在同一张桌面', '追问工具除了算数还能表达哪些结构', '用清晰注释把抽象跃迁写给后来者', '《分析机概论》附注及伯努利数算法说明', '预见通用计算机器超越纯数值演算的可能性'],
    chaptersEn: ['Pair poetic imagination with formal proof', 'Ask what structures a tool can express', 'Document abstractions clearly for future minds', 'Notes on the Analytical Engine with the first algorithm', 'Envisioned general-purpose computing beyond arithmetic'],
  },
  {
    id: 'toni-morrison',
    nameZh: '托妮·莫里森',
    nameEn: 'Toni Morrison',
    mbti: 'INFJ',
    era: '1931–2019',
    wordmark: 'VIVA',
    fieldZh: '小说家与编辑',
    fieldEn: 'Novelist & Editor',
    bioZh: '首位获得诺贝尔文学奖的非裔美国女性，以厚重的历史叙事见长。',
    bioEn: 'First Black woman to win the Nobel Prize in Literature, celebrated for lyrical historical fiction.',
    monogram: '莫',
    color: 'vermilion',
    portraitUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Toni_Morrison_%283x4_cropped%29.jpg',
    chaptersZh: ['去写那本你在书架上还没看到的书', '在日常职责缝隙里建立固定的晨间窗口', '先忠实记录真实经验，再打磨节奏', '《宠儿》《最蓝的眼睛》等诺奖文学代表作', '首位获得诺贝尔文学奖的非裔美国女性'],
    chaptersEn: ['Write the book you still cannot find on the shelf', 'Carve a steady morning window amid obligations', 'Record lived texture first, refine cadence later', 'Beloved, The Bluest Eye, and landmark essays', 'First Black woman to win the Nobel Prize in Literature'],
  },
  {
    id: 'jane-goodall',
    nameZh: '珍·古道尔',
    nameEn: 'Jane Goodall',
    mbti: 'INFJ',
    era: '1934–',
    wordmark: 'ROOTS',
    fieldZh: '灵长类学家与环保倡导者',
    fieldEn: 'Primatologist & Conservationist',
    bioZh: '通过长期野外观察革新了人类对黑猩猩工具使用与社会行为的认识。',
    bioEn: 'Transformed scientific understanding of chimpanzee tool use and social bonds through patient fieldwork.',
    monogram: '珍',
    color: 'amber',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Jane_Goodall_2015_(cropped).jpg?width=900',
    chaptersZh: ['在急着贴标签之前，先长时间安静观察', '把微小的日常记录积累成可靠证据', '用耐心换取陌生环境的信任', '贡贝森林长期黑猩猩野外研究与生态倡导', '重塑人类对动物智能与自然共生的理解'],
    chaptersEn: ['Observe quietly before rushing to label', 'Compound small daily logs into solid evidence', 'Earn trust in unfamiliar territory with patience', 'Gombe chimpanzee field research and global conservation', 'Reshaped understanding of animal intelligence and empathy'],
  },
  {
    id: 'grace-hopper',
    nameZh: '格蕾丝·霍珀',
    nameEn: 'Grace Hopper',
    mbti: 'ENTJ',
    era: '1906–1992',
    wordmark: 'COMPILE',
    fieldZh: '计算机科学家',
    fieldEn: 'Computer Scientist',
    bioZh: '推动早期编译器开发并深刻影响 COBOL 等高级编程语言的诞生。',
    bioEn: 'Pioneered early compiler technology and helped shape machine-independent programming languages.',
    monogram: '霍',
    color: 'slate',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Commodore_Grace_M._Hopper,_USN_(covered).jpg?width=900',
    chaptersZh: ['质疑「我们一直都是这么做的」惯性', '把重复手工劳动抽象成可复用工具', '用直观比喻向非技术者讲清复杂概念', '早期编译器 A-0 与 COBOL 语言推动工作', '让编程逐步脱离机器码，惠及更广泛的开发者'],
    chaptersEn: ['Challenge habits kept solely by inertia', 'Abstract repetitive labor into reusable tools', 'Explain technical ideas with concrete metaphors', 'Early A-0 compiler and COBOL standardization work', 'Made programming accessible beyond raw machine code'],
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
  { id: 'c1', mbti: 'INTJ', figureZh: '玛丽·居里', figureEn: 'Marie Curie', promptZh: '今天只区分一件事：哪一个担心是「真实的数据」，哪一个只是「还没发生的想象」？', promptEn: 'Separate one worry today: what is real data, and what is merely an unhappened scenario?' },
  { id: 'c2', mbti: 'INFP', figureZh: '弗吉尼亚·伍尔夫', figureEn: 'Virginia Woolf', promptZh: '为自己留出 45 分钟不被打扰的空间：不为了取悦谁，只为了听见你自己的句子。', promptEn: 'Guard 45 uninterrupted minutes today—only to hear your own sentence.' },
  { id: 'c3', mbti: 'ISTJ', figureZh: '屠呦呦', figureEn: 'Tu Youyou', promptZh: '把你正在犹豫的大决定拆成一个本周就能验证的小实验。', promptEn: 'Break one intimidating decision into a tiny experiment you can test this week.' },
  { id: 'c4', mbti: 'INFJ', figureZh: '珍·古道尔', figureEn: 'Jane Goodall', promptZh: '如果把「讨好别人」的精力抽回 20%，你最想把它投向哪一件长期的事？', promptEn: 'If you reclaimed 20% of your accommodating energy, which long craft would receive it?' },
  { id: 'c5', mbti: 'ENTJ', figureZh: '格蕾丝·霍珀', figureEn: 'Grace Hopper', promptZh: '写下一句你最近常说「我们一直都是这么做的」的事，问自己它现在还成立吗？', promptEn: 'Write one habit kept only by "we have always done it this way"—does it still serve you?' },
];

const PILL_ROTATIONS = [-4, 2, -2, 3, -5, 1, -3, 4];
const STORAGE_KEY_CUSTOM_QS = 'wam_custom_questions_v2';
const STORAGE_KEY_COUNTS = 'wam_resonance_counts_v2';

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

function buildFallbackCoachReply(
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
    ? `（馆藏档案视角 · ${name}）关于「${userMsg.slice(0, 32)}」，结合「${label}」切面来看：${insight}。可以先从你手边最具体的一件小事开始练习，而不是等外部条件全部就绪。`
    : `(Archive lens · ${name}) On "${userMsg.slice(0, 32)}", from her ${label} note: ${insight}. Start with one concrete step within reach today.`;
}

function PortraitImg({ figure, className }: { figure: FigureProfile; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [figure.id]);

  const isLightField = figure.color === 'linen' || figure.color === 'amber';
  if (failed) {
    return (
      <span className="portrait-fallback-mono" aria-hidden="true">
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

export default function App() {
  const [scene, setScene] = useState<SceneId>('hero');
  const [lang, setLang] = useState<Lang>('zh');

  // Hero default triptych (RBG, Marie Curie, Virginia Woolf)
  const [heroFigures, setHeroFigures] = useState<FigureProfile[]>(() => [
    FLAGSHIP_FIGURES[0],
    FLAGSHIP_FIGURES[1],
    FLAGSHIP_FIGURES[2],
  ]);
  const [heroSeed, setHeroSeed] = useState(1);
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

  // Scene 04
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [activeGalleryFigure, setActiveGalleryFigure] = useState<FigureProfile | null>(null);
  const [wordmarkSeed, setWordmarkSeed] = useState(1);

  // Scene 05
  const [byokStatus, setByokStatus] = useState<ByokStatus>(() => getByokStatus());
  const [byokProvider, setByokProvider] = useState<ByokProvider>('gemini');
  const [byokKeyInput, setByokKeyInput] = useState('');
  const [byokEndpointInput, setByokEndpointInput] = useState('');
  const [byokModelInput, setByokModelInput] = useState('');
  const [skillFeedback, setSkillFeedback] = useState('');
  const [dailyIndex, setDailyIndex] = useState(0);
  const [shareCopied, setShareCopied] = useState(false);

  const isDarkNav = scene === 'hero' || (scene === 'gallery' && activeGalleryFigure !== null && activeGalleryFigure.color !== 'linen');
  const ticketId = useMemo(() => `WAM-${selectedMbti}-2026`, [selectedMbti]);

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
    const a = FLAGSHIP_FIGURES[pairOffset % FLAGSHIP_FIGURES.length];
    const b = FLAGSHIP_FIGURES[(pairOffset + 1) % FLAGSHIP_FIGURES.length];
    return [a, b];
  }, [pairOffset]);

  const activeFigure = deskPair[activeSlot];

  const currentMbtiMeta = useMemo(
    () => MBTI_LIST.find((m) => m.code === selectedMbti) || MBTI_LIST[0],
    [selectedMbti]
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

  const skillPreviewText = useMemo(() => generateSkillMarkdown(skillInput), [skillInput]);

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

  function openDeskWithQuestion(q: CuratedQuestion) {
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
    setScene('salon');
  }

  function openDeskWithFigure(fig: FigureProfile) {
    const idx = FLAGSHIP_FIGURES.findIndex((f) => f.id === fig.id);
    setPairOffset(idx >= 0 ? idx : 0);
    setActiveSlot(0);
    setSelectedMbti(fig.mbti);
    setActiveHallTab(0);
    setFigureMessages([]);
    setCoachMessages([]);
    setCoachNotice('');
    setScene('salon');
  }

  function handleCycleQuestion() {
    const idx = allQuestions.findIndex((q) => q.id === activeQuestion.id);
    const next = allQuestions[(idx + 1) % allQuestions.length];
    openDeskWithQuestion(next);
  }

  function handleCyclePair() {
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
    setScene('salon');
  }

  function handleShuffleHero() {
    setHeroFigures((prev) =>
      pickRandomThree(
        FLAGSHIP_FIGURES,
        prev.map((p) => p.id)
      )
    );
    setHeroSeed((s) => s + 1);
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
    setIsSendingCoach(true);
    setCoachNotice('');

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
        res.source === 'server-docent'
          ? lang === 'zh'
            ? '已通过服务端 /api/docent 生成回复。'
            : 'Reply generated via /api/docent.'
          : lang === 'zh'
          ? `已通过内存态自带 Key（${res.source}）直连生成回复。`
          : `Reply generated via memory-only BYOK (${res.source}).`
      );
    } catch {
      const fallback = buildFallbackCoachReply(coachMode, lang, currentMbtiMeta, activeFigure, text);
      setCoachMessages((prev) => [...prev, { role: 'assistant', content: fallback }]);
      setCoachNotice(
        byokStatus.armed
          ? lang === 'zh'
            ? '自带 Key 直连受网络或 CORS 限制，已切换为馆藏离线引导回复。'
            : 'BYOK call failed; showing offline museum reflection.'
          : lang === 'zh'
          ? '教练模式只倾听提问不替你决定；切顾问模式才给 2–3 个选项与第一步（未配 GEMINI_API_KEY 时使用馆藏回退）。'
          : 'Coach mode asks first; switch to Advisor for 2–3 concrete options.'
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
          ? '已复制 SKILL.md 到剪贴板。'
          : 'Copied SKILL.md to clipboard.'
        : lang === 'zh'
        ? '复制失败，请使用下载按钮。'
        : 'Copy failed—please use Download.'
    );
  }

  function handleDownloadSkill() {
    const filename = downloadSkillMarkdown(skillInput);
    setSkillFeedback(lang === 'zh' ? `已开始下载 ${filename}` : `Downloading ${filename}`);
  }

  async function handleCopyShareInvite() {
    const invite =
      lang === 'zh'
        ? `我刚在「女性觉醒博物馆」拿到我的观展票根（${ticketId} · ${currentMbtiMeta.code} ${currentMbtiMeta.archetypeZh}），和 ${activeFigure.nameZh} 聊了「${activeQuestion.pillZh}」。你也来看看：${window.location.origin}`
        : `I just visited the Women’s Awakening Museum (Ticket ${ticketId} · ${currentMbtiMeta.code}) and explored "${activeQuestion.pillEn}" with ${activeFigure.nameEn}: ${window.location.origin}`;
    try {
      await navigator.clipboard.writeText(invite);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2400);
    } catch {
      setShareCopied(false);
    }
  }

  function scrollGallery(dir: -1 | 1) {
    stripRef.current?.scrollBy({ left: dir * 360, behavior: 'smooth' });
  }

  const figureStarters =
    lang === 'zh'
      ? ['怎么用到日常', '核心方法论', '今天练一句']
      : ['Daily use', 'Core method', 'One line to practice'];
  const coachStarters =
    lang === 'zh'
      ? ['怕选错', '如何开始尝试', '定第一步']
      : ['Fear wrong choice', 'How to start', 'Pick step one'];

  const activeDailyCard = DAILY_CARDS[dailyIndex % DAILY_CARDS.length];
  const prevDailyCard = DAILY_CARDS[(dailyIndex - 1 + DAILY_CARDS.length) % DAILY_CARDS.length];
  const nextDailyCard = DAILY_CARDS[(dailyIndex + 1) % DAILY_CARDS.length];
  const activeGalleryIdx = activeGalleryFigure
    ? FLAGSHIP_FIGURES.findIndex((f) => f.id === activeGalleryFigure.id)
    : -1;

  return (
    <div className={`museum-root ${scene === 'hero' ? 'is-dark-scene' : ''}`}>
      {/* Floating Translucent Glass Header */}
      <header className={`museum-nav ${isDarkNav ? 'is-glass-dark' : 'is-glass-light'}`}>
        <button type="button" className="museum-brand" onClick={() => setScene('hero')}>
          <span className="museum-brand-slash">/</span>
          <span className="museum-brand-text">
            {lang === 'zh' ? '女性觉醒博物馆' : 'Awakening Museum'}
          </span>
        </button>

        <div className="museum-nav-center">
          <nav className="museum-pill-track" aria-label="Museum scenes">
            {(
              [
                ['hero', lang === 'zh' ? '01 入场' : '01 Entry'],
                ['wall', lang === 'zh' ? '02 问题墙' : '02 Wall'],
                ['salon', lang === 'zh' ? '03 解法与对话' : '03 Dialogue'],
                ['gallery', lang === 'zh' ? '04 肖像长廊' : '04 Gallery'],
                ['gifts', lang === 'zh' ? '05 领礼' : '05 Gifts'],
              ] as Array<[SceneId, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`museum-tab ${scene === id ? 'is-active' : ''}`}
                onClick={() => setScene(id)}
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
            onClick={() => setScene('salon')}
          >
            {lang === 'zh' ? `${currentMbtiMeta.code}Coach 陪逛中` : `${currentMbtiMeta.code}Coach`}
          </button>
        </div>
      </header>

      {/* Scene 01: Full-Bleed 100vh Triptych */}
      {scene === 'hero' && (
        <section className="hero-stage scene-animate" key={`hero-${heroSeed}`}>
          <div className="monolith-grid">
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
                ? '150 位真实女性 · 16 型人格 · 365 日觉醒卡'
                : '150 Real Women · 16 MBTI · 365 Daily Cards'}
            </div>
          </div>

          <footer className="hero-dock">
            <button type="button" className="dock-enter-btn" onClick={() => setScene('wall')}>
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
              <button type="button" className="dock-link" onClick={() => setScene('wall')}>
                02 {lang === 'zh' ? '问题墙' : 'Problem Wall'}
              </button>
              <button type="button" className="dock-link" onClick={() => setScene('gallery')}>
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

      {/* Scene 03: Solutions & Dialogue Desk (Matching image_6eca46.jpg) */}
      {scene === 'salon' && (
        <section className="desk-scene scene-animate" key={`desk-${activeQuestion.id}`}>
          <div className="desk-inner">
            <div className="desk-eyebrow">
              <span className="desk-eyebrow-slash">/</span>
              <span>
                {lang === 'zh'
                  ? 'SCENE 03 / SOLUTIONS & DIALOGUE DESK'
                  : 'SCENE 03 / SOLUTIONS & DIALOGUE DESK'}
              </span>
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

            {/* Two Wide Side-by-Side Pioneer Portrait Cards */}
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

            {/* 5 Living Methodology Hall Tabs + Insight Strip */}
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

            {/* Dual Parallel Dialogue Boxes Side by Side */}
            <div className="dual-dialogue-grid">
              {/* Left Box: Dialogue with Active Pioneer */}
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
                      ? `（馆藏档案视角）你好，关于「${activeQuestion.pillZh}」，可参考的方向是：${activeFigure.chaptersZh[activeHallTab]}。`
                      : `(Archive lens) On "${activeQuestion.pillEn}", one grounded angle is: ${activeFigure.chaptersEn[activeHallTab]}.`}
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
                    ? '基于已核实馆藏简介视角（不编造原话）。'
                    : 'Grounded in verified gallery notes (zero fabricated quotes).'}
                </div>
              </div>

              {/* Right Box: {MBTI}Coach Dialogue */}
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
                  {coachNotice ||
                    (byokStatus.armed
                      ? lang === 'zh'
                        ? `已接入内存态自带 Key（${byokStatus.provider}），直连生成。`
                        : `BYOK armed (${byokStatus.provider}).`
                      : lang === 'zh'
                      ? '教练模式只倾听提问不替你决定；切顾问模式才给 2–3 个选项与第一步。'
                      : 'Coach mode asks first; Advisor mode offers 2–3 options.')}
                </div>
              </div>
            </div>

            <div className="desk-bottom-actions">
              <button type="button" className="btn-primary" onClick={() => setScene('gallery')}>
                {lang === 'zh' ? '继续去逛完整肖像长廊 →' : 'Explore Portrait Gallery →'}
              </button>
              <button type="button" className="btn-crimson" onClick={() => setScene('gifts')}>
                {lang === 'zh' ? '结束观展 · 领三件礼物 →' : 'Finish Visit · Claim Gifts →'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Scene 04: Horizontal Color-Field Strip + Fullscreen Room */}
      {scene === 'gallery' && (
        <section className="gallery-scene scene-animate" key={`gallery-${activeGalleryFigure?.id || 'strip'}`}>
          {!activeGalleryFigure ? (
            <>
              <div className="gallery-strip-header">
                <div>
                  <div className="hero-eyebrow">SCENE 04 · COLOR-FIELD STRIP</div>
                  <h1 className="gallery-title">
                    {lang === 'zh' ? '八幅女性先驱色域长廊' : 'Eight-Plate Portrait Gallery'}
                  </h1>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn-outline" onClick={() => scrollGallery(-1)}>←</button>
                  <button type="button" className="btn-outline" onClick={() => scrollGallery(1)}>→</button>
                </div>
              </div>

              <div className="gallery-strip" ref={stripRef}>
                {FLAGSHIP_FIGURES.map((fig, idx) => (
                  <button
                    key={fig.id}
                    type="button"
                    className={`poster-plate cf-${fig.color}`}
                    style={{ animationDelay: `${idx * 65}ms` }}
                    onClick={() => {
                      setActiveGalleryFigure(fig);
                      setWordmarkSeed((s) => s + 1);
                    }}
                  >
                    <PortraitImg figure={fig} />
                    <div className="poster-top">
                      <span>0{idx + 1} / 08</span>
                      <span>{fig.mbti}</span>
                    </div>
                    <div className="poster-wordmark-mini">{fig.wordmark}</div>
                    <div className="poster-bottom">
                      <div style={{ fontFamily: 'var(--serif)', fontSize: 25, fontWeight: 700 }}>
                        {lang === 'zh' ? fig.nameZh : fig.nameEn}
                      </div>
                      <div style={{ fontSize: 12.5, opacity: 0.9, marginTop: 4 }}>
                        {fig.era} · {lang === 'zh' ? fig.fieldZh : fig.fieldEn}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className={`exhibition-room cf-${activeGalleryFigure.color}`}>
              <div className="room-nav">
                <button type="button" className="btn-outline" onClick={() => setActiveGalleryFigure(null)}>
                  ← {lang === 'zh' ? '返回长廊' : 'Gallery'}
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.18em' }}>
                    0{activeGalleryIdx + 1} / 08
                  </span>
                  <button type="button" className="btn-outline" onClick={() => setWordmarkSeed((s) => s + 1)}>
                    Replay ↻
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      setActiveGalleryFigure(
                        FLAGSHIP_FIGURES[(activeGalleryIdx + 1) % FLAGSHIP_FIGURES.length]
                      );
                      setWordmarkSeed((s) => s + 1);
                    }}
                  >
                    {lang === 'zh' ? '下一位 →' : 'Next →'}
                  </button>
                </div>
              </div>

              <div className="room-stage">
                <div className="room-kinetic-word" key={wordmarkSeed}>
                  {activeGalleryFigure.wordmark}
                </div>
                <div className="room-portrait-wrap">
                  <PortraitImg figure={activeGalleryFigure} />
                </div>
                <div className="room-info-card">
                  <div style={{ fontSize: 12, letterSpacing: '0.16em', opacity: 0.85 }}>
                    {activeGalleryFigure.era} · {activeGalleryFigure.mbti} ·{' '}
                    {lang === 'zh' ? activeGalleryFigure.fieldZh : activeGalleryFigure.fieldEn}
                  </div>
                  <h2 style={{ margin: '8px 0', fontFamily: 'var(--serif)', fontSize: 'clamp(30px, 4vw, 46px)' }}>
                    {lang === 'zh' ? activeGalleryFigure.nameZh : activeGalleryFigure.nameEn}
                  </h2>
                  <p style={{ margin: '0 0 18px', fontSize: 15, lineHeight: 1.7 }}>
                    {lang === 'zh' ? activeGalleryFigure.bioZh : activeGalleryFigure.bioEn}
                  </p>
                  <button type="button" className="btn-brass" onClick={() => openDeskWithFigure(activeGalleryFigure)}>
                    {lang === 'zh' ? '进入她的视角对话 →' : 'Open dialogue in Scene 03 →'}
                  </button>
                </div>
              </div>

              <div className="room-chapters">
                {(lang === 'zh' ? activeGalleryFigure.chaptersZh : activeGalleryFigure.chaptersEn).map(
                  (text, idx) => (
                    <div key={idx} className="chapter-card" style={{ animationDelay: `${idx * 80}ms` }}>
                      <div className="chapter-num">0{idx + 1} · {lang === 'zh' ? HALL_TAB_LABELS[idx].zh : HALL_TAB_LABELS[idx].en}</div>
                      <h3 className="chapter-title">
                        {lang === 'zh' ? HALL_TAB_LABELS[idx].zh : HALL_TAB_LABELS[idx].en}
                      </h3>
                      <p className="chapter-text">{text}</p>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Scene 05: 05 领礼 */}
      {scene === 'gifts' && (
        <section className="gifts-scene scene-animate" key="scene-gifts">
          <div className="gifts-inner">
            <div className="hero-eyebrow">SCENE 05 · MUSEUM PLINTH</div>
            <h1 className="gallery-title">
              {lang === 'zh' ? '带走你的纪念票根与三件馆藏礼物' : 'Souvenir Ticket & Exit Gifts'}
            </h1>

            <div className="ticket-stub">
              <div className="ticket-shimmer" aria-hidden="true" />
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: 'var(--brass)' }}>
                  GIFT 01 · ADMIT ONE · WOMEN’S AWAKENING MUSEUM
                </div>
                <div style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 700, marginTop: 4 }}>
                  {lang === 'zh' ? '女性觉醒博物馆 · 打孔烫金纪念票根' : 'Women’s Awakening Museum · Keepsake Ticket'}
                </div>
                <div className="ticket-meta-grid">
                  <div>
                    <div className="ticket-meta-label">TICKET ID</div>
                    <div className="ticket-meta-val">{ticketId}</div>
                  </div>
                  <div>
                    <div className="ticket-meta-label">DATE</div>
                    <div className="ticket-meta-val">2026-12-30</div>
                  </div>
                  <div>
                    <div className="ticket-meta-label">ARCHETYPE</div>
                    <div className="ticket-meta-val">
                      {currentMbtiMeta.code} · {lang === 'zh' ? currentMbtiMeta.archetypeZh : currentMbtiMeta.archetypeEn}
                    </div>
                  </div>
                  <div>
                    <div className="ticket-meta-label">QUESTION</div>
                    <div className="ticket-meta-val">{lang === 'zh' ? activeQuestion.pillZh : activeQuestion.pillEn}</div>
                  </div>
                </div>
              </div>

              <div className="ticket-divider" style={{ position: 'relative', zIndex: 1 }}>
                <svg width="56" height="56" viewBox="0 0 60 60" aria-label="Museum seal">
                  <rect x="4" y="4" width="52" height="52" fill="none" stroke="#b6261e" strokeWidth="2.5" />
                  <text x="30" y="27" textAnchor="middle" fill="#b6261e" fontSize="13" fontWeight="700">觉醒</text>
                  <text x="30" y="44" textAnchor="middle" fill="#b6261e" fontSize="12" fontWeight="700">藏印</text>
                </svg>
                <svg width="36" height="72" viewBox="0 0 36 72" aria-label="Ticket barcode">
                  {[0, 4, 7, 12, 15, 20, 24, 27, 32].map((y, i) => (
                    <rect key={y} x="0" y={y * 2} width="36" height={i % 2 === 0 ? 3 : 2} fill="#23201d" />
                  ))}
                </svg>
              </div>
            </div>

            <div className="gifts-grid-2">
              <div className="gift-card is-dark">
                <div className="gift-tag">
                  {lang === 'zh' ? `礼物二 · 黑金 ${currentMbtiMeta.code} Coach 收藏卡` : `GIFT 02 · ${currentMbtiMeta.code} COACH CARD`}
                </div>
                <h2 className="gift-title">
                  {lang === 'zh' ? '两种隐私优先的带走与接入方式' : 'Two Privacy-First Ways to Take It'}
                </h2>

                <div className="coach-split">
                  <div className="coach-pane">
                    <div className="gift-tag">{lang === 'zh' ? '方式一 · 打包带走 SKILL.md' : 'OPTION 1 · SKILL.MD'}</div>
                    <div style={{ fontSize: 12, color: 'rgba(245,242,235,0.75)' }}>
                      {getSkillFilename(currentMbtiMeta.code)}
                    </div>
                    <pre className="skill-preview">{skillPreviewText}</pre>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      <button type="button" className="btn-brass" onClick={() => void handleCopySkill()}>
                        {lang === 'zh' ? '复制 Skill' : 'Copy Skill'}
                      </button>
                      <button type="button" className="btn-outline" onClick={handleDownloadSkill}>
                        {lang === 'zh' ? '下载 .md' : 'Download'}
                      </button>
                    </div>
                    {skillFeedback && <div style={{ fontSize: 11.5, color: '#f0cf87' }}>{skillFeedback}</div>}
                  </div>

                  <div className="coach-pane">
                    <div className="gift-tag">{lang === 'zh' ? '方式二 · 自带 Key（不记录）' : 'OPTION 2 · BYOK (RAM ONLY)'}</div>
                    <div className="privacy-seal-dark">
                      {lang === 'zh'
                        ? '仅存当前页面内存变量，不上传服务器、不写入 localStorage / sessionStorage，刷新即清空。'
                        : 'Memory only—never written to localStorage, sessionStorage, or our servers.'}
                    </div>
                    <form onSubmit={handleSaveByok} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <select
                        aria-label="Provider"
                        className="dark-select"
                        value={byokProvider}
                        onChange={(e) => setByokProvider(e.target.value as ByokProvider)}
                      >
                        <option value="gemini">Google Gemini REST API</option>
                        <option value="openai">OpenAI Compatible</option>
                      </select>
                      <input
                        type="password"
                        className="dark-input"
                        autoComplete="off"
                        value={byokKeyInput}
                        onChange={(e) => setByokKeyInput(e.target.value)}
                        placeholder={byokProvider === 'gemini' ? 'AIza...' : 'sk-...'}
                      />
                      {byokProvider === 'openai' && (
                        <input
                          className="dark-input"
                          value={byokEndpointInput}
                          onChange={(e) => setByokEndpointInput(e.target.value)}
                          placeholder="https://api.openai.com/v1"
                        />
                      )}
                      <input
                        className="dark-input"
                        value={byokModelInput}
                        onChange={(e) => setByokModelInput(e.target.value)}
                        placeholder={byokProvider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'}
                      />
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                        <button type="submit" className="btn-brass">{lang === 'zh' ? '仅本次启用' : 'Arm'}</button>
                        <button type="button" className="btn-outline" onClick={handleClearByok}>{lang === 'zh' ? '立即清除' : 'Clear'}</button>
                      </div>
                    </form>
                    <div style={{ fontSize: 11.5, color: 'rgba(245,242,235,0.72)' }}>
                      {byokStatus.armed
                        ? lang === 'zh'
                          ? `已启用：${byokStatus.provider} (${byokStatus.model})`
                          : `Armed: ${byokStatus.provider} (${byokStatus.model})`
                        : lang === 'zh'
                        ? '未填入 Key（使用默认 /api/docent）'
                        : 'No key armed (default /api/docent)'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="gift-card">
                <div className="gift-tag">{lang === 'zh' ? '礼物三 · 扇形叠放「今日觉醒卡」' : 'GIFT 03 · DAILY AWAKENING CARDS'}</div>
                <h2 className="gift-title">
                  {lang === 'zh' ? `预览 ${dailyIndex + 1} / ${DAILY_CARDS.length} 张` : `Preview ${dailyIndex + 1} / ${DAILY_CARDS.length}`}
                </h2>
                <div className="fanned-stage">
                  <div className="fanned-card layer-back-2" aria-hidden="true">
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{prevDailyCard.mbti}</div>
                  </div>
                  <div className="fanned-card layer-back-1" aria-hidden="true">
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{nextDailyCard.mbti}</div>
                  </div>
                  <div className="fanned-card layer-front" key={activeDailyCard.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--brass)', letterSpacing: '0.1em' }}>
                        {activeDailyCard.mbti} · {lang === 'zh' ? activeDailyCard.figureZh : activeDailyCard.figureEn}
                      </span>
                      <span className="checkin-stamp">{lang === 'zh' ? '已签到' : 'STAMPED'}</span>
                    </div>
                    <p style={{ margin: '10px 0', fontFamily: 'var(--serif)', fontSize: 16.5, lineHeight: 1.55 }}>
                      {lang === 'zh' ? activeDailyCard.promptZh : activeDailyCard.promptEn}
                    </p>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                      {lang === 'zh' ? '完整 365 张卡库位于 dailyCards-365.ts' : 'Full 365-card archive in dailyCards-365.ts'}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => setDailyIndex((prev) => (prev - 1 + DAILY_CARDS.length) % DAILY_CARDS.length)}
                  >
                    {lang === 'zh' ? '上一张' : 'Prev'}
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setDailyIndex((prev) => (prev + 1) % DAILY_CARDS.length)}
                  >
                    {lang === 'zh' ? '翻下一张' : 'Flip Next'}
                  </button>
                </div>
              </div>
            </div>

            <div className="share-strip">
              <div>
                <div className="gift-tag">{lang === 'zh' ? '一键分享观展邀请' : 'SHARE EXHIBITION INVITE'}</div>
                <div style={{ fontFamily: 'var(--serif)', fontSize: 18, marginTop: 4 }}>
                  {lang === 'zh'
                    ? `邀请朋友一起领取属于她的 ${currentMbtiMeta.code} 观展票根与 Coach 卡片`
                    : `Invite a friend to mint her own ${currentMbtiMeta.code} ticket & Coach card`}
                </div>
              </div>
              <button type="button" className="btn-brass" onClick={() => void handleCopyShareInvite()}>
                {shareCopied
                  ? lang === 'zh' ? '✓ 已复制邀请文案' : '✓ Invite copied'
                  : lang === 'zh' ? '复制观展邀请文案 ↗' : 'Copy invite text ↗'}
              </button>
            </div>
          </div>
        </section>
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
