// 小萝卜报名 · 观影俱乐部名录（服务端渲染页面，实时解析，不写死数据）
// 列表页：https://www.xiaobaoming.com/clubs/movie/{城市全称}
const BASE = 'https://www.xiaobaoming.com/clubs/movie/'

// 省 / 市（小萝卜按「市」全称匹配）
export const PROVINCES = [
  { p: '全国', cities: ['全国'] },
  { p: '北京', cities: ['北京市'] },
  { p: '上海', cities: ['上海市'] },
  { p: '天津', cities: ['天津市'] },
  { p: '重庆', cities: ['重庆市'] },
  {
    p: '河南',
    cities: [
      '郑州市', '开封市', '洛阳市', '平顶山市', '安阳市', '鹤壁市', '新乡市', '焦作市',
      '濮阳市', '许昌市', '漯河市', '三门峡市', '南阳市', '商丘市', '信阳市', '周口市', '驻马店市'
    ]
  },
  { p: '广东', cities: ['广州市', '深圳市', '珠海市', '佛山市', '东莞市', '中山市'] },
  { p: '浙江', cities: ['杭州市', '宁波市', '温州市', '嘉兴市', '金华市'] },
  { p: '江苏', cities: ['南京市', '苏州市', '无锡市', '常州市', '徐州市', '南通市'] },
  { p: '四川', cities: ['成都市', '绵阳市'] },
  { p: '湖北', cities: ['武汉市', '宜昌市'] },
  { p: '陕西', cities: ['西安市', '宝鸡市'] },
  { p: '湖南', cities: ['长沙市', '株洲市'] },
  { p: '山东', cities: ['济南市', '青岛市', '烟台市', '潍坊市'] },
  { p: '安徽', cities: ['合肥市', '芜湖市'] },
  { p: '福建', cities: ['福州市', '厦门市', '泉州市'] },
  { p: '辽宁', cities: ['沈阳市', '大连市'] },
  { p: '黑龙江', cities: ['哈尔滨市', '大庆市'] },
  { p: '吉林', cities: ['长春市', '吉林市'] },
  { p: '河北', cities: ['石家庄市', '唐山市', '保定市'] },
  { p: '山西', cities: ['太原市', '大同市'] },
  { p: '江西', cities: ['南昌市', '赣州市'] },
  { p: '广西', cities: ['南宁市', '桂林市', '柳州市'] },
  { p: '云南', cities: ['昆明市', '大理市'] },
  { p: '贵州', cities: ['贵阳市', '遵义市'] },
  { p: '甘肃', cities: ['兰州市'] },
  { p: '海南', cities: ['海口市', '三亚市'] },
  { p: '新疆', cities: ['乌鲁木齐市'] },
  { p: '内蒙古', cities: ['呼和浩特市', '包头市'] }
]

