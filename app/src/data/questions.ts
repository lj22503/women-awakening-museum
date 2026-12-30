export type LifeStage = '20s' | '30s' | '40s' | '50+';

export type QuestionColor =
  | 'charcoal'
  | 'cobalt'
  | 'vermilion'
  | 'emerald'
  | 'plum'
  | 'amber'
  | 'slate'
  | 'linen';

export interface CuratedQuestion {
  id: string;
  stage: LifeStage;
  zh: string;
  en: string;
  pillZh: string;
  pillEn: string;
  resonanceCount: number;
  roleModelId: string;
  roleModelNameZh: string;
  roleModelNameEn: string;
  coachHookZh: string;
  coachHookEn: string;
  mbtiAngles: string[];
  color: QuestionColor;
  tags: string[];
}

export interface SimilarityMatch {
  question: CuratedQuestion;
  score: number;
}

const GITHUB_REPO = 'lj22503/women-awakening-museum';

export const CURATED_QUESTIONS: CuratedQuestion[] = [
  // 20s (6)
  {
    id: 'q-20s-1',
    stage: '20s',
    pillZh: '总怕选错第一份工作',
    pillEn: 'Afraid of picking the wrong first job',
    zh: '二十出头，总觉得第一份工作会决定一辈子，怕选错路不敢迈步怎么办？',
    en: 'In my early 20s, I fear my first job will lock in my whole life. How do I stop freezing and move?',
    resonanceCount: 214,
    roleModelId: 'jane-austen',
    roleModelNameZh: '简·奥斯汀',
    roleModelNameEn: 'Jane Austen',
    coachHookZh: '先区分「不可逆的决定」和「可修正的实验」。',
    coachHookEn: 'Separate irreversible bets from reversible experiments.',
    mbtiAngles: ['INFP', 'INFJ', 'ISFJ', 'INTJ'],
    color: 'cobalt',
    tags: ['career', 'decision', '20s', '工作', '选择'],
  },
  {
    id: 'q-20s-2',
    stage: '20s',
    pillZh: '不敢拒绝别人的期待',
    pillEn: 'Hard to say no to expectations',
    zh: '总是下意识满足父母、伴侣或同事的期待，一拒绝就会产生很强的内疚感。',
    en: 'I reflexively meet everyone else’s expectations and feel intense guilt whenever I say no.',
    resonanceCount: 308,
    roleModelId: 'virginia-woolf',
    roleModelNameZh: '弗吉尼亚·伍尔夫',
    roleModelNameEn: 'Virginia Woolf',
    coachHookZh: '看看你正在用谁的尺子丈量自己的一天。',
    coachHookEn: 'Notice whose ruler you are using to measure your day.',
    mbtiAngles: ['ISFJ', 'ESFJ', 'ENFJ', 'INFP'],
    color: 'vermilion',
    tags: ['boundary', 'guilt', 'family', '边界', '拒绝', '期待'],
  },
  {
    id: 'q-20s-3',
    stage: '20s',
    pillZh: '把别人的进度当成自己',
    pillEn: 'Comparing my timeline to others',
    zh: '刷到同龄人升职、读研、创业的消息就心慌，总觉得自己已经落后了。',
    en: 'Seeing peers get promoted, grad-school offers, or funding makes me panic that I am already behind.',
    resonanceCount: 276,
    roleModelId: 'marie-curie',
    roleModelNameZh: '玛丽·居里',
    roleModelNameEn: 'Marie Curie',
    coachHookZh: '比较消耗的是注意力，真正决定复利的是节奏。',
    coachHookEn: 'Comparison drains attention; pace builds compounding.',
    mbtiAngles: ['INTJ', 'ENTJ', 'ENFP', 'ISTJ'],
    color: 'charcoal',
    tags: ['anxiety', 'comparison', 'peers', '焦虑', '比较', '同龄人'],
  },
  {
    id: 'q-20s-4',
    stage: '20s',
    pillZh: '不确定自己真正热爱什么',
    pillEn: 'Unsure what I truly love',
    zh: '没有从小到大的清晰热爱，既羡慕目标坚定的人，又不知道从哪开始试。',
    en: 'I do not have a lifelong calling. I envy focused people and do not know where to start testing.',
    resonanceCount: 192,
    roleModelId: 'frida-kahlo',
    roleModelNameZh: '弗里达·卡罗',
    roleModelNameEn: 'Frida Kahlo',
    coachHookZh: '热爱很少在空想里出现，往往在你愿意重复做事时浮出。',
    coachHookEn: 'Calling rarely appears in thought; it surfaces through repetition.',
    mbtiAngles: ['ENFP', 'ISFP', 'INFP', 'INTP'],
    color: 'amber',
    tags: ['purpose', 'identity', 'passion', '热爱', '方向', '迷茫'],
  },
  {
    id: 'q-20s-5',
    stage: '20s',
    pillZh: '恋爱里容易丢掉自己',
    pillEn: 'Losing myself in relationships',
    zh: '一旦进入亲密关系就会把对方情绪放第一位，慢慢弄丢自己的兴趣和节奏。',
    en: 'Once in a relationship, I center my partner’s mood and slowly lose my own hobbies and rhythm.',
    resonanceCount: 185,
    roleModelId: 'simone-de-beauvoir',
    roleModelNameZh: '西蒙娜·德·波伏娃',
    roleModelNameEn: 'Simone de Beauvoir',
    coachHookZh: '把关系里「必须由我承担」和「原本属于对方」重新画线。',
    coachHookEn: 'Redraw the line between what is yours and what belongs to them.',
    mbtiAngles: ['ENFJ', 'INFP', 'ESFP', 'ISFJ'],
    color: 'plum',
    tags: ['love', 'relationship', 'self', '恋爱', '亲密关系', '自我'],
  },
  {
    id: 'q-20s-6',
    stage: '20s',
    pillZh: '存不下钱也没有安全感',
    pillEn: 'Struggling to save and feel secure',
    zh: '刚工作收入有限，既想体验生活又害怕遇到突发状况没有退路。',
    en: 'Early-career pay is tight. I want to enjoy life yet fear having no safety net for emergencies.',
    resonanceCount: 164,
    roleModelId: 'zora-neale-hurston',
    roleModelNameZh: '佐拉·尼尔·赫斯顿',
    roleModelNameEn: 'Zora Neale Hurston',
    coachHookZh: '安全感来自可控的现金流缓冲，而不是把生活压到零。',
    coachHookEn: 'Security comes from a visible buffer, not from starving your joy.',
    mbtiAngles: ['ISTJ', 'ESTJ', 'ISFP', 'ENTP'],
    color: 'emerald',
    tags: ['money', 'security', 'saving', '金钱', '存钱', '安全感'],
  },

  // 30s (6)
  {
    id: 'q-30s-1',
    stage: '30s',
    pillZh: '三十岁还能重新开始吗',
    pillEn: 'Can I start over in my 30s?',
    zh: '想离开做了六七年的行业，但沉没成本太大，总担心重新开始来不及。',
    en: 'I want to leave a field I spent seven years in, yet sunk costs make starting over feel too late.',
    resonanceCount: 342,
    roleModelId: 'tu-youyou',
    roleModelNameZh: '屠呦呦',
    roleModelNameEn: 'Tu Youyou',
    coachHookZh: '盘点可迁移的底层能力，你不是归零，而是带资换道。',
    coachHookEn: 'Audit transferable skills; you are not resetting to zero.',
    mbtiAngles: ['INTJ', 'ENTP', 'INFJ', 'ESTP'],
    color: 'slate',
    tags: ['pivot', 'career', '30s', '转行', '重新开始', '沉没成本'],
  },
  {
    id: 'q-30s-2',
    stage: '30s',
    pillZh: '不想催婚又怕真错过',
    pillEn: 'Resisting marriage pressure yet fearing missing out',
    zh: '讨厌周围人催婚的声音，但夜深人静又会怀疑自己是不是太挑剔或会后悔。',
    en: 'I resent marriage pressure from others, yet late at night wonder if I will regret waiting.',
    resonanceCount: 289,
    roleModelId: 'eileen-chang',
    roleModelNameZh: '张爱玲',
    roleModelNameEn: 'Eileen Chang',
    coachHookZh: '把「害怕孤独」和「真心想共度余生」拆成两个问题。',
    coachHookEn: 'Separate fear of loneliness from genuine desire for partnership.',
    mbtiAngles: ['INTJ', 'INFP', 'ISFJ', 'ENTJ'],
    color: 'plum',
    tags: ['marriage', 'family', 'loneliness', '婚姻', '催婚', '孤独'],
  },
  {
    id: 'q-30s-3',
    stage: '30s',
    pillZh: '职场遇到隐形天花板',
    pillEn: 'Hitting an invisible glass ceiling',
    zh: '业绩一直不错，但晋升或话语权总差一步，不知道是继续熬还是换平台。',
    en: 'My results are strong, yet promotions and authority stall. Should I stay or move platforms?',
    resonanceCount: 231,
    roleModelId: 'indira-gandhi',
    roleModelNameZh: '英迪拉·甘地',
    roleModelNameEn: 'Indira Gandhi',
    coachHookZh: '看清阻碍你的是个人能力短板，还是组织结构本身。',
    coachHookEn: 'Diagnose whether the ceiling is skill-based or structural.',
    mbtiAngles: ['ENTJ', 'ESTJ', 'INTJ', 'ENFJ'],
    color: 'charcoal',
    tags: ['leadership', 'promotion', 'power', '晋升', '职场', '天花板'],
  },
  {
    id: 'q-30s-4',
    stage: '30s',
    pillZh: '工作家庭两头都愧疚',
    pillEn: 'Guilty between work and home',
    zh: '加班时觉得亏欠家人，陪伴家人时又担心职场掉队，永远像在拆东墙补西墙。',
    en: 'At work I feel guilty toward family; with family I fear falling behind professionally.',
    resonanceCount: 317,
    roleModelId: 'ruth-bader-ginsburg',
    roleModelNameZh: '鲁斯·巴德·金斯伯格',
    roleModelNameEn: 'Ruth Bader Ginsburg',
    coachHookZh: '放弃同时拿满分的幻想，改用「按季度重分配权重」。',
    coachHookEn: 'Trade daily perfection for seasonal reallocation of focus.',
    mbtiAngles: ['ISFJ', 'ESFJ', 'INFJ', 'ESTJ'],
    color: 'emerald',
    tags: ['balance', 'motherhood', 'guilt', '家庭', '工作平衡', '愧疚'],
  },
  {
    id: 'q-30s-5',
    stage: '30s',
    pillZh: '朋友越来越少正常吗',
    pillEn: 'Is it normal to have fewer friends?',
    zh: '以前无话不谈的圈子慢慢散了，现在连约一顿饭都觉得疲惫，是我变冷漠了吗？',
    en: 'Old circles drifted apart and even dinner feels draining. Have I turned cold?',
    resonanceCount: 205,
    roleModelId: 'rebecca-solnit',
    roleModelNameZh: '丽贝卡·索尔尼特',
    roleModelNameEn: 'Rebecca Solnit',
    coachHookZh: '社交半径缩小常是自我边界变清晰后的自然筛选。',
    coachHookEn: 'A smaller circle often reflects clearer personal boundaries.',
    mbtiAngles: ['INFJ', 'INTP', 'ISTP', 'INFP'],
    color: 'linen',
    tags: ['friendship', 'solitude', 'energy', '朋友', '孤独', '社交'],
  },
  {
    id: 'q-30s-6',
    stage: '30s',
    pillZh: '如何要到配得上的报酬',
    pillEn: 'How to ask for fair pay',
    zh: '明知道自己贡献更大，但一到谈薪水或报价就发虚，总想先退一步。',
    en: 'I know my contribution is larger, yet negotiating pay or fees makes me back down first.',
    resonanceCount: 249,
    roleModelId: 'ada-lovelace',
    roleModelNameZh: '阿达·洛芙莱斯',
    roleModelNameEn: 'Ada Lovelace',
    coachHookZh: '把报价当成对价值的数据校准，而不是对人格的审讯。',
    coachHookEn: 'Treat pricing as data calibration, not a verdict on worth.',
    mbtiAngles: ['ENTJ', 'INTJ', 'ENFP', 'ISFJ'],
    color: 'cobalt',
    tags: ['negotiation', 'salary', 'worth', '谈薪', '报价', '价值'],
  },

  // 40s (6)
  {
    id: 'q-40s-1',
    stage: '40s',
    pillZh: '做得不错却觉得空洞',
    pillEn: 'Doing well yet feeling hollow',
    zh: '外人看我已经稳定体面，但每天醒来却感受不到热情，不知道下一个十年要什么。',
    en: 'From outside I look successful and stable, yet I wake up flat and unsure what I want next.',
    resonanceCount: 294,
    roleModelId: 'toni-morrison',
    roleModelNameZh: '托妮·莫里森',
    roleModelNameEn: 'Toni Morrison',
    coachHookZh: '旧脚本的奖励已经兑现，现在需要写一份新的内在契约。',
    coachHookEn: 'The old script paid out; it is time to draft a new inner contract.',
    mbtiAngles: ['INFJ', 'INTJ', 'ENFJ', 'ISTJ'],
    color: 'vermilion',
    tags: ['meaning', 'midlife', 'burnout', '意义感', '空洞', '中年'],
  },
  {
    id: 'q-40s-2',
    stage: '40s',
    pillZh: '身体开始提醒我慢下来',
    pillEn: 'My body is asking me to slow down',
    zh: '精力不如以前，睡眠和情绪波动变明显，但脑子里依然按二十岁的速度鞭策自己。',
    en: 'My energy and sleep are shifting, yet my mind still whips me at a 20-year-old pace.',
    resonanceCount: 263,
    roleModelId: 'rosalind-franklin',
    roleModelNameZh: '罗莎琳德·富兰克林',
    roleModelNameEn: 'Rosalind Franklin',
    coachHookZh: '把身体信号当作精密仪表盘，而不是背叛你的故障。',
    coachHookEn: 'Read bodily signals as instruments, not betrayals.',
    mbtiAngles: ['ESTJ', 'ISTJ', 'ENTJ', 'ESFP'],
    color: 'emerald',
    tags: ['health', 'energy', 'rest', '身体', '精力', '休息'],
  },
  {
    id: 'q-40s-3',
    stage: '40s',
    pillZh: '学会和年老的父母相处',
    pillEn: 'Navigating aging parents',
    zh: '父母开始固执、生病、依赖我，既心疼又时常压不住火，然后陷入深深的自责。',
    en: 'My parents are growing frail and stubborn. I oscillate between tenderness, anger, and self-blame.',
    resonanceCount: 278,
    roleModelId: 'pearl-s-buck',
    roleModelNameZh: '赛珍珠',
    roleModelNameEn: 'Pearl S. Buck',
    coachHookZh: '允许爱里同时存在疲惫，照护需要支援系统而不是孤军硬扛。',
    coachHookEn: 'Let love coexist with fatigue; caregiving needs a system.',
    mbtiAngles: ['ISFJ', 'ESFJ', 'INFJ', 'INFP'],
    color: 'amber',
    tags: ['parents', 'caregiving', 'boundary', '父母', '照护', '自责'],
  },
  {
    id: 'q-40s-4',
    stage: '40s',
    pillZh: '重新拿回被搁置的梦想',
    pillEn: 'Reclaiming a shelved dream',
    zh: '曾为了稳妥搁置的写作、艺术或学业，现在偶尔冒出来，但怕折腾半天只是笑话。',
    en: 'A shelved dream in writing, art, or study keeps resurfacing, yet I fear looking foolish trying now.',
    resonanceCount: 221,
    roleModelId: 'georgia-okeeffe',
    roleModelNameZh: '乔治亚·欧姬芙',
    roleModelNameEn: 'Georgia O’Keeffe',
    coachHookZh: '先用每周 4 小时把它放回现实，不求宏大，先让它呼吸。',
    coachHookEn: 'Give it four quiet hours a week; let it breathe before judging it.',
    mbtiAngles: ['INFP', 'ISFP', 'ENFP', 'INFJ'],
    color: 'plum',
    tags: ['dream', 'creativity', 'courage', '梦想', '创作', '勇气'],
  },
  {
    id: 'q-40s-5',
    stage: '40s',
    pillZh: '不想再讨好所有人了',
    pillEn: 'Done trying to please everyone',
    zh: '四十岁后越来越不想忍受消耗性的关系，但又怕被人说「难相处」或「自私」。',
    en: 'After 40, I refuse draining dynamics, yet still fear being labeled difficult or selfish.',
    resonanceCount: 256,
    roleModelId: 'maya-angelou',
    roleModelNameZh: '玛雅·安吉罗',
    roleModelNameEn: 'Maya Angelou',
    coachHookZh: '清楚地表达边界比委屈自己维持体面更尊重这段关系。',
    coachHookEn: 'Clear boundaries respect the relationship more than quiet resentment.',
    mbtiAngles: ['ESFJ', 'ENFJ', 'ISFJ', 'INTJ'],
    color: 'charcoal',
    tags: ['boundary', 'authentic', 'relationships', '边界', '讨好', '真实'],
  },
  {
    id: 'q-40s-6',
    stage: '40s',
    pillZh: '担心职场年龄歧视',
    pillEn: 'Facing workplace age bias',
    zh: '感觉行业越来越偏爱更年轻、更便宜的人，我该如何构建不被年龄绑架的护城河？',
    en: 'My industry favors younger, cheaper hires. How do I build leverage that age cannot erase?',
    resonanceCount: 267,
    roleModelId: 'grace-hopper',
    roleModelNameZh: '格蕾丝·霍珀',
    roleModelNameEn: 'Grace Hopper',
    coachHookZh: '把经验沉淀为可复用的判断力、声誉与直接链接问题的网络。',
    coachHookEn: 'Turn experience into judgment, reputation, and direct trust.',
    mbtiAngles: ['INTJ', 'ENTJ', 'ISTJ', 'ENTP'],
    color: 'slate',
    tags: ['ageism', 'career', 'leverage', '年龄', '护城河', '职场'],
  },

  // 50+ (6)
  {
    id: 'q-50p-1',
    stage: '50+',
    pillZh: '如何优雅地迎接变老',
    pillEn: 'How to meet aging with grace',
    zh: '看到白发和皱纹偶尔还是会失落，怎样摆脱「年轻才是唯一价值」的叙事？',
    en: 'Gray hair and lines still sting sometimes. How do I outgrow the myth that youth is the only value?',
    resonanceCount: 238,
    roleModelId: 'jane-goodall',
    roleModelNameZh: '珍·古道尔',
    roleModelNameEn: 'Jane Goodall',
    coachHookZh: '把审美重心从「是否被凝视」转向「我是否依然好奇且有力」。',
    coachHookEn: 'Shift from how you are looked at to how deeply you still engage.',
    mbtiAngles: ['INFJ', 'INFP', 'ISFP', 'ENFJ'],
    color: 'emerald',
    tags: ['aging', 'beauty', 'identity', '变老', '容貌', '价值'],
  },
  {
    id: 'q-50p-2',
    stage: '50+',
    pillZh: '孩子离开后我是谁',
    pillEn: 'Who am I after the kids leave?',
    zh: '照顾家庭几十年，孩子独立后屋子突然安静了，我反而不知道时间该属于谁。',
    en: 'After decades caring for family, the house went quiet. I do not know who my days belong to now.',
    resonanceCount: 219,
    roleModelId: 'wangari-maathai',
    roleModelNameZh: '旺加里·马塔伊',
    roleModelNameEn: 'Wangari Maathai',
    coachHookZh: '空巢不是退场，而是你人生中第一次可以把整块时间留给自己。',
    coachHookEn: 'An empty nest is not an exit; it is your first unclaimed canvas.',
    mbtiAngles: ['ISFJ', 'ESFJ', 'ENFJ', 'INFP'],
    color: 'amber',
    tags: ['empty-nest', 'identity', 'time', '空巢', '孩子', '自我'],
  },
  {
    id: 'q-50p-3',
    stage: '50+',
    pillZh: '退休后怎么保持生命力',
    pillEn: 'Staying vital after retirement',
    zh: '不想只围着带娃或打牌转，但重新找一份有价值的事又不知道门槛在哪。',
    en: 'I do not want retirement to shrink my world, yet finding meaningful work feels vague.',
    resonanceCount: 196,
    roleModelId: 'yayoi-kusama',
    roleModelNameZh: '草间弥生',
    roleModelNameEn: 'Yayoi Kusama',
    coachHookZh: '从一件每天能让你忘记时间的小创作或社区连接开始。',
    coachHookEn: 'Begin with one small daily practice that makes you lose track of time.',
    mbtiAngles: ['ENFP', 'ISFP', 'ESTP', 'ENTP'],
    color: 'vermilion',
    tags: ['retirement', 'purpose', 'joy', '退休', '生命力', '意义'],
  },
  {
    id: 'q-50p-4',
    stage: '50+',
    pillZh: '和过去的遗憾达成和解',
    pillEn: 'Making peace with past regrets',
    zh: '回看半生，总有一些选错的伴侣或错过的机会，偶尔还会反复责怪当时的自己。',
    en: 'Looking back, wrong turns and missed chances still echo. How do I stop punishing my younger self?',
    resonanceCount: 244,
    roleModelId: 'ursula-k-le-guin',
    roleModelNameZh: '厄休拉·勒古恩',
    roleModelNameEn: 'Ursula K. Le Guin',
    coachHookZh: '用你现在的见识去审判当时只拥有旧信息的自己，本身就不公平。',
    coachHookEn: 'Judging a past self with today’s hindsight is unfair to who she was.',
    mbtiAngles: ['INFP', 'INFJ', 'INTJ', 'ISFJ'],
    color: 'plum',
    tags: ['regret', 'healing', 'forgiveness', '遗憾', '和解', '自责'],
  },
  {
    id: 'q-50p-5',
    stage: '50+',
    pillZh: '五十岁还能学新东西吗',
    pillEn: 'Can I master something new at 50+?',
    zh: '想学外语、编程或新的手艺，但总听人说年纪大了记不住，心里有点打鼓。',
    en: 'I want to learn a language, coding, or a craft, yet doubts about memory hold me back.',
    resonanceCount: 187,
    roleModelId: 'katherine-johnson',
    roleModelNameZh: '凯瑟琳·约翰逊',
    roleModelNameEn: 'Katherine Johnson',
    coachHookZh: '成人学习靠的不是死记硬背，而是理解结构与高频使用。',
    coachHookEn: 'Adult mastery relies on structure and repetition, not raw speed.',
    mbtiAngles: ['INTP', 'INTJ', 'ISTP', 'ENTP'],
    color: 'cobalt',
    tags: ['learning', 'growth', 'skill', '学习', '新技能', '成长'],
  },
  {
    id: 'q-50p-6',
    stage: '50+',
    pillZh: '想留下什么给下一代',
    pillEn: 'What legacy do I want to leave?',
    zh: '如果不再用财富或头衔定义自己，我真正想留给世界和年轻女性的是什么？',
    en: 'Beyond wealth or titles, what do I truly want to pass on to younger women?',
    resonanceCount: 173,
    roleModelId: 'wang-zhenyi',
    roleModelNameZh: '王贞仪',
    roleModelNameEn: 'Wang Zhenyi',
    coachHookZh: '把你走过的弯路和验证过的原则写下来，本身就是一盏灯。',
    coachHookEn: 'Writing down what you tested and survived becomes a lantern.',
    mbtiAngles: ['INFJ', 'ENFJ', 'INTJ', 'ENTJ'],
    color: 'linen',
    tags: ['legacy', 'wisdom', 'mentor', '传承', '智慧', '影响'],
  },
];

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\p{P}\p{S}\s]+/gu, '')
    .trim();
}

