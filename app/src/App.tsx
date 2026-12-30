import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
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
  fieldZh: string;
  fieldEn: string;
  bioZh: string;
  bioEn: string;
  monogram: string;
  color: QuestionColor;
  featured?: boolean;
}

interface MbtiMeta {
  code: string;
  archetypeZh: string;
  archetypeEn: string;
  blindSpotZh: string;
  blindSpotEn: string;
}

const VERIFIED_FIGURES: FigureProfile[] = [
  {
    id: 'marie-curie',
    nameZh: '玛丽·居里',
    nameEn: 'Marie Curie',
    mbti: 'INTJ',
    era: '1867–1934',
    fieldZh: '物理与化学科学家',
    fieldEn: 'Physicist & Chemist',
    bioZh: '首位获得诺贝尔奖的女性，也是唯一在两个不同科学领域获奖的科学家。',
    bioEn: 'First woman to win a Nobel Prize, and the only scientist honored in two distinct scientific fields.',
    monogram: '居',
    color: 'cobalt',
    featured: true,
  },
  {
    id: 'virginia-woolf',
    nameZh: '弗吉尼亚·伍尔夫',
    nameEn: 'Virginia Woolf',
    mbti: 'INFP',
    era: '1882–1941',
    fieldZh: '现代主义作家与文学评论家',
    fieldEn: 'Modernist Writer & Critic',
    bioZh: '以意识流写作及《一间自己的房间》对女性写作独立空间的讨论闻名。',
    bioEn: 'Renowned for modernist prose and examining women’s need for independent space and income to create.',
    monogram: '伍',
    color: 'vermilion',
    featured: true,
  },
  {
    id: 'tu-youyou',
    nameZh: '屠呦呦',
    nameEn: 'Tu Youyou',
    mbti: 'ISTJ',
    era: '1930–',
    fieldZh: '药学家',
    fieldEn: 'Pharmaceutical Chemist',
    bioZh: '因发现青蒿素并显著降低疟疾死亡率获得诺贝尔生理学或医学奖。',
    bioEn: 'Awarded the Nobel Prize in Physiology or Medicine for discovering artemisinin against malaria.',
    monogram: '屠',
    color: 'emerald',
    featured: true,
  },
  {
    id: 'ada-lovelace',
    nameZh: '阿达·洛芙莱斯',
    nameEn: 'Ada Lovelace',
    mbti: 'ENTP',
    era: '1815–1852',
    fieldZh: '数学家与计算先驱',
    fieldEn: 'Mathematician & Computing Pioneer',
    bioZh: '为巴贝奇分析机编写了被公认为最早的计算机算法说明。',
    bioEn: 'Authored what is widely recognized as the first algorithm intended for a computing machine.',
    monogram: '达',
    color: 'charcoal',
    featured: true,
  },
  {
    id: 'toni-morrison',
    nameZh: '托妮·莫里森',
    nameEn: 'Toni Morrison',
    mbti: 'INFJ',
    era: '1931–2019',
    fieldZh: '小说家与编辑',
    fieldEn: 'Novelist & Editor',
    bioZh: '首位获得诺贝尔文学奖的非裔美国女性，以厚重的历史叙事见长。',
    bioEn: 'First Black woman to win the Nobel Prize in Literature, celebrated for lyrical historical fiction.',
    monogram: '莫',
    color: 'plum',
    featured: true,
  },
  {
    id: 'jane-goodall',
    nameZh: '珍·古道尔',
    nameEn: 'Jane Goodall',
    mbti: 'INFJ',
    era: '1934–',
    fieldZh: '灵长类学家与环保倡导者',
    fieldEn: 'Primatologist & Conservationist',
    bioZh: '通过长期野外观察革新了人类对黑猩猩工具使用与社会行为的认识。',
    bioEn: 'Transformed scientific understanding of chimpanzee tool use and social bonds through patient fieldwork.',
    monogram: '珍',
    color: 'amber',
    featured: true,
  },
  {
    id: 'grace-hopper',
    nameZh: '格蕾丝·霍珀',
    nameEn: 'Grace Hopper',
    mbti: 'ENTJ',
    era: '1906–1992',
    fieldZh: '计算机科学家',
    fieldEn: 'Computer Scientist',
    bioZh: '推动早期编译器开发并深刻影响 COBOL 等高级编程语言的诞生。',
    bioEn: 'Pioneered early compiler technology and helped shape machine-independent programming languages.',
    monogram: '霍',
    color: 'slate',
    featured: true,
  },
  {
    id: 'wang-zhenyi',
    nameZh: '王贞仪',
    nameEn: 'Wang Zhenyi',
    mbti: 'INTJ',
    era: '1768–1797',
    fieldZh: '清代天文学家与数学家',
    fieldEn: 'Astronomer & Mathematician',
    bioZh: '突破礼教限制自学天文与算学，以实验方法清晰解释月食成因。',
    bioEn: 'Self-taught astronomer and mathematician who modeled and explained lunar eclipses clearly.',
    monogram: '王',
    color: 'linen',
    featured: true,
  },
  {
    id: 'jane-austen',
    nameZh: '简·奥斯汀',
    nameEn: 'Jane Austen',
    mbti: 'INFP',
    era: '1775–1817',
    fieldZh: '小说家',
    fieldEn: 'Novelist',
    bioZh: '以敏锐的讽刺笔触刻画社会阶层、婚姻选择与女性的清醒判断。',
    bioEn: 'Known for sharp social observation on marriage, class, and women’s independent judgment.',
    monogram: '简',
    color: 'cobalt',
  },
  {
    id: 'frida-kahlo',
    nameZh: '弗里达·卡罗',
    nameEn: 'Frida Kahlo',
    mbti: 'ISFP',
    era: '1907–1954',
    fieldZh: '画家',
    fieldEn: 'Painter',
    bioZh: '通过高对比度的自画像直面身体创伤、身份与生命张力。',
    bioEn: 'Explored bodily pain, identity, and resilience through vivid self-portraiture.',
    monogram: '弗',
    color: 'vermilion',
  },
  {
    id: 'simone-de-beauvoir',
    nameZh: '西蒙娜·德·波伏娃',
    nameEn: 'Simone de Beauvoir',
    mbti: 'INFJ',
    era: '1908–1986',
    fieldZh: '哲学家与作家',
    fieldEn: 'Philosopher & Writer',
    bioZh: '《第二性》奠定了现代女性主义哲学关于主体性与自由的讨论基础。',
    bioEn: 'Her landmark study The Second Sex shaped modern philosophy on subjectivity and freedom.',
    monogram: '波',
    color: 'plum',
  },
  {
    id: 'ruth-bader-ginsburg',
    nameZh: '鲁斯·巴德·金斯伯格',
    nameEn: 'Ruth Bader Ginsburg',
    mbti: 'INTJ',
    era: '1933–2020',
    fieldZh: '法学家与大法官',
    fieldEn: 'Jurist & Supreme Court Justice',
    bioZh: '长期推动性别平等判例演进，成为美国最高法院历史上的标志性人物。',
    bioEn: 'Built landmark legal precedents advancing gender equality before and on the US Supreme Court.',
    monogram: '金',
    color: 'charcoal',
  },
  {
    id: 'rebecca-solnit',
    nameZh: '丽贝卡·索尔尼特',
    nameEn: 'Rebecca Solnit',
    mbti: 'INFJ',
    era: '1961–',
    fieldZh: '作家与历史学者',
    fieldEn: 'Writer & Historian',
    bioZh: '长期书写记忆、行走、希望与公共话语权。',
    bioEn: 'Essays and histories exploring memory, walking, hope, and who gets heard in public life.',
    monogram: '丽',
    color: 'slate',
  },
  {
    id: 'katherine-johnson',
    nameZh: '凯瑟琳·约翰逊',
    nameEn: 'Katherine Johnson',
    mbti: 'ISTJ',
    era: '1918–2020',
    fieldZh: '数学家',
    fieldEn: 'Mathematician',
    bioZh: '在 NASA 早期载人航天任务中完成关键轨道计算。',
    bioEn: 'Calculated critical orbital trajectories for early NASA crewed spaceflights.',
    monogram: '凯',
    color: 'cobalt',
  },
  {
    id: 'georgia-okeeffe',
    nameZh: '乔治亚·欧姬芙',
    nameEn: 'Georgia O’Keeffe',
    mbti: 'ISFP',
    era: '1887–1986',
    fieldZh: '现代主义画家',
    fieldEn: 'Modernist Painter',
    bioZh: '以极简的花卉与荒漠构图探索形式与内在秩序。',
    bioEn: 'Painted distilled florals and desert landscapes grounded in quiet visual clarity.',
    monogram: '欧',
    color: 'amber',
  },
  {
    id: 'maya-angelou',
    nameZh: '玛雅·安吉罗',
    nameEn: 'Maya Angelou',
    mbti: 'ENFJ',
    era: '1928–2014',
    fieldZh: '诗人与回忆录作家',
    fieldEn: 'Poet & Memoirist',
    bioZh: '以坦诚的自传体书写与诗歌鼓励无数人重建声音与尊严。',
    bioEn: 'Celebrated for candid memoirs and poetry that centered voice, dignity, and resilience.',
    monogram: '安',
    color: 'emerald',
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

const PILL_ROTATIONS = [-4, 2, -2, 3, -5, 1, -3, 4];

const DAILY_CARDS = [
  {
    id: 'c1',
    mbti: 'INTJ',
    figureZh: '玛丽·居里',
    figureEn: 'Marie Curie',
    promptZh: '今天只区分一件事：哪一个担心是「真实的数据」，哪一个只是「还没发生的想象」？',
    promptEn: 'Separate one worry today: what is real data, and what is merely an unhappened scenario?',
  },
  {
    id: 'c2',
    mbti: 'INFP',
    figureZh: '弗吉尼亚·伍尔夫',
    figureEn: 'Virginia Woolf',
    promptZh: '为自己留出 45 分钟不被打扰的空间：不为了取悦谁，只为了听见你自己的句子。',
    promptEn: 'Guard 45 uninterrupted minutes today—not to please anyone, only to hear your own sentence.',
  },
  {
    id: 'c3',
    mbti: 'ISTJ',
    figureZh: '屠呦呦',
    figureEn: 'Tu Youyou',
    promptZh: '把你正在犹豫的大决定拆成一个本周就能验证的小实验。',
    promptEn: 'Break one intimidating decision into a tiny experiment you can test this week.',
  },
  {
    id: 'c4',
    mbti: 'INFJ',
    figureZh: '珍·古道尔',
    figureEn: 'Jane Goodall',
    promptZh: '如果把「讨好别人」的精力抽回 20%，你最想把它投向哪一件长期的事？',
    promptEn: 'If you reclaimed 20% of the energy spent accommodating others, what long-term craft would receive it?',
  },
  {
    id: 'c5',
    mbti: 'ENTJ',
    figureZh: '格蕾丝·霍珀',
    figureEn: 'Grace Hopper',
    promptZh: '写下一句你最近常说「我们一直都是这么做的」的事，问自己它现在还成立吗？',
    promptEn: 'Write down one habit justified by "we have always done it this way"—does it still serve you?',
  },
];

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
    // Ignore storage errors (e.g., private browsing / SecurityError).
  }
}

