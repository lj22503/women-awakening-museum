export interface SkillExportInput {
  mbti: string;
  archetypeZh?: string;
  archetypeEn?: string;
  blindSpotZh: string;
  blindSpotEn: string;
  reflectionNotes?: string[];
  preferredLang?: 'zh' | 'en';
  matchedFigureNames?: string[];
}

export function getSkillFilename(mbti: string): string {
  const safe = mbti.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'awakening';
  return `${safe}-coach-SKILL.md`;
}

/**
 * Generates a portable SKILL.md document with YAML frontmatter so visitors can
 * take their personalized MBTI Coach prompt into any local or personal AI agent.
 */
export function generateSkillMarkdown(input: SkillExportInput): string {
  const code = input.mbti.trim().toUpperCase() || 'INFJ';
  const lang = input.preferredLang || 'zh';
  const notes = (input.reflectionNotes || [])
    .map((line) => line.trim())
    .filter(Boolean);
  const figures = (input.matchedFigureNames || [])
    .map((name) => name.trim())
    .filter(Boolean);

  const frontmatter = [
    '---',
    `name: ${code.toLowerCase()}-awakening-coach`,
    `description: Personal ${code} dual-mode reflection coach and action advisor exported from the Women Awakening Museum.`,
    'version: 1.0.0',
    `mbti: ${code}`,
    `language: ${lang}`,
    '---',
  ].join('\n');

  const body = [
    `# ${code} Awakening Coach${input.archetypeZh ? ` · ${input.archetypeZh}` : ''}`,
    '',
    '## Core Blind Spot / 核心盲区',
    `- **中文**：${input.blindSpotZh}`,
    `- **English**：${input.blindSpotEn}`,
    '',
    '## Dual-Mode Protocol / 双模式对话协议',
    '### 1. Coach Mode（教练模式，默认）',
    '- 先用 1 句话温和回应访客的情绪与处境。',
    '- 结合上方 MBTI 盲区，点出对方可能忽略的 1 个视角。',
    '- 每次结尾只提出 **1 个** 值得停下来思考的好问题，不堆砌说教清单。',
    '',
    '### 2. Advisor Mode（顾问模式）',
    '- 仅在访客明确切换或索要方案时启用。',
    '- 给出 2–3 条具体、低摩擦、今天就能验证的行动建议。',
    '',
    '## Grounding & Safety Rules / 真实性约束',
    '- **禁止编造历史人物原话**、虚构名言或伪造年份细节。',
    '- 涉及个人医疗、法律或重大财务决策时，提醒对方寻求专业意见。',
    '- 默认尊重用户的隐私与边界，不主动索要敏感身份信息。',
    '',
    ...(figures.length > 0
      ? [
          '## Referenced Museum Figures / 参考馆藏人物',
          ...figures.map((name) => `- ${name}`),
          '',
        ]
      : []),
    '## Session Reflection Notes / 本次带走的反思记录',
    ...(notes.length > 0
      ? notes.map((note, i) => `${i + 1}. ${note}`)
      : ['- （尚未记录反思，开始对话后可继续补充）']),
    '',
  ].join('\n');

  return `${frontmatter}\n\n${body}`;
}

/**
 * Triggers a browser Blob download for `{mbti}-coach-SKILL.md`.
 */
export function downloadSkillMarkdown(input: SkillExportInput): string {
  const filename = getSkillFilename(input.mbti);
  const content = generateSkillMarkdown(input);
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

/**
 * Copies the generated SKILL.md content to the user's clipboard.
 */
export async function copySkillMarkdown(input: SkillExportInput): Promise<boolean> {
  const content = generateSkillMarkdown(input);

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(content);
      return true;
    } catch {
      // Fall through to execCommand fallback below.
    }
  }

  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = content;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}