function getChineseBigrams(text: string): Set<string> {
  const clean = normalizeText(text);
  const grams = new Set<string>();
  if (clean.length < 2) {
    if (clean.length === 1) grams.add(clean);
    return grams;
  }
  for (let i = 0; i < clean.length - 1; i += 1) {
    grams.add(clean.slice(i, i + 2));
  }
  return grams;
}

function getEnglishTokens(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2);
  return new Set(tokens);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Matches a visitor's submitted question against curated questions using
 * normalized Chinese bigram Jaccard + English token Jaccard similarity.
 */
export function findSimilarQuestion(
  input: string,
  list: CuratedQuestion[] = CURATED_QUESTIONS,
  threshold = 0.24
): SimilarityMatch | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const hasCjk = /[\u4e00-\u9fff]/.test(trimmed);
  const inputBigrams = hasCjk ? getChineseBigrams(trimmed) : new Set<string>();
  const inputTokens = getEnglishTokens(trimmed);
  const normalizedInput = normalizeText(trimmed);

  let best: SimilarityMatch | null = null;

  for (const question of list) {
    const zhTarget = `${question.pillZh} ${question.zh} ${question.tags.join(' ')}`;
    const enTarget = `${question.pillEn} ${question.en} ${question.tags.join(' ')}`;

    const zhNorm = normalizeText(question.zh);
    const pillNorm = normalizeText(question.pillZh);
    let score = 0;

    if (normalizedInput.length >= 4 && (zhNorm.includes(normalizedInput) || pillNorm.includes(normalizedInput))) {
      score = 0.85;
    } else if (hasCjk) {
      const zhScore = jaccardSimilarity(inputBigrams, getChineseBigrams(zhTarget));
      const pillScore = jaccardSimilarity(inputBigrams, getChineseBigrams(question.pillZh));
      score = Math.max(zhScore, pillScore * 0.95);
    } else {
      const enScore = jaccardSimilarity(inputTokens, getEnglishTokens(enTarget));
      const pillScore = jaccardSimilarity(inputTokens, getEnglishTokens(question.pillEn));
      score = Math.max(enScore, pillScore * 0.95);
    }

    if (score >= threshold && (!best || score > best.score)) {
      best = { question, score };
    }
  }

  return best;
}

