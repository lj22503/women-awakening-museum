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
  color: QuestionColor;
  portraitUrl: string;
  featured?: boolean;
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

const FLAGSHIP_FIGURES: FigureProfile[] = [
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
    featured: true,
    chaptersZh: ['以原始实验数据校准判断，而非追随风声', '将宏大谜题拆解为可重复验证的小步骤', '在资源匮乏里守住长期专注的节律', '用同行评审与公开记录回应偏见', '把成果沉淀为可共享的公共知识'],
    chaptersEn: ['Anchor judgment in primary data, not noise', 'Break vast mysteries into repeatable steps', 'Guard long-horizon focus under scarcity', 'Answer bias with transparent records', 'Turn breakthroughs into shared public knowledge'],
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
    color: 'vermilion',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/George_Charles_Beresford_-_Virginia_Woolf_in_1902_-_Restoration.jpg?width=900',
    featured: true,
    chaptersZh: ['先捍卫每天不被打扰的独立时间', '承认物质独立是创作自由的地基', '允许思绪先流动，再进行结构编辑', '把敏锐情绪转化为精确的语言工具', '在自我审视之外保留对世界的好奇'],
    chaptersEn: ['Protect uninterrupted daily solitude first', 'Recognize financial room as creative bedrock', 'Let perception flow before editing structure', 'Turn sensitivity into exact language', 'Keep curiosity open beyond self-critique'],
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
    featured: true,
    chaptersZh: ['在旧文献里重新寻找被忽略的线索', '遇到反复失败时首先怀疑提取方法', '把复杂任务拆解为有记录的实验编号', '低调守住事实边界，不急于下结论', '以可验证的疗效作为最终刻度'],
    chaptersEn: ['Re-read overlooked clues in prior archives', 'Question the extraction method after failures', 'Log every iteration into numbered trials', 'Stay candid about uncertainty before concluding', 'Measure work by verifiable real-world impact'],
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
    portraitUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Ada_Lovelace_portrait.jpg/713px-Ada_Lovelace_portrait.jpg',
    featured: true,
    chaptersZh: ['把诗意想象与严格数学证明放在同一张桌面', '追问工具除了算数还能表达哪些结构', '用清晰注释把抽象跃迁写给后来者', '主动寻找能互补思考的长期合作者', '先构建可推演的概念原型再谈宏大蓝图'],
    chaptersEn: ['Pair poetic imagination with formal proof', 'Ask what structures a tool can express', 'Document abstractions clearly for future minds', 'Seek long-term collaborators who sharpen ideas', 'Draft a testable conceptual prototype early'],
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
    color: 'plum',
    portraitUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Toni_Morrison_%283x4_cropped%29.jpg',
    featured: true,
    chaptersZh: ['去写那本你在书架上还没看到的书', '在日常职责缝隙里建立固定的晨间窗口', '先忠实记录真实经验，再打磨节奏', '善用编辑视野帮他人也帮自己删繁就简', '让作品与公共记忆形成长期对话'],
    chaptersEn: ['Write the book you still cannot find on the shelf', 'Carve a steady morning window amid obligations', 'Record lived texture first, refine cadence later', 'Apply an editor’s discipline to your own drafts', 'Keep your work in dialogue with collective memory'],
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
    featured: true,
    chaptersZh: ['在急着贴标签之前，先长时间安静观察', '把微小的日常记录积累成可靠证据', '用耐心换取陌生环境的信任', '发现新现象时敢于松动既有教科书假设', '把研究视野转化为面向公众的温和倡导'],
    chaptersEn: ['Observe quietly before rushing to label', 'Compound small daily logs into solid evidence', 'Earn trust in unfamiliar territory with patience', 'Revise textbook assumptions when facts diverge', 'Translate research into steady public stewardship'],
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
    featured: true,
    chaptersZh: ['质疑「我们一直都是这么做的」惯性', '把重复手工劳动抽象成可复用工具', '用直观比喻向非技术者讲清复杂概念', '在组织推进里同时兼顾速度与规范', '留心培养比自己更年轻的工程伙伴'],
    chaptersEn: ['Challenge habits kept solely by inertia', 'Abstract repetitive labor into reusable tools', 'Explain technical ideas with concrete metaphors', 'Balance delivery speed with clear standards', 'Invest time mentoring the next wave of builders'],
  },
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
    color: 'linen',
    portraitUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ruth_Bader_Ginsburg_2016_portrait_cropped.jpg?width=900',
    featured: true,
    chaptersZh: ['按顺序选择能撬动全局的典型案例', '在立场相左时依然保持清晰克制的论证', '即使一时少数，也认真写下未来可用的异议', '把长期变革当作接力而非百米冲刺', '用扎实文本为公平留下可查证的依据'],
    chaptersEn: ['Sequence strategic cases that shift precedent', 'Keep arguments lucid even across sharp disagreement', 'Write careful dissents that serve future readers', 'Treat institutional change as a steady relay', 'Ground fairness in thorough, verifiable text'],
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
  {
    qZh: '周末终于空出一天，你更想怎么恢复精力？',
    qEn: 'With a free weekend day, how do you recharge first?',
    aZh: '关掉消息，一个人安静阅读或整理思绪',
    aEn: 'Mute messages and enjoy quiet solo thinking',
    bZh: '约信任的人聊聊近况或出门看展',
    bEn: 'Meet a trusted friend or explore an exhibition',
    letterA: 'I',
    letterB: 'E',
  },
  {
    qZh: '面对一个模糊的新机会，你最先关注什么？',
    qEn: 'Facing an ambiguous opportunity, what catches your eye first?',
    aZh: '它背后隐藏的长期趋势与新可能',
    aEn: 'Long-term patterns and new possibilities',
    bZh: '眼前已经明确的事实、资源与步骤',
    bEn: 'Concrete facts, resources, and first steps',
    letterA: 'N',
    letterB: 'S',
  },
  {
    qZh: '做困难决定时，你更信任哪一把尺子？',
    qEn: 'For a tough choice, which compass do you trust more?',
    aZh: '逻辑一致性与可验证的客观标准',
    aEn: 'Logical consistency and objective criteria',
    bZh: '我的内在价值感以及对他人的真实影响',
    bEn: 'Inner values and human impact',
    letterA: 'T',
    letterB: 'F',
  },
  {
    qZh: '推进一项重要计划时，哪种节奏让你更安心？',
    qEn: 'Which pace makes you feel calmer on an important project?',
    aZh: '提前划出明确里程碑和截止时间',
    aEn: 'Clear milestones and firm checkpoints',
    bZh: '保留弹性，边做边根据反馈调整',
    bEn: 'Flexible room to adapt as feedback arrives',
    letterA: 'J',
    letterB: 'P',
  },
  {
    qZh: '此刻走进博物馆，你最想带走哪件礼物？',
    qEn: 'Stepping inside today, what would you love to take home?',
    aZh: '一把把困惑拆清楚的冷静视角',
    aEn: 'A lucid lens to untangle one dilemma',
    bZh: '一份允许自己慢下来尝试的底气',
    bEn: 'Permission to test slowly without self-blame',
    letterA: 'T',
    letterB: 'F',
  },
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
    // Ignore storage errors (private mode / SecurityError).
  }
}

