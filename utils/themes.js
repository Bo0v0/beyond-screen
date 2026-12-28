// 界面主题注册表
// 新增主题的步骤：
//   1. 在 THEMES 里加一项（id 用英文小写，作为 CSS class 后缀）
//   2. 在 App.vue 里补一份 .theme-{id} 的 CSS 变量
//   3. 如果主题是深色底，把 dark 设为 true，并配好 tab 颜色
export const THEMES = [
  {
    id: 'pop',
    name: '波普纸感',
    desc: '米色纸底 · 品红黄青 · 经典款',
    swatch: ['#FFD400', '#FF2D7A', '#11C8FF'],
    dark: false,
    paper: '#FBF8F0',
    tab: { color: '#9A9384', selected: '#141110', bg: '#FBF8F0', border: 'black' }
  },
  {
    id: 'night',
    name: '午夜场',
    desc: '深色放映厅 · 胶片颗粒 · 夜间护眼',
    swatch: ['#141110', '#FF5C8A', '#8E7BFF'],
    dark: true,
    paper: '#0D0C0A',
    tab: { color: '#8C8578', selected: '#FFD24A', bg: '#0D0C0A', border: 'black' }
  }
]

export function themeById(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0]
}