// 城市坐标（用于定位后匹配最近城市）
const COORDS = {
  北京市: [39.9042, 116.4074],
  上海市: [31.2304, 121.4737],
  天津市: [39.0842, 117.2009],
  重庆市: [29.563, 106.5516],
  郑州市: [34.7466, 113.6254],
  开封市: [34.7971, 114.3073],
  洛阳市: [34.6197, 112.454],
  平顶山市: [33.7662, 113.1926],
  安阳市: [36.0977, 114.3924],
  鹤壁市: [35.747, 114.2972],
  新乡市: [35.3027, 113.9268],
  焦作市: [35.2159, 113.2418],
  濮阳市: [35.7614, 115.0291],
  许昌市: [34.0357, 113.8521],
  漯河市: [33.5759, 114.0264],
  三门峡市: [34.7733, 111.2003],
  南阳市: [32.9908, 112.5283],
  商丘市: [34.4144, 115.6563],
  信阳市: [32.1233, 114.0914],
  周口市: [33.625, 114.6498],
  驻马店市: [33.0114, 114.0226],
  广州市: [23.1291, 113.2644],
  深圳市: [22.5431, 114.0579],
  珠海市: [22.2707, 113.5767],
  佛山市: [23.0215, 113.1214],
  东莞市: [23.0207, 113.7518],
  中山市: [22.5176, 113.3926],
  杭州市: [30.2741, 120.1551],
  宁波市: [29.8683, 121.544],
  温州市: [27.9938, 120.6994],
  嘉兴市: [30.7522, 120.7555],
  金华市: [29.0781, 119.6474],
  南京市: [32.0603, 118.7969],
  苏州市: [31.2989, 120.5853],
  无锡市: [31.4912, 120.3119],
  常州市: [31.8107, 119.9741],
  徐州市: [34.2058, 117.2841],
  南通市: [31.9802, 120.8943],
  成都市: [30.5728, 104.0668],
  绵阳市: [31.4675, 104.6796],
  武汉市: [30.5928, 114.3055],
  宜昌市: [30.6919, 111.2865],
  西安市: [34.3416, 108.9398],
  宝鸡市: [34.3619, 107.2373],
  长沙市: [28.2282, 112.9388],
  株洲市: [27.8274, 113.134],
  济南市: [36.6512, 117.1201],
  青岛市: [36.0671, 120.3826],
  烟台市: [37.4638, 121.4479],
  潍坊市: [36.7069, 119.1618],
  合肥市: [31.8206, 117.2272],
  芜湖市: [31.3525, 118.4331],
  福州市: [26.0745, 119.2965],
  厦门市: [24.4798, 118.0894],
  泉州市: [24.8741, 118.6757],
  沈阳市: [41.8057, 123.4315],
  大连市: [38.914, 121.6147],
  哈尔滨市: [45.8038, 126.535],
  大庆市: [46.5893, 125.1038],
  长春市: [43.8171, 125.3235],
  吉林市: [43.8378, 126.5494],
  石家庄市: [38.0428, 114.5149],
  唐山市: [39.6304, 118.1802],
  保定市: [38.874, 115.4646],
  太原市: [37.8706, 112.5489],
  大同市: [40.0768, 113.3001],
  南昌市: [28.682, 115.8579],
  赣州市: [25.8311, 114.935],
  南宁市: [22.817, 108.3665],
  桂林市: [25.2736, 110.29],
  柳州市: [24.3264, 109.4281],
  昆明市: [25.0389, 102.7183],
  大理市: [25.6065, 100.2676],
  贵阳市: [26.647, 106.6302],
  遵义市: [27.7257, 106.9272],
  兰州市: [36.0611, 103.8343],
  海口市: [20.044, 110.1999],
  三亚市: [18.2528, 109.5119],
  乌鲁木齐市: [43.8256, 87.6168],
  呼和浩特市: [40.8424, 111.749],
  包头市: [40.6574, 109.8404]
}

// 根据经纬度找最近的城市（超过 300km 视为未匹配）
export function nearestCity(lat, lng) {
  let best = null
  let min = Infinity
  Object.keys(COORDS).forEach((name) => {
    const c = COORDS[name]
    const rad = Math.PI / 180
    const dLat = (c[0] - lat) * rad
    const dLng = (c[1] - lng) * rad
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat * rad) * Math.cos(c[0] * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
    const d = 2 * 6371 * Math.asin(Math.sqrt(a))
    if (d < min) {
      min = d
      best = name
    }
  })
  return min <= 300 ? best : ''
}

const cache = {}

// 小萝卜 CDN 的图片地址是 http，小程序只允许 https，统一升级协议
function toHttps(u) {
  return u ? String(u).replace(/^http:\/\//i, 'https://') : ''
}

// 解析列表页 HTML：头像、名称、活动数、会员数、详情链接
function parse(html) {
  const list = []
  const re = /<a href="\/club\/([0-9a-f]{24})">([\s\S]*?)<\/a>/g
  let m
  while ((m = re.exec(html))) {
    const id = m[1]
    const block = m[2]
    const img = /<img[^>]+src="([^"]+)"/.exec(block)
    const name = /<span>([^<]+)<\/span>/.exec(block)
    if (!name) continue
    const nums = []
    const nr = /<label>(\d+)<\/label>/g
    let n
    while ((n = nr.exec(block))) nums.push(Number(n[1]))
    list.push({
      id,
      name: name[1].trim(),
      logo: img ? toHttps(img[1]) : '',
      events: nums[0] || 0,
      members: nums[1] || 0
    })
  }
  return list
}