/**
 * Builds a pre-filled GitHub Issue URL so community-submitted unique questions
 * can be reviewed and merged into `app/src/data/questions.ts`.
 */
export function buildQuestionIssueUrl(
  question: string,
  stage: LifeStage,
  lang: 'zh' | 'en' = 'zh'
): string {
  const clean = question.trim();
  const shortLabel = clean.slice(0, 18);
  const entryPreview = {
    id: `q-community-${Date.now()}`,
    stage,
    zh: lang === 'zh' ? clean : '[待补中文]',
    en: lang === 'en' ? clean : '[Pending English translation]',
    pillZh: lang === 'zh' ? shortLabel : '[待补短标题]',
    pillEn: lang === 'en' ? clean.slice(0, 36) : '[Short pill]',
    resonanceCount: 1,
    roleModelId: '[verified-female-pioneer-id]',
    color: 'cobalt',
  };

  const title = `[Question Wall] ${stage}: ${shortLabel}`;
  const body = [
    '## 新提交共鸣墙问题 / New Resonance Wall Question',
    '',
    `- **阶段 / Stage**: \`${stage}\``,
    `- **语言 / Language**: \`${lang}\``,
    `- **问题原文 / Question**: ${clean}`,
    '',
    '### 建议并入 JSON（`app/src/data/questions.ts`）',
    '```json',
    JSON.stringify(entryPreview, null, 2),
    '```',
  ].join('\n');

  const params = new URLSearchParams({ title, body });
  return `https://github.com/${GITHUB_REPO}/issues/new?${params.toString()}`;
}
