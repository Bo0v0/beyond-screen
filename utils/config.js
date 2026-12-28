// TMDB 配置：Key 在 https://www.themoviedb.org/settings/api 申请（选 v3 auth）
export const CONFIG = {
  TMDB_API_KEY: 'YOUR_TMDB_API_KEY',
  TMDB_BASE: 'https://api.themoviedb.org/3',
  PROXY: 'https://tmdb.yeshi.us.ci',
  IMG_BASE: 'https://image.tmdb.org/t/p',
  OFFLINE_MODE: false,
  TIMEOUT: 15000,
  // 猫眼小程序 AppID，{id} 会替换成猫眼影片 id
  MAOYAN_APPID: 'wxdbb4c5f1b8ee7da1',
  MAOYAN_MOVIE_PATH: 'pages/movie/movie?movieId={id}'
}

// AI 助手配置：SenseNova OpenAI 兼容接口
export const AI_CONFIG = {
  BASE: 'https://token.sensenova.cn/v1',
  KEY: 'YOUR_SENSENOVA_API_KEY',
  MODEL: 'sensenova-6.8-flash-lite',
  TIMEOUT: 30000
}

// 配置了 PROXY 时，海报也走同一个代理（image.tmdb.org 在国内同样无法直连）
const _imgBase = CONFIG.PROXY
  ? CONFIG.PROXY.replace(/\/+$/, '') + '/t/p'
  : CONFIG.IMG_BASE

export const IMG = {
  poster: (p) => (p ? `${_imgBase}/w500${p}` : ''),
  backdrop: (p) => (p ? `${_imgBase}/w780${p}` : ''),
  profile: (p) => (p ? `${_imgBase}/w185${p}` : '')
}