function pickRandomThree(items: FigureProfile[], excludeIds: string[] = []): FigureProfile[] {
  const pool = items.filter((f) => !excludeIds.includes(f.id));
  const source = pool.length >= 3 ? pool : items;
  return [...source].sort(() => Math.random() - 0.5).slice(0, 3);
}

function findBestFigureForMbti(code: string): { figure: FigureProfile; exact: boolean } {
  const exactMatch = FLAGSHIP_FIGURES.find((f) => f.mbti === code);
  if (exactMatch) return { figure: exactMatch, exact: true };
  const group = code.slice(1, 3);
  const nearMatch = FLAGSHIP_FIGURES.find((f) => f.mbti.slice(1, 3) === group);
  if (nearMatch) return { figure: nearMatch, exact: false };
  return { figure: FLAGSHIP_FIGURES[0], exact: false };
}

function buildFallbackReply(
  mode: CoachMode,
  lang: Lang,
  mbtiMeta: MbtiMeta,
  figure: FigureProfile,
  userMessage: string
): string {
  const figName = lang === 'zh' ? figure.nameZh : figure.nameEn;
  const figBio = lang === 'zh' ? figure.bioZh : figure.bioEn;

  if (mode === 'coach') {
    if (lang === 'zh') {
      return [
        `你提到「${userMessage.slice(0, 40)}${userMessage.length > 40 ? '…' : ''}」，这种犹豫其实很值得被认真对待。`,
        `从 ${mbtiMeta.code}（${mbtiMeta.archetypeZh}）的视角看，此刻值得留意一个常见盲区：${mbtiMeta.blindSpotZh}`,
        `参考 ${figName} 的馆藏简介（${figBio}），她并非先消除所有不确定才行动，而是在约束里持续推进自己的核心问题。`,
        '如果把这件事缩小成一个「这周就能验证、且可撤回」的小动作，你最愿意先试哪一步？',
      ].join('\n\n');
    }
    return [
      `What you shared ("${userMessage.slice(0, 48)}${userMessage.length > 48 ? '…' : ''}") deserves calm attention.`,
      `Through the ${mbtiMeta.code} (${mbtiMeta.archetypeEn}) lens, watch for this blind spot: ${mbtiMeta.blindSpotEn}`,
      `In the gallery context for ${figName}: ${figBio}`,
      'If you shrank this into one reversible test you could run this week, what would your smallest honest step be?',
    ].join('\n\n');
  }

  if (lang === 'zh') {
    return [
      `基于 ${mbtiMeta.code} 顾问模式，先给你 3 条低摩擦的起步建议：`,
      '1. **拆解约束**：写下目前让你卡住的 1 个硬条件和 2 个其实可以协商的假设。',
      `2. **48 小时验证**：借镜 ${figName} 聚焦核心问题的做法，选一件最小可交付动作先拿到真实反馈。`,
      '3. **保留退路**：把「必须一次选对」改成「设定两周后的复盘点」，到期再决定继续或调整。',
    ].join('\n');
  }

  return [
    `Three low-friction steps in ${mbtiMeta.code} Advisor mode:`,
    '1. **Separate constraints**: list one hard constraint and two negotiable assumptions.',
    '2. **Run a 48-hour test**: pick one small concrete action that yields real feedback quickly.',
    '3. **Schedule a review**: replace "decide forever" with a two-week checkpoint.',
  ].join('\n');
}

function PortraitImg({
  figure,
  className,
}: {
  figure: FigureProfile;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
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
        className ||
        `portrait-layer ${isLightField ? 'portrait-blend-light' : 'portrait-blend-dark'}`
      }
    />
  );
}