function pickRandomThree(items: FigureProfile[], excludeIds: string[] = []): FigureProfile[] {
  const pool = items.filter((f) => !excludeIds.includes(f.id));
  const source = pool.length >= 3 ? pool : items;
  const shuffled = [...source].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}

function buildFallbackReply(
  mode: CoachMode,
  lang: Lang,
  mbtiMeta: MbtiMeta,
  figure: FigureProfile | undefined,
  userMessage: string
): string {
  const figName = figure ? (lang === 'zh' ? figure.nameZh : figure.nameEn) : mbtiMeta.code;
  const figBio = figure ? (lang === 'zh' ? figure.bioZh : figure.bioEn) : '';

  if (mode === 'coach') {
    if (lang === 'zh') {
      return [
        `你提到「${userMessage.slice(0, 40)}${userMessage.length > 40 ? '…' : ''}」，这种犹豫其实很值得被认真对待。`,
        `从 ${mbtiMeta.code}（${mbtiMeta.archetypeZh}）的视角看，此刻值得留意一个常见盲区：${mbtiMeta.blindSpotZh}`,
        figBio ? `参考 ${figName} 的经历（${figBio}），她并非先消除所有不确定才行动，而是在约束里持续推进自己的核心问题。` : '',
        '如果把这件事缩小成一个「这周就能验证、且可撤回」的小动作，你最愿意先试哪一步？',
      ]
        .filter(Boolean)
        .join('\n\n');
    }
    return [
      `What you shared ("${userMessage.slice(0, 48)}${userMessage.length > 48 ? '…' : ''}") deserves calm attention.`,
      `Through the ${mbtiMeta.code} (${mbtiMeta.archetypeEn}) lens, watch for this blind spot: ${mbtiMeta.blindSpotEn}`,
      figBio ? `In the gallery context for ${figName}: ${figBio}` : '',
      'If you shrank this into one reversible test you could run this week, what would your smallest honest step be?',
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  if (lang === 'zh') {
    return [
      `基于 ${mbtiMeta.code} 顾问模式，先给你 3 条低摩擦的起步建议：`,
      `1. **拆解约束**：写下目前让你卡住的 1 个硬条件和 2 个其实可以协商的假设。`,
      `2. **48 小时验证**：${figName ? `借镜 ${figName} 聚焦核心问题的做法，` : ''}选一件最小可交付动作先完成一次真实反馈。`,
      `3. **保留退路**：把「必须一次选对」改成「设定两周后的复盘点」，到期再决定继续或调整。`,
    ].join('\n');
  }

  return [
    `Three low-friction steps in ${mbtiMeta.code} Advisor mode:`,
    '1. **Separate constraints**: list one hard constraint and two assumptions that may be negotiable.',
    '2. **Run a 48-hour test**: pick one small concrete action that generates real feedback quickly.',
    '3. **Schedule a review**: replace "decide forever" with a two-week checkpoint to keep or adjust.',
  ].join('\n');
}

export default function App() {
  const [scene, setScene] = useState<SceneId>('hero');
  const [lang, setLang] = useState<Lang>('zh');

  // Scene 01: random 3 monoliths
  const [heroFigures, setHeroFigures] = useState<FigureProfile[]>(() =>
    pickRandomThree(VERIFIED_FIGURES.filter((f) => f.featured))
  );

  // Scene 02: 24 curated + optional user submitted questions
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

  // Scene 03: editorial MBTI salon
  const [selectedMbti, setSelectedMbti] = useState<string>('INTJ');
  const [selectedFigureId, setSelectedFigureId] = useState<string>('marie-curie');
  const [coachMode, setCoachMode] = useState<CoachMode>('coach');
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [draftMsg, setDraftMsg] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sourceNotice, setSourceNotice] = useState<string>('');
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Scene 04: gallery room inspection
  const [activeGalleryFigure, setActiveGalleryFigure] = useState<FigureProfile | null>(null);

  // Scene 05: Skill export + memory-only BYOK + daily card
  const [byokStatus, setByokStatus] = useState<ByokStatus>(() => getByokStatus());
  const [byokProvider, setByokProvider] = useState<ByokProvider>('gemini');
  const [byokKeyInput, setByokKeyInput] = useState('');
  const [byokEndpointInput, setByokEndpointInput] = useState('');
  const [byokModelInput, setByokModelInput] = useState('');
  const [skillFeedback, setSkillFeedback] = useState('');
  const [dailyIndex, setDailyIndex] = useState(0);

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

  const galleryPlates = useMemo(
    () => VERIFIED_FIGURES.filter((f) => f.featured),
    []
  );

  const currentMbtiMeta = useMemo(
    () => MBTI_LIST.find((m) => m.code === selectedMbti) || MBTI_LIST[0],
    [selectedMbti]
  );

  const currentFigure = useMemo(
    () => VERIFIED_FIGURES.find((f) => f.id === selectedFigureId) || VERIFIED_FIGURES[0],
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

  // Auto-spotlight one random capsule after the staggered drop settles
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

  function openSalonWithQuestion(q: CuratedQuestion) {
    const matchedFig = VERIFIED_FIGURES.find((f) => f.id === q.roleModelId) || VERIFIED_FIGURES[0];
    setSelectedFigureId(matchedFig.id);
    setSelectedMbti(q.mbtiAngles[0] || matchedFig.mbti);
    const introPrompt = lang === 'zh' ? q.zh : q.en;
    const openingHook = lang === 'zh' ? q.coachHookZh : q.coachHookEn;
    setMessages([
      {
        role: 'assistant',
        content:
          lang === 'zh'
            ? `你从共鸣墙带来了这个问题：\n「${introPrompt}」\n\n我们先用一句话打开局面：${openingHook}`
            : `You brought this question from the Resonance Wall:\n"${introPrompt}"\n\nOne opening lens: ${openingHook}`,
      },
    ]);
    setSourceNotice('');
    setScene('salon');
  }

  function openSalonWithFigure(fig: FigureProfile) {
    setSelectedFigureId(fig.id);
    setSelectedMbti(fig.mbti);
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
    const pick = others[Math.floor(Math.random() * others.length)];
    setSpotlightId(pick.id);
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
      const issueUrl = buildQuestionIssueUrl(cleaned, askStage, lang);
      setWallToast({
        text:
          lang === 'zh'
            ? `新问题已落入共鸣墙！点击右侧可将它提交为 GitHub Issue 并入馆藏代码。`
            : `Your new question dropped onto the wall! Submit it via GitHub Issue to merge into the repo.`,
        issueUrl,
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
          : '/api/docent is awaiting GEMINI_API_KEY; showing a grounded local reflection (add your own key in Exit Gifts).'
      );
    } finally {
      setIsSending(false);
    }
  }

  function handleSaveByok(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const status = setByokKey({
      provider: byokProvider,
      apiKey: byokKeyInput,
      endpoint: byokProvider === 'openai' ? byokEndpointInput : undefined,
      model: byokModelInput || undefined,
    });
    setByokStatus(status);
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
        ? '复制失败，请使用下方下载按钮。'
        : 'Copy failed—please use Download below.'
    );
  }

  function handleDownloadSkill() {
    const filename = downloadSkillMarkdown(skillInput);
    setSkillFeedback(
      lang === 'zh' ? `已开始下载 ${filename}` : `Downloading ${filename}`
    );
  }

  const starterChips =
    lang === 'zh'
      ? ['我卡在要不要换方向上', '总是难以拒绝别人的期待', '帮我拆解一个本周小实验']
      : ['I feel stuck deciding whether to pivot', 'I struggle to say no to expectations', 'Help me design one small test this week'];

  const activeDailyCard = DAILY_CARDS[dailyIndex % DAILY_CARDS.length];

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

      {/* Scene 01: Full-viewport random-3 monolith hero */}
      {scene === 'hero' && (
        <section className="hero-scene">
          <div className="hero-header">
            <div>
              <div className="hero-eyebrow">
                {lang === 'zh' ? 'WOMEN’S AWAKENING MUSEUM · V2 PREVIEW' : 'WOMEN’S AWAKENING MUSEUM · V2 PREVIEW'}
              </div>
              <h1 className="hero-title">
                {lang === 'zh' ? '在真实先驱的目光里，重新定位自己' : 'Find your footing through real pioneers'}
              </h1>
              <p className="hero-subtitle">
                {lang === 'zh'
                  ? '每一次进馆随机遇见三位女性先驱。穿过 24 枚双语共鸣墙、MBTI 书信式对话沙龙与 8 幅色域展墙，带走属于你的 Coach SKILL.md。'
                  : 'Meet three verified women pioneers on every visit. Walk through a 24-pill Resonance Wall, an editorial MBTI salon, an 8-plate gallery, and take home your own Coach SKILL.md.'}
              </p>
            </div>

            <div className="hero-actions">
              <button
                type="button"
                className="btn-outline"
                onClick={() =>
                  setHeroFigures((prev) =>
                    pickRandomThree(
                      VERIFIED_FIGURES.filter((f) => f.featured),
                      prev.map((p) => p.id)
                    )
                  )
                }
              >
                ↻ {lang === 'zh' ? '换一组' : 'Shuffle'}
              </button>
              <button type="button" className="btn-primary" onClick={() => setScene('wall')}>
                {lang === 'zh' ? '步入共鸣墙 →' : 'Enter Resonance Wall →'}
              </button>
            </div>
          </div>

          <div className="monolith-grid">
            {heroFigures.map((fig) => (
              <button
                key={fig.id}
                type="button"
                className={`monolith-card cf-${fig.color}`}
                onClick={() => openSalonWithFigure(fig)}
              >
                <span className="monolith-watermark" aria-hidden="true">
                  {fig.monogram}
                </span>
                <div className="monolith-top">
                  <span>{fig.era}</span>
                  <span className="monolith-mbti">{fig.mbti}</span>
                </div>
                <div className="monolith-body">
                  <h2 className="monolith-name">{lang === 'zh' ? fig.nameZh : fig.nameEn}</h2>
                  <div className="monolith-en">{lang === 'zh' ? fig.nameEn : fig.nameZh}</div>
                  <p className="monolith-note">{lang === 'zh' ? fig.bioZh : fig.bioEn}</p>
                  <span className="monolith-cta">
                    {lang === 'zh' ? '开启她的视角对话 ↗' : 'Open conversation lens ↗'}
                  </span>
                </div>
              </button>
            ))}
          </div>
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
                    } as React.CSSProperties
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

      {/* Scene 03: Editorial MBTI Salon */}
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
                    onClick={() => setSelectedMbti(m.code)}
                  >
                    {m.code}
                  </button>
                ))}
              </div>
            </div>

            <div className="salon-grid">
              <aside className="medallion-card">
                <div className={`medallion-badge cf-${currentFigure.color}`}>
                  {currentFigure.monogram}
                </div>
                <div style={{ fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 700 }}>
                  {lang === 'zh' ? currentFigure.nameZh : currentFigure.nameEn}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                  {currentFigure.era} · {currentFigure.mbti}
                </div>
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
                  {galleryPlates.slice(0, 4).map((fig) => (
                    <button
                      key={fig.id}
                      type="button"
                      className={`figure-switch-btn ${fig.id === currentFigure.id ? 'is-active' : ''}`}
                      onClick={() => setSelectedFigureId(fig.id)}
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
                        : 'Share a tension you are working through, or pick one of the starter prompts below. Replies call /api/docent by default, or your memory-only BYOK key from Scene 05.'}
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

      {/* Scene 04: 8-Plate Color-Field Gallery */}
      {scene === 'gallery' && (
        <section className="gallery-scene">
          <div className="gallery-header">
            <div className="hero-eyebrow">
              {lang === 'zh' ? 'SCENE 04 · COLOR-FIELD GALLERY' : 'SCENE 04 · COLOR-FIELD GALLERY'}
            </div>
            <h1 className="gallery-title">
              {lang === 'zh' ? '八幅女性先驱色域展墙' : 'Eight-Plate Pioneer Gallery'}
            </h1>
          </div>

          {activeGalleryFigure ? (
            <div className={`plate-room cf-${activeGalleryFigure.color}`}>
              <span className="monolith-watermark" aria-hidden="true">
                {activeGalleryFigure.monogram}
              </span>
              <div className="monolith-top">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setActiveGalleryFigure(null)}
                >
                  ← {lang === 'zh' ? '返回长廊' : 'Back to gallery'}
                </button>
                <span className="monolith-mbti">{activeGalleryFigure.mbti}</span>
              </div>
              <div style={{ position: 'relative', zIndex: 1, maxWidth: 680 }}>
                <div style={{ fontSize: 13, opacity: 0.85, marginBottom: 8 }}>
                  {activeGalleryFigure.era} ·{' '}
                  {lang === 'zh' ? activeGalleryFigure.fieldZh : activeGalleryFigure.fieldEn}
                </div>
                <h2 style={{ margin: 0, fontFamily: 'var(--serif)', fontSize: 'clamp(34px, 5vw, 56px)' }}>
                  {lang === 'zh' ? activeGalleryFigure.nameZh : activeGalleryFigure.nameEn}
                </h2>
                <p style={{ fontSize: 17, lineHeight: 1.75, margin: '18px 0 28px' }}>
                  {lang === 'zh' ? activeGalleryFigure.bioZh : activeGalleryFigure.bioEn}
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => openSalonWithFigure(activeGalleryFigure)}
                >
                  {lang === 'zh' ? '进入她的视角对话 →' : 'Start dialogue from this lens →'}
                </button>
              </div>
            </div>
          ) : (
            <div className="gallery-grid">
              {galleryPlates.map((fig) => (
                <button
                  key={fig.id}
                  type="button"
                  className={`plate-card cf-${fig.color}`}
                  onClick={() => setActiveGalleryFigure(fig)}
                >
                  <span className="monolith-watermark" style={{ fontSize: 120 }} aria-hidden="true">
                    {fig.monogram}
                  </span>
                  <div className="monolith-top">
                    <span>{fig.era}</span>
                    <span className="monolith-mbti">{fig.mbti}</span>
                  </div>
                  <div className="monolith-body">
                    <div style={{ fontFamily: 'var(--serif)', fontSize: 24, fontWeight: 700 }}>
                      {lang === 'zh' ? fig.nameZh : fig.nameEn}
                    </div>
                    <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 4 }}>
                      {lang === 'zh' ? fig.fieldZh : fig.fieldEn}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Scene 05: Three Tactile Gifts */}
      {scene === 'gifts' && (
        <section className="gifts-scene">
          <div className="gifts-inner">
            <div className="hero-eyebrow">
              {lang === 'zh' ? 'SCENE 05 · EXIT GIFTS' : 'SCENE 05 · EXIT GIFTS'}
            </div>
            <h1 className="gallery-title">
              {lang === 'zh' ? '带走你的三件馆藏礼物' : 'Three Tactile Exit Gifts'}
            </h1>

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
                    : 'Privacy seal: Your key lives strictly in JS memory—never written to localStorage, sessionStorage, or our servers. Refreshing wipes it.'}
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
                      {lang === 'zh' ? '仅本次启用' : 'Arm for this session'}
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
                    : 'Status: No key armed (using default /api/docent)'}
                </div>
              </div>

              {/* Gift 3: Daily Reflection Card */}
              <div className="gift-card">
                <div className="gift-tag">
                  {lang === 'zh' ? '礼物三 · 今日觉醒卡' : 'GIFT 3 · DAILY CARD'}
                </div>
                <h2 className="gift-title">
                  {lang === 'zh'
                    ? `第 ${dailyIndex + 1} / ${DAILY_CARDS.length} 张`
                    : `Card ${dailyIndex + 1} / ${DAILY_CARDS.length}`}
                </h2>
                <div className="daily-card-face">
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brass)', letterSpacing: '0.12em' }}>
                    {activeDailyCard.mbti} ·{' '}
                    {lang === 'zh' ? activeDailyCard.figureZh : activeDailyCard.figureEn}
                  </div>
                  <p className="daily-card-prompt">
                    {lang === 'zh' ? activeDailyCard.promptZh : activeDailyCard.promptEn}
                  </p>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    {lang === 'zh' ? '带着这一问回到生活里。' : 'Take this question back into your day.'}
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
                    {lang === 'zh' ? '下一张' : 'Next'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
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
