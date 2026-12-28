// 断网兜底数据（结构已归一化，页面直接使用）
// 需要真实 TMDB 数据时，把 utils/config.js 里的 OFFLINE_MODE 改为 false

const rv = (name, initial, color, stars, time, text) => ({
  name,
  initial,
  color,
  stars,
  time,
  text
})

export const MOVIES = [
  {
    id: 693134,
    title: '沙丘 2',
    originalTitle: 'DUNE: PART TWO',
    year: '2024',
    rating: 8.9,
    votes: '12.6k',
    runtime: 166,
    genres: ['科幻', '冒险'],
    keywords: ['沙漠', '史诗', '复仇', '预言', '政治'],
    colors: ['#C97B2E', '#7B4DFF'],
    glyph: '沙',
    tagline: '命运之上，唯有沙丘',
    overview:
      '保罗·厄崔迪与契妮及弗雷曼人并肩作战，走上复仇之路。他必须在挚爱与宇宙命运之间做出抉择，阻止一场只有他能预见的可怕未来。',
    cast: [
      { name: '丹尼斯·维伦纽瓦', char: '导演', glyph: '丹', color: '#7B4DFF' },
      { name: '提莫西·查拉梅', char: '饰 保罗', glyph: '提', color: '#11C8FF' },
      { name: '赞达亚', char: '饰 契妮', glyph: '赞', color: '#FF2D7A' },
      { name: '丽贝卡·弗格森', char: '饰 杰西卡', glyph: '丽', color: '#7CBF3F' }
    ],
    stills: [{ color: '#11C8FF' }, { color: '#FFD400' }, { color: '#7B4DFF' }],
    reviews: [
      rv('沈砚', '沈', '#7B4DFF', 5, '2 天前', '沙虫跃出沙丘那一幕，配乐一响整个影厅都在震。视听语言的极致堆叠，诺兰之后最像史诗的东西。'),
      rv('林℃', '林', '#FF2D7A', 4, '5 天前', '节奏比第一部慢，但情绪更沉。契妮这条线的改编值得单独写一篇影评。')
    ],
    section: 'now'
  },
  {
    id: 872585,
    title: '奥本海默',
    originalTitle: 'OPPENHEIMER',
    year: '2023',
    rating: 8.3,
    votes: '9.8k',
    runtime: 180,
    genres: ['传记', '剧情', '惊悚'],
    keywords: ['原子弹', '历史', '审判', '科学', '群像'],
    colors: ['#7B4DFF', '#FF2D7A'],
    glyph: '奥',
    tagline: '世界因他永远改变',
    overview:
      '“原子弹之父”罗伯特·奥本海默主导曼哈顿计划，在科学、权力与道德之间被反复撕扯。爆炸的光照亮世界，也烧尽了他的一生。',
    cast: [
      { name: '克里斯托弗·诺兰', char: '导演', glyph: '诺', color: '#7B4DFF' },
      { name: '基里安·墨菲', char: '饰 奥本海默', glyph: '基', color: '#FF2D7A' },
      { name: '艾米莉·布朗特', char: '饰 凯蒂', glyph: '艾', color: '#11C8FF' }
    ],
    stills: [{ color: '#FF8A00' }, { color: '#141110' }, { color: '#FFD400' }],
    reviews: [
      rv('白昼', '白', '#11C8FF', 5, '1 周前', '三小时几乎没有废戏，法庭线和彩色/黑白双线把一个人拆成两半来看。')
    ],
    section: 'now'
  },
  {
    id: 329865,
    title: '降临',
    originalTitle: 'ARRIVAL',
    year: '2016',
    rating: 8.1,
    votes: '7.2k',
    runtime: 116,
    genres: ['科幻', '剧情'],
    keywords: ['语言', '外星', '时间', '宿命', '改编'],
    colors: ['#11C8FF', '#2B5BFF'],
    glyph: '降',
    tagline: '语言重塑时间',
    overview:
      '语言学家露易丝受命破译外星飞船的语言。当她逐渐掌握这种非线性文字，也开始以另一种方式感知时间与失去。',
    cast: [
      { name: '丹尼斯·维伦纽瓦', char: '导演', glyph: '丹', color: '#7B4DFF' },
      { name: '艾米·亚当斯', char: '饰 露易丝', glyph: '艾', color: '#11C8FF' },
      { name: '杰瑞米·雷纳', char: '饰 伊恩', glyph: '杰', color: '#7CBF3F' }
    ],
    stills: [{ color: '#2B5BFF' }, { color: '#B9A0FF' }, { color: '#141110' }],
    reviews: [
      rv('迟野', '迟', '#7CBF3F', 5, '3 天前', '科幻外壳下是一次关于“明知结局仍要爱”的选择。看第二遍哭得更厉害。')
    ],
    section: 'now'
  },
  {
    id: 152601,
    title: '她',
    originalTitle: 'HER',
    year: '2013',
    rating: 8.4,
    votes: '4.6k',
    runtime: 126,
    genres: ['爱情', '科幻'],
    keywords: ['人工智能', '孤独', '都市', '亲密关系', '近未来'],
    colors: ['#FF2D7A', '#B9A0FF'],
    glyph: '她',
    tagline: '爱上一个声音',
    overview:
      '代写情书的西奥多爱上了操作系统萨曼莎。一段没有身体的恋爱，反而逼他正视自己一直回避的孤独。',
    cast: [
      { name: '斯派克·琼斯', char: '导演', glyph: '斯', color: '#7B4DFF' },
      { name: '华金·菲尼克斯', char: '饰 西奥多', glyph: '华', color: '#FF2D7A' },
      { name: '斯嘉丽·约翰逊', char: '配音 萨曼莎', glyph: '斯', color: '#11C8FF' }
    ],
    stills: [{ color: '#FF2D7A' }, { color: '#B9A0FF' }, { color: '#FFD400' }],
    reviews: [],
    section: 'now'
  },
  {
    id: 120467,
    title: '布达佩斯大饭店',
    originalTitle: 'THE GRAND BUDAPEST HOTEL',
    year: '2014',
    rating: 8.9,
    votes: '6.1k',
    runtime: 99,
    genres: ['喜剧', '剧情', '冒险'],
    keywords: ['对称构图', '色彩', '欧洲', '门童', '怀旧'],
    colors: ['#FFD400', '#FF2D7A'],
    glyph: '布',
    tagline: '一场粉色的旧欧洲告别',
    overview:
      '传奇门房古斯塔沃与门童零，在战争阴影下追查一幅名画与巨额遗产。韦斯·安德森用糖果色讲了一个关于消失时代的寓言。',
    cast: [
      { name: '韦斯·安德森', char: '导演', glyph: '韦', color: '#FF2D7A' },
      { name: '拉尔夫·费因斯', char: '饰 古斯塔沃', glyph: '拉', color: '#FFD400' },
      { name: '托尼·雷沃罗利', char: '饰 零', glyph: '托', color: '#11C8FF' }
    ],
    stills: [{ color: '#FFB6C1' }, { color: '#FFD400' }, { color: '#FF2D7A' }],
    reviews: [
      rv('果核', '果', '#FFD400', 5, '2 周前', '每一帧都能截图当壁纸，但真正动人的是那句“文明在野蛮面前依然存在过”。')
    ],
    section: 'now'
  },
  {
    id: 335984,
    title: '银翼杀手 2049',
    originalTitle: 'BLADE RUNNER 2049',
    year: '2017',
    rating: 8.3,
    votes: '5.4k',
    runtime: 164,
    genres: ['科幻', '悬疑', '剧情'],
    keywords: ['复制人', '赛博朋克', '记忆', '身份', '雨夜'],
    colors: ['#2B5BFF', '#7B4DFF'],
    glyph: '银',
    tagline: '你的记忆属于你吗',
    overview:
      '复制人警探 K 追查一桩尘封三十年的秘密，逐渐怀疑自己的记忆与身份。冷雨、霓虹与巨型广告牌，构成一场关于“何以为人”的长梦。',
    cast: [
      { name: '丹尼斯·维伦纽瓦', char: '导演', glyph: '丹', color: '#7B4DFF' },
      { name: '瑞恩·高斯林', char: '饰 K', glyph: '瑞', color: '#11C8FF' },
      { name: '哈里森·福特', char: '饰 戴克', glyph: '哈', color: '#FFD400' }
    ],
    stills: [{ color: '#2B5BFF' }, { color: '#FF8A00' }, { color: '#141110' }],
    reviews: [],
    section: 'now'
  },
  {
    id: 157336,
    title: '星际穿越',
    originalTitle: 'INTERSTELLAR',
    year: '2014',
    rating: 9.4,
    votes: '18.3k',
    runtime: 169,
    genres: ['科幻', '冒险', '剧情'],
    keywords: ['太空', '黑洞', '父女', '时间', '相对论'],
    colors: ['#141110', '#11C8FF'],
    glyph: '星',
    tagline: '爱能穿越时间',
    overview:
      '地球濒临枯竭，前宇航员库珀穿越虫洞寻找新家园。在黑洞与时间膨胀之间，他与女儿之间那条细线从未断开。',
    cast: [
      { name: '克里斯托弗·诺兰', char: '导演', glyph: '诺', color: '#7B4DFF' },
      { name: '马修·麦康纳', char: '饰 库珀', glyph: '马', color: '#11C8FF' },
      { name: '安妮·海瑟薇', char: '饰 布兰德', glyph: '安', color: '#FF2D7A' }
    ],
    stills: [{ color: '#141110' }, { color: '#11C8FF' }, { color: '#FFD400' }],
    reviews: [
      rv('柯北', '柯', '#7B4DFF', 5, '4 天前', '五维书架那场戏，技术与情感同时抵达顶点。汉斯·季默的管风琴是第二主角。')
    ],
    section: 'now'
  },
  {
    id: 496243,
    title: '寄生虫',
    originalTitle: 'PARASITE',
    year: '2019',
    rating: 8.7,
    votes: '11.2k',
    runtime: 132,
    genres: ['剧情', '悬疑', '惊悚'],
    keywords: ['阶级', '韩国', '黑色幽默', '地下室', '反转'],
    colors: ['#7CBF3F', '#141110'],
    glyph: '寄',
    tagline: '气味藏不住阶级',
    overview:
      '住在半地下室的金家四口，靠伪造身份逐个进入富豪朴家工作。两个阶层的距离，被一场暴雨与一段地下室秘密彻底击穿。',
    cast: [
      { name: '奉俊昊', char: '导演', glyph: '奉', color: '#7CBF3F' },
      { name: '宋康昊', char: '饰 金基泽', glyph: '宋', color: '#FF2D7A' },
      { name: '李善均', char: '饰 朴社长', glyph: '李', color: '#11C8FF' }
    ],
    stills: [{ color: '#7CBF3F' }, { color: '#141110' }, { color: '#FFD400' }],
    reviews: [
      rv('南窗', '南', '#7CBF3F', 5, '6 天前', '从喜剧滑向惊悚只用了一场雨。楼梯是全片最狠的隐喻。')
    ],
    section: 'now'
  },
  {
    id: 569094,
    title: '蜘蛛侠：纵横宇宙',
    originalTitle: 'ACROSS THE SPIDER-VERSE',
    year: '2023',
    rating: 8.6,
    votes: '8.7k',
    runtime: 140,
    genres: ['动画', '动作', '冒险'],
    keywords: ['多元宇宙', '漫画', '青春', '成长', '视觉'],
    colors: ['#FF2D7A', '#11C8FF'],
    glyph: '蜘',
    tagline: '每个人都能戴上面具',
    overview:
      '迈尔斯穿越多元宇宙，与上百位蜘蛛侠并肩，也开始质疑“每个英雄都必须失去所爱”的宿命。',
    cast: [
      { name: '华金·多斯·桑托斯', char: '导演', glyph: '华', color: '#FF2D7A' },
      { name: '沙梅克·摩尔', char: '配音 迈尔斯', glyph: '沙', color: '#11C8FF' }
    ],
    stills: [{ color: '#FF2D7A' }, { color: '#11C8FF' }, { color: '#FFD400' }],
    reviews: [],
    section: 'now'
  },
  {
    id: 545611,
    title: '瞬息全宇宙',
    originalTitle: 'EVERYTHING EVERYWHERE ALL AT ONCE',
    year: '2022',
    rating: 8.5,
    votes: '7.9k',
    runtime: 139,
    genres: ['科幻', '喜剧', '动作'],
    keywords: ['多元宇宙', '家庭', '荒诞', '母女', '移民'],
    colors: ['#B9A0FF', '#7CBF3F'],
    glyph: '瞬',
    tagline: '在无数宇宙里选择你',
    overview:
      '洗衣店老板娘伊芙琳被卷进多元宇宙大战，必须在无数个自己之间穿梭，才能修补与女儿之间那道裂缝。',
    cast: [
      { name: '关家永', char: '导演', glyph: '关', color: '#B9A0FF' },
      { name: '杨紫琼', char: '饰 伊芙琳', glyph: '杨', color: '#FF2D7A' },
      { name: '关继威', char: '饰 威门', glyph: '关', color: '#7CBF3F' }
    ],
    stills: [{ color: '#B9A0FF' }, { color: '#FFD400' }, { color: '#7CBF3F' }],
    reviews: [],
    section: 'now'
  },
  {
    id: 900001,
    title: '月球旅人',
    originalTitle: 'MOON TRAVELER',
    year: '2026',
    rating: 0,
    votes: '—',
    runtime: 128,
    genres: ['科幻', '剧情'],
    keywords: ['月球', '孤独', '旅程', '未来'],
    colors: ['#141110', '#B9A0FF'],
    glyph: '月',
    tagline: '一个人的环形山',
    overview: '月球背面最后一个观测站里，值守员收到了一段来自地球的旧录音。他决定沿着环形山走完最后一圈。',
    cast: [],
    stills: [{ color: '#141110' }, { color: '#B9A0FF' }, { color: '#11C8FF' }],
    reviews: [],
    section: 'upcoming'
  },
  {
    id: 900002,
    title: '深海回响',
    originalTitle: 'ECHOES FROM THE DEEP',
    year: '2026',
    rating: 0,
    votes: '—',
    runtime: 121,
    genres: ['科幻', '悬疑'],
    keywords: ['深海', '声呐', '未知', '密闭空间'],
    colors: ['#11C8FF', '#7CBF3F'],
    glyph: '深',
    tagline: '海沟之下有人在回应',
    overview: '深潜器在万米海沟捕捉到规律声波，它不像自然噪声，更像一段等待回应的问候。',
    cast: [],
    stills: [{ color: '#11C8FF' }, { color: '#7CBF3F' }, { color: '#141110' }],
    reviews: [],
    section: 'upcoming'
  },
  {
    id: 900003,
    title: '雾中风景',
    originalTitle: 'LANDSCAPE IN THE FOG',
    year: '2026',
    rating: 0,
    votes: '—',
    runtime: 110,
    genres: ['剧情', '爱情'],
    keywords: ['公路', '雾', '重逢', '旧友'],
    colors: ['#B9A0FF', '#7B4DFF'],
    glyph: '雾',
    tagline: '有些人只在雾里出现',
    overview: '一场持续四十天的大雾里，两个多年未见的人在陌生的海边小镇反复错过又重逢。',
    cast: [],
    stills: [{ color: '#B9A0FF' }, { color: '#7B4DFF' }, { color: '#FFD400' }],
    reviews: [],
    section: 'upcoming'
  },
  {
    id: 900004,
    title: '星尘信使',
    originalTitle: 'STARDUST COURIER',
    year: '2026',
    rating: 0,
    votes: '—',
    runtime: 135,
    genres: ['科幻', '冒险'],
    keywords: ['星际', '快递', '伙伴', '公路片'],
    colors: ['#FFD400', '#FF2D7A'],
    glyph: '信',
    tagline: '把最后一封信送到',
    overview: '一名星际快递员接下单程任务：跨越三个星系，把一封纸质信送到早已废弃的空间站。',
    cast: [],
    stills: [{ color: '#FFD400' }, { color: '#FF2D7A' }, { color: '#11C8FF' }],
    reviews: [],
    section: 'upcoming'
  },
  {
    id: 62,
    title: '2001 太空漫游',
    originalTitle: '2001: A SPACE ODYSSEY',
    year: '1968',
    rating: 8.9,
    votes: '5.8k',
    runtime: 149,
    genres: ['科幻', '冒险'],
    keywords: ['哲学', '人工智能', '进化', '黑碑', '库布里克'],
    colors: ['#141110', '#FFD400'],
    glyph: '漫',
    tagline: '人类的下一次进化',
    overview: '从远古黑碑到木星任务，库布里克用四个乐章把人类进化拍成一场沉默的仪式。',
    cast: [{ name: '斯坦利·库布里克', char: '导演', glyph: '库', color: '#7B4DFF' }],
    stills: [{ color: '#141110' }, { color: '#FFD400' }, { color: '#11C8FF' }],
    reviews: [],
    section: 'now'
  },
  {
    id: 264660,
    title: '机械姬',
    originalTitle: 'EX MACHINA',
    year: '2014',
    rating: 7.6,
    votes: '3.4k',
    runtime: 108,
    genres: ['科幻', '惊悚'],
    keywords: ['人工智能', '图灵测试', '密闭空间', '操控'],
    colors: ['#7CBF3F', '#141110'],
    glyph: '机',
    tagline: '她比测试者更聪明',
    overview: '年轻程序员被邀请到山中别墅，为世界首个真正的人工智能做图灵测试，却没发现自己才是被观察的一方。',
    cast: [{ name: '亚历克斯·加兰', char: '导演', glyph: '亚', color: '#7CBF3F' }],
    stills: [{ color: '#7CBF3F' }, { color: '#141110' }, { color: '#B9A0FF' }],
    reviews: [],
    section: 'now'
  },
  {
    id: 593,
    title: '索拉里斯',
    originalTitle: 'SOLARIS',
    year: '1972',
    rating: 8.2,
    votes: '2.1k',
    runtime: 167,
    genres: ['科幻', '剧情'],
    keywords: ['哲学', '太空', '记忆', '塔可夫斯基', '孤独'],
    colors: ['#2B5BFF', '#B9A0FF'],
    glyph: '索',
    tagline: '星球在阅读你的记忆',
    overview: '心理学家来到索拉里斯星上空的空间站，行星之海开始把每个人最深的记忆具象成访客。',
    cast: [{ name: '安德烈·塔可夫斯基', char: '导演', glyph: '安', color: '#2B5BFF' }],
    stills: [{ color: '#2B5BFF' }, { color: '#B9A0FF' }, { color: '#141110' }],
    reviews: [],
    section: 'now'
  },
  {
    id: 97370,
    title: '皮囊之下',
    originalTitle: 'UNDER THE SKIN',
    year: '2013',
    rating: 7.1,
    votes: '1.6k',
    runtime: 108,
    genres: ['科幻', '惊悚'],
    keywords: ['异类', '实验', '苏格兰', '冷漠'],
    colors: ['#FF2D7A', '#141110'],
    glyph: '皮',
    tagline: '她在学习成为人类',
    overview: '一个披着人皮的异类游走在苏格兰街头，引诱独行者。当她开始察觉自己的身体，猎手与猎物的位置悄悄调换。',
    cast: [{ name: '乔纳森·格雷泽', char: '导演', glyph: '乔', color: '#FF2D7A' }],
    stills: [{ color: '#FF2D7A' }, { color: '#141110' }, { color: '#11C8FF' }],
    reviews: [],
    section: 'now'
  },
  {
    id: 269149,
    title: '疯狂动物城',
    originalTitle: 'ZOOTOPIA',
    year: '2016',
    rating: 9.2,
    votes: '15.6k',
    runtime: 109,
    genres: ['动画', '冒险', '喜剧'],
    keywords: ['动物', '都市', '偏见', '伙伴', '成长'],
    colors: ['#7CBF3F', '#FFD400'],
    glyph: '疯',
    tagline: '任何人都能成为任何样子',
    overview: '兔子朱迪进入动物城警局，与狐狸尼克搭档调查失踪案。一部把偏见与理想讲得又好笑又锋利的动画。',
    cast: [
      { name: '拜伦·霍华德', char: '导演', glyph: '拜', color: '#7CBF3F' },
      { name: '金妮弗·古德温', char: '配音 朱迪', glyph: '金', color: '#FFD400' }
    ],
    stills: [{ color: '#7CBF3F' }, { color: '#FFD400' }, { color: '#11C8FF' }],
    reviews: [],
    section: 'now'
  }
]

export const GENRES = ['全部类型', '科幻', '剧情', '悬疑', '喜剧', '动画', '冒险', '爱情', '惊悚']