function request(url) {
  return new Promise((resolve) => {
    uni.request({
      url,
      method: 'GET',
      timeout: 15000,
      success: (res) => resolve(typeof res.data === 'string' ? res.data : ''),
      fail: () => resolve('')
    })
  })
}

// 列表页头像来自网页（image 域名有防盗链），统一改用接口返回的 logo 地址
const logoCache = {}
async function fillLogo(list) {
  await Promise.all(
    list.slice(0, 12).map(async (c) => {
      if (!logoCache[c.id]) {
        const d = await post('/api/organization/detail', { id: c.id })
        logoCache[c.id] = toHttps((d && d.logoFilePath) || '')
      }
      c.logo = logoCache[c.id] || toHttps(c.logo)
    })
  )
  return list
}

// 获取某城市的观影俱乐部；城市无收录时自动回退到全国列表
export async function getMovieClubs(city) {
  const key = city || '全国'
  if (cache[key]) return cache[key]
  let list = parse(await request(BASE + encodeURIComponent(key)))
  await fillLogo(list)
  cache[key] = list
  return list
}

// ===== 俱乐部详情（小萝卜 Web 接口，公开数据）=====
const API = 'https://pro-api.xiaobaoming.com'

function post(path, data) {
  return new Promise((resolve) => {
    uni.request({
      url: API + path,
      method: 'POST',
      data,
      timeout: 15000,
      header: { 'content-type': 'application/json' },
      success: (res) => {
        const d = res.data || {}
        resolve(d.code === 200 ? d.data : null)
      },
      fail: () => resolve(null)
    })
  })
}

// 俱乐部资料：简介、城市、公众号、微信号、电话、活动/会员数
export async function getClubDetail(id) {
  const d = await post('/api/organization/detail', { id })
  if (!d) return null
  return {
    id: d.id,
    name: d.name,
    logo: toHttps(d.logoFilePath),
    desc: d.description || '',
    city: (d.province || '') + (d.city || ''),
    events: d.keventCount || 0,
    members: d.allUserCount || 0,
    official: d.officialAccount || '',
    wechat: d.wechatAccount || '',
    phone: d.mobilePhoneNumber || '',
    levelText: (d.levels && d.levels.length ? d.levels[d.levels.length - 1].name : '') || ''
  }
}

// 俱乐部活动：标题、时间、地点、报名人数、海报
export async function getClubEvents(id) {
  const d = await post('/api/unified-kevent/list-by-org', {
    orgId: id,
    status: ['IN_PROGRESS', 'SUCCESS', 'WAITING_FOR_SHIPPING'],
    sortBy: 'activityAt',
    sortOrder: 'desc',
    page: 1,
    size: 10
  })
  const records = (d && d.records) || []
  return records.map((r) => {
    // 活动简介：按原正文节点逐段保留换行，供页面分段展示
    const text = (r.nodes || [])
      .filter((n) => n.type === 'text' && n.content)
      .map((n) =>
        n.content
          .replace(/\r/g, '')
          .split('\n')
          .map((s) => s.replace(/[ \t\u3000]+/g, ' ').trim())
          .filter(Boolean)
          .join('\n')
      )
      .filter(Boolean)
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
    const item = (r.additionalItems || [])[0] || {}
    return {
      id: r.keventId || r.id,
      title: r.title,
      start: r.activityAt || '',
      end: r.activityEnd || '',
      place: r.locationName || '',
      joined: r.attendCount || 0,
      total: r.count || 0,
      status: r.status,
      poster: toHttps((r.filePaths && r.filePaths[0]) || ''),
      // 正文过长时保留 200 字并补省略号
      desc: text.length > 200 ? text.slice(0, 200) + '…' : text,
      price: item.price || 0
    }
  })
}

