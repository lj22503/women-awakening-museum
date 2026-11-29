/**
 * 统一图片路径解析。
 *
 * 项目同时部署到两个目标：
 *   - Vercel 根域名   https://awakening.mangofolio.com/
 *   - GitHub Pages    https://lj22503.github.io/women-awakening-museum/
 *
 * Vite 的 base 配置为 './'（相对路径），因此所有图片必须使用相对 BASE_URL 的
 * 路径，不能用以 '/' 开头的绝对路径——否则在 GitHub Pages 子路径下会指向
 * 指向站点根目录下的图片路径而全部 404。
 *
 * 数据源里保存的图片路径以斜杠开头，本函数统一去掉开头的斜杠后拼接
 * BASE_URL，保证两种部署环境都能正确加载。
 */
export function getImageUrl(path: string | undefined | null): string {
  if (!path) return '';
  const clean = path.replace(/^\/+/, '');
  return `${import.meta.env.BASE_URL}${clean}`;
}