export default function App() {
  const [scene, setScene] = useState<SceneId>('hero');
  const [lang, setLang] = useState<Lang>('zh');

  // Scene 01: random 3 poster monoliths + 5-round quiz
  const [heroFigures, setHeroFigures] = useState<FigureProfile[]>(() =>
    pickRandomThree(FLAGSHIP_FIGURES)
  );
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizStep, setQuizStep] = useState(0);
  const [quizLetters, setQuizLetters] = useState<string[]>([]);

  // Scene 02: 24 curated + user questions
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
  const [exploredQuestion, setExploredQuestion] = useState<string>('三十岁还能重新开始吗');

  // Scene 03: editorial MBTI salon
  const [selectedMbti, setSelectedMbti] = useState<string>('INTJ');
  const [selectedFigureId, setSelectedFigureId] = useState<string>('marie-curie');
  const [isExactMbtiMatch, setIsExactMbtiMatch] = useState<boolean>(true);
  const [coachMode, setCoachMode] = useState<CoachMode>('coach');
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [draftMsg, setDraftMsg] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sourceNotice, setSourceNotice] = useState('');
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Scene 04: horizontal gallery strip + full-bleed room
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [activeGalleryFigure, setActiveGalleryFigure] = useState<FigureProfile | null>(null);
  const [wordmarkSeed, setWordmarkSeed] = useState(1);

  // Scene 05: Skill export + memory-only BYOK + fanned cards + share
  const [byokStatus, setByokStatus] = useState<ByokStatus>(() => getByokStatus());
  const [byokProvider, setByokProvider] = useState<ByokProvider>('gemini');
  const [byokKeyInput, setByokKeyInput] = useState('');
  const [byokEndpointInput, setByokEndpointInput] = useState('');
  const [byokModelInput, setByokModelInput] = useState('');
  const [skillFeedback, setSkillFeedback] = useState('');
  const [dailyIndex, setDailyIndex] = useState(0);
  const [shareCopied, setShareCopied] = useState(false);

  const ticketId = useMemo(
    () => `WAM-${selectedMbti}-2026`,
    [selectedMbti]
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

  const currentMbtiMeta = useMemo(
    () => MBTI_LIST.find((m) => m.code === selectedMbti) || MBTI_LIST[0],
    [selectedMbti]
  );

  const currentFigure = useMemo(
    () => FLAGSHIP_FIGURES.find((f) => f.id === selectedFigureId) || FLAGSHIP_FIGURES[0],
    [selectedFigureId]
  );

  const skillInput = useMemo(
    () => ({
      mbti: currentMbtiMeta.code,
      archetypeZh: currentMbtiMeta.archetypeZh,
      archetypeEn: currentMbtiMeta.archetypeEn,
      blindSpotZh: currentMbtiMeta.blindSpotZh,
      blindSpotEn: currentMbtiMeta.blindSpotEn,
      reflectionNotes: messages
        .filter((m) => m.role === 'user')
        .map((m) => m.content)
        .slice(-5),
      preferredLang: lang,
      matchedFigureNames: [currentFigure.nameZh, currentFigure.nameEn],
    }),
    [currentMbtiMeta, messages, lang, currentFigure]
  );

  const skillPreviewText = useMemo(() => generateSkillMarkdown(skillInput), [skillInput]);

  useEffect(() => {
    if (scene !== 'wall' || filteredQuestions.length === 0) return;
    const timer = window.setTimeout(() => {
      const idx = Math.floor(Math.random() * filteredQuestions.length);
      setSpotlightId(filteredQuestions[idx].id);
    }, 680);
    return () => window.clearTimeout(timer);
  }, [scene, dropSeed, stageFilter, filteredQuestions.length]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isSending]);

  function handleSelectMbti(code: string) {
    setSelectedMbti(code);
    const { figure, exact } = findBestFigureForMbti(code);
    setSelectedFigureId(figure.id);
    setIsExactMbtiMatch(exact);
  }

  function handleQuizAnswer(letter: string) {
    const next = [...quizLetters, letter];
    if (quizStep < QUIZ_ROUNDS.length - 1) {
      setQuizLetters(next);
      setQuizStep(quizStep + 1);
      return;
    }
    const mbti = `${next[0]}${next[1]}${next[2]}${next[3]}`;
    handleSelectMbti(mbti);
    setQuizLetters([]);
    setQuizStep(0);
    setShowQuiz(false);
    setScene('salon');
  }

  function openSalonWithQuestion(q: CuratedQuestion) {
    const matchedFig =
      FLAGSHIP_FIGURES.find((f) => f.id === q.roleModelId) ||
      findBestFigureForMbti(q.mbtiAngles[0] || selectedMbti).figure;
    setSelectedFigureId(matchedFig.id);
    setSelectedMbti(matchedFig.mbti);
    setIsExactMbtiMatch(true);
    setExploredQuestion(lang === 'zh' ? q.pillZh : q.pillEn);
    const introPrompt = lang === 'zh' ? q.zh : q.en;
    const openingHook = lang === 'zh' ? q.coachHookZh : q.coachHookEn;
    setMessages([
      {
        role: 'assistant',
        content:
          lang === 'zh'
            ? `你从共鸣墙带来了这个问题：\n「${introPrompt}」\n\n已为你匹配 ${matchedFig.nameZh}（${matchedFig.mbti}）视角：${openingHook}`
            : `You brought this question from the Resonance Wall:\n"${introPrompt}"\n\nMatched ${matchedFig.nameEn} (${matchedFig.mbti}) lens: ${openingHook}`,
      },
    ]);
    setSourceNotice('');
    setScene('salon');
  }

  function openSalonWithFigure(fig: FigureProfile) {
    setSelectedFigureId(fig.id);
    setSelectedMbti(fig.mbti);
    setIsExactMbtiMatch(true);
    setMessages([
      {
        role: 'assistant',
        content:
          lang === 'zh'
            ? `你已进入「${fig.nameZh} · ${fig.mbti}」对话视角。\n馆藏简介：${fig.bioZh}\n\n想先聊聊你最近正在犹豫的哪个决定？`
            : `You are now exploring the ${fig.nameEn} (${fig.mbti}) lens.\nGallery note: ${fig.bioEn}\n\nWhat decision or tension is on your mind today?`,
      },
    ]);
    setSourceNotice('');
    setScene('salon');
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
            : 'Your new question dropped onto the wall! Submit it via GitHub Issue to merge into the repo.',
        issueUrl: buildQuestionIssueUrl(cleaned, askStage, lang),
      });
    }

    setAskText('');
    setShowAskModal(false);
  }

  async function handleSendMessage(rawText?: string) {
    const text = (rawText ?? draftMsg).trim();
    if (!text || isSending) return;

    const historySnapshot = messages.slice(-8);
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setDraftMsg('');
    setIsSending(true);
    setSourceNotice('');

    try {
      const res = await sendCoachMessage({
        message: text,
        mode: coachMode,
        mbti: currentMbtiMeta.code,
        lang,
        history: historySnapshot,
        matchedFigures: [
          {
            id: currentFigure.id,
            name: lang === 'zh' ? currentFigure.nameZh : currentFigure.nameEn,
            mbti: currentFigure.mbti,
            bio: lang === 'zh' ? currentFigure.bioZh : currentFigure.bioEn,
          },
        ],
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
      setSourceNotice(
        res.source === 'server-docent'
          ? lang === 'zh'
            ? '已通过服务端 /api/docent 真实生成回复。'
            : 'Reply generated via /api/docent.'
          : lang === 'zh'
          ? `已通过内存态自带 Key（${res.source === 'byok-gemini' ? 'Gemini' : 'OpenAI 兼容'}）直连生成回复。`
          : `Reply generated via memory-only BYOK (${res.source}).`
      );
    } catch {
      const fallback = buildFallbackReply(coachMode, lang, currentMbtiMeta, currentFigure, text);
      setMessages((prev) => [...prev, { role: 'assistant', content: fallback }]);
      setSourceNotice(
        byokStatus.armed
          ? lang === 'zh'
            ? '当前浏览器直连自带 Key 受网络或 CORS 限制，已切换为馆藏离线引导回复。'
            : 'Direct BYOK call failed (network/CORS); showing grounded offline museum reflection.'
          : lang === 'zh'
          ? '服务端 /api/docent 尚未配置 GEMINI_API_KEY，当前展示基于馆藏简介的引导回复（可在「馆藏礼物」填入自带 Key）。'
          : '/api/docent is awaiting GEMINI_API_KEY; showing a grounded local reflection.'
      );
    } finally {
      setIsSending(false);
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
        ? `我刚在「女性觉醒博物馆」拿到我的观展票根（${ticketId} · ${currentMbtiMeta.code} ${currentMbtiMeta.archetypeZh}），和 ${currentFigure.nameZh} 聊了「${exploredQuestion}」。你也来看看：${window.location.origin}`
        : `I just visited the Women’s Awakening Museum (Ticket ${ticketId} · ${currentMbtiMeta.code} ${currentMbtiMeta.archetypeEn}) and explored "${exploredQuestion}" with ${currentFigure.nameEn}: ${window.location.origin}`;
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

  const starterChips =
    lang === 'zh'
      ? ['我卡在要不要换方向上', '总是难以拒绝别人的期待', '帮我拆解一个本周小实验']
      : ['I feel stuck deciding whether to pivot', 'I struggle to say no to expectations', 'Help me design one small test this week'];

  const activeDailyCard = DAILY_CARDS[dailyIndex % DAILY_CARDS.length];
  const prevDailyCard = DAILY_CARDS[(dailyIndex - 1 + DAILY_CARDS.length) % DAILY_CARDS.length];
  const nextDailyCard = DAILY_CARDS[(dailyIndex + 1) % DAILY_CARDS.length];

  const activeGalleryIdx = activeGalleryFigure
    ? FLAGSHIP_FIGURES.findIndex((f) => f.id === activeGalleryFigure.id)
    : -1;

  return (
    <div className="museum-root">
      <header className="museum-nav">
        <button type="button" className="museum-brand" onClick={() => setScene('hero')}>
          <span className="museum-brand-mark">女</span>
          <span className="museum-brand-text">
            {lang === 'zh' ? '女性觉醒博物馆' : 'Awakening Museum'}
          </span>
        </button>

        <nav className="museum-tabs" aria-label="Museum scenes">
          {(
            [
              ['hero', lang === 'zh' ? '01 序厅' : '01 Entry'],
              ['wall', lang === 'zh' ? '02 共鸣墙' : '02 Resonance'],
              ['salon', lang === 'zh' ? '03 对话沙龙' : '03 Salon'],
              ['gallery', lang === 'zh' ? '04 肖像长廊' : '04 Gallery'],
              ['gifts', lang === 'zh' ? '05 馆藏礼物' : '05 Gifts'],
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

        <button
          type="button"
          className="lang-toggle"
          onClick={() => setLang((prev) => (prev === 'zh' ? 'en' : 'zh'))}
        >
          {lang === 'zh' ? '中 / EN' : 'EN / 中'}
        </button>
      </header>

      {/* Scene 01: Full-Viewport Monumental Poster Monolith Stage */}
      {scene === 'hero' && (
        <section className="hero-stage">
          <div className="monolith-grid">
            {heroFigures.map((fig) => (
              <button
                key={fig.id}
                type="button"
                className={`monolith-card cf-${fig.color}`}
                onClick={() => openSalonWithFigure(fig)}
              >
                <PortraitImg figure={fig} />
                <div className="monolith-top">
                  <span>{fig.era}</span>
                  <span className="monolith-mbti">{fig.mbti}</span>
                </div>
                <div className="monolith-body">
                  <h2 className="monolith-name">{lang === 'zh' ? fig.nameZh : fig.nameEn}</h2>
                  <div className="monolith-en">{lang === 'zh' ? fig.nameEn : fig.nameZh}</div>
                  <span className="monolith-cta">
                    {lang === 'zh' ? '开启她的视角 ↗' : 'Open lens ↗'}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="hero-overlay">
            <div className="hero-overlay-eyebrow">
              {lang === 'zh' ? 'WOMEN’S AWAKENING MUSEUM' : 'DIGITAL ARCHIVE · 2026'}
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
            <p className="hero-overlay-line">
              {lang === 'zh'
                ? '你现在的纠结，有人已经走过。'
                : 'The doubt you carry today has already been walked through.'}
            </p>
          </div>

          <footer className="hero-dock">
            <div className="hero-dock-links">
              <button type="button" className="btn-brass" onClick={() => setScene('wall')}>
                {lang === 'zh' ? '入场 →' : 'Enter →'}
              </button>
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
                02 {lang === 'zh' ? '问题墙' : 'Resonance Wall'}
              </button>
              <button type="button" className="dock-link" onClick={() => setScene('gallery')}>
                03 {lang === 'zh' ? '肖像长廊' : 'Portrait Gallery'}
              </button>
            </div>

            <div className="hero-dock-actions">
              <button
                type="button"
                className="dock-shuffle"
                onClick={() =>
                  setHeroFigures((prev) =>
                    pickRandomThree(
                      FLAGSHIP_FIGURES,
                      prev.map((p) => p.id)
                    )
                  )
                }
              >
                ↻ {lang === 'zh' ? '换一组' : 'Shuffle'}
              </button>
            </div>
          </footer>
        </section>
      )}

      {/* Scene 02: Full-viewport 24-pill Resonance Wall */}
      {scene === 'wall' && (
        <section className="wall-scene">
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
                <a
                  href={wallToast.issueUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="wall-toast-link"
                >
                  ↗ {lang === 'zh' ? '并入馆藏代码' : 'Merge into repo'}
                </a>
              )}
            </div>
          )}

          <div className="peek-zone">
            {spotlightQuestion && (
              <div className="peek-card">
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
                      onClick={() => openSalonWithQuestion(spotlightQuestion)}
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
                      animationDelay: `${Math.min(index * 26, 480)}ms`,
                    } as CSSProperties
                  }
                  onClick={() => {
                    if (isSpot) {
                      openSalonWithQuestion(q);
                    } else {
                      setSpotlightId(q.id);
                    }
                  }}
                >
                  <span>{lang === 'zh' ? q.pillZh : q.pillEn}</span>
                  <span className="wall-pill-count">· {q.resonanceCount}</span>
                  <span className="wall-pill-arrow" aria-hidden="true">
                    ↗
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Scene 03: Editorial MBTI Salon with Real Portrait & Smart MBTI Match */}
      {scene === 'salon' && (
        <section className="salon-scene">
          <div className="salon-inner">
            <div className="salon-header">
              <div className="salon-title-row">
                <div>
                  <div className="hero-eyebrow">
                    {lang === 'zh' ? 'SCENE 03 · EDITORIAL SALON' : 'SCENE 03 · EDITORIAL SALON'}
                  </div>
                  <h1 className="salon-title">
                    {currentMbtiMeta.code} ·{' '}
                    {lang === 'zh' ? currentMbtiMeta.archetypeZh : currentMbtiMeta.archetypeEn}
                  </h1>
                </div>

                <span className={`status-badge ${byokStatus.armed ? 'is-byok' : ''}`}>
                  {byokStatus.armed
                    ? lang === 'zh'
                      ? `本地已接入自带 Key · ${byokStatus.provider === 'gemini' ? 'Gemini' : 'OpenAI'}`
                      : `BYOK Armed · ${byokStatus.provider}`
                    : lang === 'zh'
                    ? '默认 /api/docent（未配 Key 时演示回退）'
                    : 'Default /api/docent (graceful fallback)'}
                </span>
              </div>

              <div className="mbti-row">
                {MBTI_LIST.map((m) => (
                  <button
                    key={m.code}
                    type="button"
                    className={`mbti-chip ${m.code === selectedMbti ? 'is-active' : ''}`}
                    onClick={() => handleSelectMbti(m.code)}
                  >
                    {m.code}
                  </button>
                ))}
              </div>
            </div>

            <div className="salon-grid">
              <aside className="medallion-card">
                <div className="salon-portrait-frame">
                  <PortraitImg figure={currentFigure} className="salon-portrait-img" />
                </div>
                <div style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 700 }}>
                  {lang === 'zh' ? currentFigure.nameZh : currentFigure.nameEn}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                  {currentFigure.era} · {currentFigure.mbti}
                </div>
                <span className="match-tag">
                  {isExactMbtiMatch
                    ? lang === 'zh'
                      ? `同型共鸣 · ${currentFigure.mbti}`
                      : `Exact MBTI · ${currentFigure.mbti}`
                    : lang === 'zh'
                    ? `相近气质视角 · ${currentFigure.mbti}`
                    : `Temperament lens · ${currentFigure.mbti}`}
                </span>
                <p style={{ fontSize: 13.5, lineHeight: 1.65, margin: '12px 0 0', color: 'var(--ink-soft)' }}>
                  {lang === 'zh' ? currentFigure.bioZh : currentFigure.bioEn}
                </p>

                <div className="blindspot-box">
                  <strong style={{ color: 'var(--ink)' }}>
                    {lang === 'zh' ? `${currentMbtiMeta.code} 盲区提醒：` : `${currentMbtiMeta.code} blind spot: `}
                  </strong>
                  {lang === 'zh' ? currentMbtiMeta.blindSpotZh : currentMbtiMeta.blindSpotEn}
                </div>

                <div className="figure-switch-list">
                  {FLAGSHIP_FIGURES.slice(0, 4).map((fig) => (
                    <button
                      key={fig.id}
                      type="button"
                      className={`figure-switch-btn ${fig.id === currentFigure.id ? 'is-active' : ''}`}
                      onClick={() => {
                        setSelectedFigureId(fig.id);
                        setIsExactMbtiMatch(fig.mbti === selectedMbti);
                      }}
                    >
                      <span>{lang === 'zh' ? fig.nameZh : fig.nameEn}</span>
                      <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{fig.mbti}</span>
                    </button>
                  ))}
                </div>
              </aside>

              <div className="dialogue-panel">
                <div className="mode-tabs">
                  <button
                    type="button"
                    className={`mode-tab ${coachMode === 'coach' ? 'is-active' : ''}`}
                    onClick={() => setCoachMode('coach')}
                  >
                    {lang === 'zh' ? '教练模式 · Coach' : 'Coach Mode'}
                  </button>
                  <button
                    type="button"
                    className={`mode-tab ${coachMode === 'advisor' ? 'is-active' : ''}`}
                    onClick={() => setCoachMode('advisor')}
                  >
                    {lang === 'zh' ? '顾问模式 · Advisor' : 'Advisor Mode'}
                  </button>
                </div>

                <div className="letter-thread">
                  {messages.length === 0 ? (
                    <div className="letter-msg is-assistant">
                      <div className="letter-meta">
                        {currentMbtiMeta.code} {coachMode === 'coach' ? 'COACH' : 'ADVISOR'}
                      </div>
                      {lang === 'zh'
                        ? '请写下你此刻的一个困惑，或直接点击下方任意开场提问芯片。对话默认调用 /api/docent；也可以去「05 馆藏礼物」填写仅存于内存的自有 API Key。'
                        : 'Share a tension you are working through, or pick a starter prompt below. Replies call /api/docent by default, or your memory-only BYOK key from Scene 05.'}
                    </div>
                  ) : (
                    messages.map((turn, idx) => (
                      <div
                        key={idx}
                        className={`letter-msg ${turn.role === 'user' ? 'is-user' : 'is-assistant'}`}
                      >
                        <div className="letter-meta">
                          {turn.role === 'user'
                            ? lang === 'zh'
                              ? '你'
                              : 'YOU'
                            : `${currentMbtiMeta.code} ${coachMode === 'coach' ? 'COACH' : 'ADVISOR'}`}
                        </div>
                        {turn.content}
                      </div>
                    ))
                  )}
                  {isSending && (
                    <div className="letter-msg is-assistant">
                      <div className="letter-meta">THINKING</div>
                      {lang === 'zh' ? '正在整理回应…' : 'Composing response…'}
                    </div>
                  )}
                  <div ref={threadEndRef} />
                </div>

                {sourceNotice && <div className="composer-notice">{sourceNotice}</div>}

                <div className="starter-row">
                  {starterChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      className="starter-chip"
                      onClick={() => void handleSendMessage(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <form
                  className="composer-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSendMessage();
                  }}
                >
                  <input
                    className="field-input"
                    value={draftMsg}
                    onChange={(e) => setDraftMsg(e.target.value)}
                    placeholder={
                      lang === 'zh'
                        ? '写下一句此刻的犹豫或问题…'
                        : 'Write what you are hesitating on…'
                    }
                  />
                  <button type="submit" className="btn-primary" disabled={isSending}>
                    {lang === 'zh' ? '发送 →' : 'Send →'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Scene 04: Horizontal Color-Field Strip + Full-Bleed Exhibition Room */}
      {scene === 'gallery' && (
        <section className="gallery-scene">
          {!activeGalleryFigure ? (
            <>
              <div className="gallery-strip-header">
                <div>
                  <div className="hero-eyebrow">
                    {lang === 'zh' ? 'SCENE 04 · COLOR-FIELD STRIP' : 'SCENE 04 · COLOR-FIELD STRIP'}
                  </div>
                  <h1 className="gallery-title">
                    {lang === 'zh' ? '八幅女性先驱色域长廊' : 'Eight-Plate Portrait Gallery'}
                  </h1>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn-outline" onClick={() => scrollGallery(-1)}>
                    ←
                  </button>
                  <button type="button" className="btn-outline" onClick={() => scrollGallery(1)}>
                    →
                  </button>
                </div>
              </div>

              <div className="gallery-strip" ref={stripRef}>
                {FLAGSHIP_FIGURES.map((fig, idx) => (
                  <button
                    key={fig.id}
                    type="button"
                    className={`poster-plate cf-${fig.color}`}
                    onClick={() => {
                      setActiveGalleryFigure(fig);
                      setWordmarkSeed((s) => s + 1);
                    }}
                  >
                    <PortraitImg figure={fig} />
                    <div className="monolith-top">
                      <span className="poster-index">0{idx + 1} / 08</span>
                      <span className="monolith-mbti">{fig.mbti}</span>
                    </div>
                    <div className="poster-wordmark-mini">{fig.wordmark}</div>
                    <div className="monolith-body">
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
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setActiveGalleryFigure(null)}
                >
                  ← {lang === 'zh' ? '返回长廊' : 'Gallery'}
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.18em' }}>
                    0{activeGalleryIdx + 1} / 08
                  </span>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => setWordmarkSeed((s) => s + 1)}
                  >
                    Replay ↻
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      const next =
                        FLAGSHIP_FIGURES[(activeGalleryIdx + 1) % FLAGSHIP_FIGURES.length];
                      setActiveGalleryFigure(next);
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
                  <button
                    type="button"
                    className="btn-brass"
                    onClick={() => openSalonWithFigure(activeGalleryFigure)}
                  >
                    {lang === 'zh' ? '进入她的视角对话 →' : 'Open dialogue in Scene 03 →'}
                  </button>
                </div>
              </div>

              <div className="room-chapters">
                {(lang === 'zh'
                  ? activeGalleryFigure.chaptersZh
                  : activeGalleryFigure.chaptersEn
                ).map((text, idx) => (
                  <div key={idx} className="chapter-card">
                    <div className="chapter-num">METHOD 0{idx + 1}</div>
                    <h3 className="chapter-title">
                      {lang === 'zh' ? `生命方法 · ${idx + 1}` : `Practice ${idx + 1}`}
                    </h3>
                    <p className="chapter-text">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Scene 05: Ticket Stub + Black/Gold Coach Card + Fanned Deck + Share */}
      {scene === 'gifts' && (
        <section className="gifts-scene">
          <div className="gifts-inner">
            <div className="hero-eyebrow">
              {lang === 'zh' ? 'SCENE 05 · MUSEUM PLINTH' : 'SCENE 05 · MUSEUM PLINTH'}
            </div>
            <h1 className="gallery-title">
              {lang === 'zh' ? '带走你的纪念票根与馆藏礼物' : 'Souvenir Ticket & Exit Gifts'}
            </h1>

            {/* Perforated Vintage Ticket Stub */}
            <div className="ticket-stub">
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.24em', color: 'var(--brass)' }}>
                  ADMIT ONE · WOMEN’S AWAKENING MUSEUM
                </div>
                <div style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 700, marginTop: 4 }}>
                  {lang === 'zh' ? '女性觉醒博物馆 · 复古观展票根' : 'Women’s Awakening Museum · Keepsake Ticket'}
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
                    <div className="ticket-meta-val">{exploredQuestion}</div>
                  </div>
                </div>
              </div>

              <div className="ticket-divider">
                <svg width="56" height="56" viewBox="0 0 60 60" aria-label="Museum seal">
                  <rect x="4" y="4" width="52" height="52" fill="none" stroke="#c82820" strokeWidth="2.5" />
                  <text x="30" y="27" textAnchor="middle" fill="#c82820" fontSize="13" fontWeight="700">
                    觉醒
                  </text>
                  <text x="30" y="44" textAnchor="middle" fill="#c82820" fontSize="12" fontWeight="700">
                    藏印
                  </text>
                </svg>

                <svg width="36" height="72" viewBox="0 0 36 72" aria-label="Ticket barcode">
                  {[0, 4, 7, 12, 15, 20, 24, 27, 32].map((y, i) => (
                    <rect
                      key={y}
                      x="0"
                      y={y * 2}
                      width="36"
                      height={i % 2 === 0 ? 3 : 2}
                      fill="#23201d"
                    />
                  ))}
                </svg>
              </div>
            </div>

            <div className="gifts-grid">
              {/* Gift 1: Export SKILL.md */}
              <div className="gift-card is-dark">
                <div className="gift-tag">
                  {lang === 'zh' ? '方式一 · 打包带走 SKILL.md' : 'OPTION 1 · EXPORT SKILL.MD'}
                </div>
                <h2 className="gift-title">
                  {currentMbtiMeta.code} Coach · {getSkillFilename(currentMbtiMeta.code)}
                </h2>
                <pre className="skill-preview">{skillPreviewText}</pre>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button type="button" className="btn-brass" onClick={() => void handleCopySkill()}>
                    {lang === 'zh' ? '复制 Skill Prompt' : 'Copy Skill Prompt'}
                  </button>
                  <button type="button" className="btn-outline" onClick={handleDownloadSkill}>
                    {lang === 'zh' ? '下载 .md' : 'Download .md'}
                  </button>
                </div>
                {skillFeedback && (
                  <div style={{ fontSize: 12, color: '#f0cf87' }}>{skillFeedback}</div>
                )}
              </div>

              {/* Gift 2: Memory-only BYOK */}
              <div className="gift-card">
                <div className="gift-tag">
                  {lang === 'zh' ? '方式二 · 自带 API Key（不记录）' : 'OPTION 2 · MEMORY-ONLY BYOK'}
                </div>
                <h2 className="gift-title">
                  {lang === 'zh' ? '临时接入你的模型密钥' : 'Use Your Own Key (RAM Only)'}
                </h2>
                <div className="privacy-seal">
                  {lang === 'zh'
                    ? '隐私承诺：Key 仅存于当前页面内存变量中，不上传我们的服务器、不写入 localStorage / sessionStorage，刷新即清空。'
                    : 'Privacy seal: Your key lives strictly in JS memory—never written to localStorage, sessionStorage, or our servers.'}
                </div>

                <form onSubmit={handleSaveByok} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <label className="field-label" htmlFor="byok-provider">
                      {lang === 'zh' ? '服务商' : 'Provider'}
                    </label>
                    <select
                      id="byok-provider"
                      className="field-select"
                      value={byokProvider}
                      onChange={(e) => setByokProvider(e.target.value as ByokProvider)}
                    >
                      <option value="gemini">Google Gemini REST API</option>
                      <option value="openai">OpenAI Compatible (/chat/completions)</option>
                    </select>
                  </div>

                  <div>
                    <label className="field-label" htmlFor="byok-key">
                      API Key
                    </label>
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
                      <label className="field-label" htmlFor="byok-endpoint">
                        Base URL
                      </label>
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
                    <label className="field-label" htmlFor="byok-model">
                      Model ({lang === 'zh' ? '可选' : 'Optional'})
                    </label>
                    <input
                      id="byok-model"
                      className="field-input"
                      value={byokModelInput}
                      onChange={(e) => setByokModelInput(e.target.value)}
                      placeholder={byokProvider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'}
                    />
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                    <button type="submit" className="btn-primary">
                      {lang === 'zh' ? '仅本次启用' : 'Arm for session'}
                    </button>
                    <button type="button" className="btn-outline" onClick={handleClearByok}>
                      {lang === 'zh' ? '立即清除 Key' : 'Clear key'}
                    </button>
                  </div>
                </form>

                <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
                  {byokStatus.armed
                    ? lang === 'zh'
                      ? `当前状态：已启用 ${byokStatus.provider} (${byokStatus.model})`
                      : `Armed: ${byokStatus.provider} (${byokStatus.model})`
                    : lang === 'zh'
                    ? '当前状态：未填入 Key（使用默认 /api/docent）'
                    : 'Status: No key armed (default /api/docent)'}
                </div>
              </div>

              {/* Gift 3: Fanned Layered Daily Card Deck */}
              <div className="gift-card">
                <div className="gift-tag">
                  {lang === 'zh' ? '礼物三 · 扇形觉醒卡册' : 'GIFT 3 · FANNED CARD DECK'}
                </div>
                <h2 className="gift-title">
                  {lang === 'zh'
                    ? `预览 ${dailyIndex + 1} / ${DAILY_CARDS.length} 张`
                    : `Preview ${dailyIndex + 1} / ${DAILY_CARDS.length}`}
                </h2>

                <div className="fanned-stage">
                  <div className="fanned-card layer-back-2" aria-hidden="true">
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{prevDailyCard.mbti}</div>
                  </div>
                  <div className="fanned-card layer-back-1" aria-hidden="true">
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{nextDailyCard.mbti}</div>
                  </div>
                  <div className="fanned-card layer-front">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--brass)', letterSpacing: '0.1em' }}>
                        {activeDailyCard.mbti} · {lang === 'zh' ? activeDailyCard.figureZh : activeDailyCard.figureEn}
                      </span>
                      <span className="checkin-stamp">
                        {lang === 'zh' ? '已签到' : 'STAMPED'}
                      </span>
                    </div>
                    <p style={{ margin: '10px 0', fontFamily: 'var(--serif)', fontSize: 16.5, lineHeight: 1.55 }}>
                      {lang === 'zh' ? activeDailyCard.promptZh : activeDailyCard.promptEn}
                    </p>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                      {lang === 'zh'
                        ? '完整 365 张卡库位于 dailyCards-365.ts'
                        : 'Full 365-card archive in dailyCards-365.ts'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() =>
                      setDailyIndex((prev) => (prev - 1 + DAILY_CARDS.length) % DAILY_CARDS.length)
                    }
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

            {/* One-Click Share Invitation Card */}
            <div className="share-strip">
              <div>
                <div className="gift-tag">
                  {lang === 'zh' ? '一键分享观展邀请' : 'SHARE EXHIBITION INVITE'}
                </div>
                <div style={{ fontFamily: 'var(--serif)', fontSize: 18, marginTop: 4 }}>
                  {lang === 'zh'
                    ? `邀请朋友一起领取属于她的 ${currentMbtiMeta.code} 观展票根与 Coach 卡片`
                    : `Invite a friend to mint her own ${currentMbtiMeta.code} ticket & Coach card`}
                </div>
              </div>
              <button type="button" className="btn-brass" onClick={() => void handleCopyShareInvite()}>
                {shareCopied
                  ? lang === 'zh'
                    ? '✓ 已复制邀请文案'
                    : '✓ Invite copied'
                  : lang === 'zh'
                  ? '复制观展邀请文案 ↗'
                  : 'Copy invite text ↗'}
              </button>
            </div>
          </div>
        </section>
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
                ? '完成后将自动签发你的纪念票根，并匹配最适合对话的女性先驱与 {MBTI} Coach。'
                : 'Finish to mint your souvenir ticket and match your MBTI Coach lens.'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="quiz-option"
                onClick={() => handleQuizAnswer(QUIZ_ROUNDS[quizStep].letterA)}
              >
                {lang === 'zh' ? QUIZ_ROUNDS[quizStep].aZh : QUIZ_ROUNDS[quizStep].aEn}
              </button>
              <button
                type="button"
                className="quiz-option"
                onClick={() => handleQuizAnswer(QUIZ_ROUNDS[quizStep].letterB)}
              >
                {lang === 'zh' ? QUIZ_ROUNDS[quizStep].bZh : QUIZ_ROUNDS[quizStep].bEn}
              </button>
            </div>
            <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {lang === 'zh' ? '也可直接去对话沙龙切换 16 型' : 'Or pick any of the 16 types in Salon'}
              </span>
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
            <h2 className="modal-title">
              {lang === 'zh' ? '投下我的困惑' : 'Drop a question'}
            </h2>
            <p className="modal-desc">
              {lang === 'zh'
                ? '相似问题会自动合并计数（+1）；全新问题会落入墙面，并生成并入仓库的 GitHub Issue 链接。'
                : 'Similar questions merge automatically (+1). Brand-new questions drop onto the wall with a GitHub Issue link to merge into the repo.'}
            </p>
            <form onSubmit={handleAskSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="field-label" htmlFor="ask-stage">
                  {lang === 'zh' ? '所处阶段' : 'Life Stage'}
                </label>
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
                <label className="field-label" htmlFor="ask-text">
                  {lang === 'zh' ? '你的困惑' : 'Your question'}
                </label>
                <textarea
                  id="ask-text"
                  className="field-textarea"
                  value={askText}
                  onChange={(e) => setAskText(e.target.value)}
                  placeholder={
                    lang === 'zh'
                      ? '例如：三十岁想换行业，但担心沉没成本太大…'
                      : 'e.g., I want to switch fields in my 30s but fear sunk costs…'
                  }
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn-outline" onClick={() => setShowAskModal(false)}>
                  {lang === 'zh' ? '取消' : 'Cancel'}
                </button>
                <button type="submit" className="btn-primary">
                  {lang === 'zh' ? '投下并匹配' : 'Drop & Match'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
