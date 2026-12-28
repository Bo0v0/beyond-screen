<template>
  <view class="page" :class="themeClass">
    <view class="grain"></view>
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <view class="filmlib">
        <image class="fl" style="width: 30rpx" src="/static/deco/l_f.png" mode="aspectFit" />
        <image class="fl" style="width: 16rpx" src="/static/deco/l_i1.png" mode="aspectFit" />
        <image class="fl" style="width: 39rpx" src="/static/deco/l_l1.png" mode="aspectFit" />
        <image class="fl" style="width: 60rpx" src="/static/deco/l_m.png" mode="aspectFit" />
        <view class="fl-gap"></view>
        <image class="fl" style="width: 40rpx" src="/static/deco/l_l2.png" mode="aspectFit" />
        <image class="fl" style="width: 10rpx" src="/static/deco/l_i2.png" mode="aspectFit" />
        <image class="fl" style="width: 45rpx" src="/static/deco/l_b.png" mode="aspectFit" />
        <image class="fl" style="width: 22rpx" src="/static/deco/l_r1.png" mode="aspectFit" />
        <image class="fl" style="width: 43rpx" src="/static/deco/l_a.png" mode="aspectFit" />
        <image class="fl" style="width: 35rpx" src="/static/deco/l_r2.png" mode="aspectFit" />
        <image class="fl" style="width: 33rpx" src="/static/deco/l_y.png" mode="aspectFit" />
      </view>
      <image class="deco head-clip" src="/static/deco/catalogue.png" mode="aspectFit" />
    </view>

    <!-- 顶部入口：榜单 / 电台 / 拉片 -->
    <view class="entryrow">
      <view class="entry" hover-class="entryhover" :hover-stay-time="60" @click="goRankHub">
        <view class="ic ic-rank">
          <view class="bar b1"></view>
          <view class="bar b2"></view>
          <view class="bar b3"></view>
        </view>
        <view class="etx">
          <text class="entry-t">榜单</text>
          <text class="entry-s">RANKS</text>
        </view>
      </view>
      <view class="entry cyan" hover-class="entryhover" :hover-stay-time="60" @click="goRadio">
        <view class="ic ic-radio">
          <view class="hp-band"></view>
          <view class="hp-cup l"></view>
          <view class="hp-cup r"></view>
        </view>
        <view class="etx">
          <text class="entry-t">电台</text>
          <text class="entry-s">RADIO</text>
        </view>
      </view>
      <view class="entry magenta" hover-class="entryhover" :hover-stay-time="60" @click="goLapian">
        <view class="ic ic-film">
          <view class="perf l"></view>
          <view class="perf r"></view>
        </view>
        <view class="etx">
          <text class="entry-t">拉片</text>
          <text class="entry-s">FILM LAB</text>
        </view>
      </view>
    </view>

    <!-- 热门节目（跨频道单集） -->
    <view id="podcast-sec" v-if="podEpisodes.length" class="boxcard">
      <view class="boxhead">
        <text class="boxtitle">热门节目</text>
        <text class="boxtag violetbg">PODCAST</text>
        <text class="bsearch" @click="goPodSearch">搜索节目 ›</text>
      </view>
      <scroll-view class="boxscroll" scroll-x :enable-flex="true">
        <view class="boxrow">
          <view
            v-for="(ep, i) in podEpisodes"
            :key="ep.feedUrl + '-' + ep.idx"
            class="epcard"
            hover-class="boxhover"
            :hover-stay-time="60"
            @click="openEpisode(ep)"
          >
            <view class="epcover">
              <image v-if="ep.artwork" class="epc-img" :src="ep.artwork" mode="aspectFill" />
              <text v-else class="epc-g">播</text>
              <view class="epc-play">
                <text class="epc-play-t">▶</text>
              </view>
            </view>
            <text class="epc-title">{{ ep.title }}</text>
            <text class="epc-meta">{{ ep.channel }}</text>
            <text class="epc-sub">{{ ep.duration || ep.date }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 拉片精选（B 站经典电影拉片） -->
    <view v-if="clips.length" class="boxcard">
      <view class="boxhead">
        <text class="boxtitle">拉片精选</text>
        <text class="boxtag">FILM LAB</text>
        <text class="bsearch" @click="goLapian">全部拉片 ›</text>
      </view>
      <scroll-view class="boxscroll" scroll-x :enable-flex="true">
        <view class="boxrow">
          <view
            v-for="c in clips"
            :key="c.bvid"
            class="epcard"
            hover-class="boxhover"
            :hover-stay-time="60"
            @click="openClip(c)"
          >
            <view class="epcover clipcover">
              <image v-if="c.pic" class="epc-img" :src="c.pic" mode="aspectFill" />
              <text v-else class="epc-g">拉</text>
              <view class="epc-play">
                <text class="epc-play-t">▶</text>
              </view>
            </view>
            <text class="epc-title">{{ c.title }}</text>
            <text class="epc-meta">{{ c.author }}</text>
            <text class="epc-sub">{{ fmtPlay(c.play) }} 次观看 · {{ c.duration }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <view class="seg">
      <view
        v-for="s in sorts"
        :key="s"
        class="seg-item"
        :class="{ on: sort === s }"
        @click="pickSort(s)"
      >
        <text>{{ s }}</text>
      </view>
    </view>

    <!-- 类型筛选 -->
    <scroll-view class="chips" scroll-x :enable-flex="true">
      <view class="chips-row">
        <view
          v-for="g in genres"
          :key="g"
          class="chip"
          :class="{ on: genre === g }"
          @click="pickGenre(g)"
        >
          <text>{{ g }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 评分 / 年代 -->
    <scroll-view class="chips" scroll-x :enable-flex="true">
      <view class="chips-row">
        <view
          v-for="r in ratingOptions"
          :key="r.label"
          class="chip small"
          :class="{ on: minRating === r.value }"
          @click="pickRating(r.value)"
        >
          <text>{{ r.label }}</text>
        </view>
        <view class="chip small" :class="{ on: year === '2020 年代' }" @click="toggleYear">
          <text>{{ year || '全部年代' }}</text>
        </view>
      </view>
    </scroll-view>

    <!-- 结果计数（豆瓣式） -->
    <view id="discover-list" class="count">
      <text class="count-t">共 {{ total }} 部影片符合条件</text>
    </view>

    <!-- 首屏骨架：等接口返回前先占位，避免列表空白跳变 -->
    <view v-if="loading && !list.length" class="sk-list">
      <view v-for="i in 3" :key="i" class="sk-row">
        <view class="sk-poster"></view>
        <view class="sk-body">
          <view class="sk-line w70"></view>
          <view class="sk-line w45"></view>
          <view class="sk-line"></view>
          <view class="sk-line w80"></view>
        </view>
      </view>
    </view>

    <!-- 影片列表：海报 + 简要信息，方便找片 -->
    <view v-if="list.length" class="mlist">
      <view
        v-for="m in list"
        :key="m.id"
        class="mrow"
        hover-class="pressed"
        :hover-stay-time="60"
        @click="open(m)"
      >
        <view class="mrow-top">
          <view class="mposter">
            <image v-if="m.poster" class="mp-img" :src="m.poster" mode="aspectFill" lazy-load />
            <text v-else class="mp-g">{{ m.glyph }}</text>
            <view v-if="m.rating" class="mscore">
              <text class="mscore-t">{{ m.rating.toFixed(1) }}</text>
            </view>
          </view>
          <view class="mstills">
            <swiper
              v-if="stills[m.id] && stills[m.id].length"
              class="ms-swiper"
              :circular="true"
              :duration="320"
              indicator-dots
              :indicator-color="'rgba(255, 255, 255, 0.35)'"
              :indicator-active-color="'#FFD400'"
            >
              <swiper-item v-for="(u, ui) in stills[m.id]" :key="ui">
                <image class="ms-img" :src="u" mode="aspectFill" />
              </swiper-item>
            </swiper>
            <view v-else class="ms-ph" :style="{ background: m.colors[0] }">
              <text class="ms-ph-t">STILLS</text>
            </view>
          </view>
        </view>
        <view class="minfo">
          <text class="mtitle">{{ m.title }}</text>
          <text class="mmeta">{{ metaOf(m) }}</text>
          <text class="mov">{{ m.overview }}</text>
        </view>
      </view>
    </view>

    <view v-if="!loading && !list.length" class="empty">
      <text class="empty-t">没有符合条件的电影</text>
      <text class="empty-s">换个类型或评分试试</text>
      <view class="retry" hover-class="pressed" @click="reload">
        <text class="retry-t">重新加载</text>
      </view>
    </view>

    <view class="loadmore">
      <text class="loadmore-t">{{ loading ? 'LOADING…' : '— 第 ' + page + ' 页 —' }}</text>
    </view>

    <!-- 分页：与播客搜索一致的上下页 -->
    <view v-if="totalPages > 1" class="pager">
      <view
        class="pg-btn"
        :class="{ off: page <= 1 }"
        hover-class="pg-hover"
        @click="prevPage"
      >
        <text class="pg-t">‹ 上一页</text>
      </view>
      <text class="pg-info">{{ page }} / {{ totalPages }}</text>
      <view
        class="pg-btn"
        :class="{ off: page >= totalPages }"
        hover-class="pg-hover"
        @click="nextPage"
      >
        <text class="pg-t">下一页 ›</text>
      </view>
    </view>
  </view>
</template>

<script>
import { getDiscovery, getMovieStills, getPodcastEpisodesGrouped } from '@/api/movie'
import { GENRES } from '@/mock/data'
import { FILM_CLIPS } from '@/utils/bili-clips'

const RATINGS = [
  { label: '全部评分', value: 0 },
  { label: '7 分以上', value: 7 },
  { label: '8 分以上', value: 8 },
  { label: '9 分以上', value: 9 }
]

export default {
  components: {},
  data() {
    return {
      statusBar: 0,
      genres: GENRES,
      genre: '全部类型',
      sorts: ['热度', '评分', '最新'],
      sort: '热度',
      ratingOptions: RATINGS,
      minRating: 0,
      year: '',
      list: [],
      total: 0,
      podEpisodes: [],
      stills: {},
      page: 1,
      totalPages: 1,
      loading: false
    }
  },
  computed: {
    // 拉片精选：每部经典片取播放最高的一条，再按播放量排序取前 12
    clips() {
      const all = []
      Object.keys(FILM_CLIPS).forEach((film) => {
        const arr = (FILM_CLIPS[film] || []).slice()
        arr.sort((a, b) => (Number(b.play) || 0) - (Number(a.play) || 0))
        if (arr[0]) all.push(arr[0])
      })
      return all.sort((a, b) => (Number(b.play) || 0) - (Number(a.play) || 0)).slice(0, 12)
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    // 恢复上次的筛选偏好，省得每次重新选
    const pref = uni.getStorageSync('screen_film_pref') || {}
    if (pref.genre) this.genre = pref.genre
    if (pref.sort) this.sort = pref.sort
    if (typeof pref.minRating === 'number') this.minRating = pref.minRating
    this.year = pref.year || ''
    this.load()
    this.loadPods()
  },
  methods: {
    // 顶部入口：榜单 / 电台 / 拉片
    goRankHub() {
      uni.navigateTo({ url: '/pages/rank-hub/rank-hub' })
    },
    goRadio() {
      uni.navigateTo({ url: '/pages/podcast-search/podcast-search' })
    },
    goLapian() {
      // 拉片实验室：经典精选 + 全网实时搜索拉片视频
      uni.navigateTo({ url: '/pages/clips/clips' })
    },
    goPodSearch() {
      uni.navigateTo({ url: '/pages/podcast-search/podcast-search' })
    },
    openEpisode(ep) {
      if (!ep || !ep.feedUrl) return
      uni.navigateTo({
        url:
          '/pages/episode/episode?feed=' +
          encodeURIComponent(ep.feedUrl) +
          '&idx=' + ep.idx
      })
    },
    // 热门单集：每频道取最新 2 集交错混合；失败静默，不影响片库主列表
    async loadPods() {
      // 片库热门单集只取前 8 个频道（全量 52 个会让首屏变慢，频道页才拉全部）
      const groups = await getPodcastEpisodesGrouped(8)
      if (!groups.length) return
      // 每频道前 2 集（最新），按频道轮转交错，打散频道聚簇
      const picked = groups.map((g) =>
        g.episodes.slice(0, 2).map((ep, i) => ({
          feedUrl: g.feedUrl,
          channel: g.channel,
          artwork: g.artwork,
          idx: i,
          title: ep.title,
          duration: ep.duration,
          date: ep.date
        }))
      )
      const mixed = []
      for (let round = 0; ; round++) {
        let added = false
        picked.forEach((arr) => {
          if (arr[round]) {
            mixed.push(arr[round])
            added = true
          }
        })
        if (!added) break
      }
      this.podEpisodes = mixed.slice(0, 16)
    },
    // 影院正在上映已迁移到票房专题页，片库只保留片单与节目
    async load() {
      if (this.loading) return
      this.loading = true
      const res = await getDiscovery({
        genre: this.genre,
        sort: this.sort,
        minRating: this.minRating,
        year: this.year,
        page: this.page
      })
      this.list = res.list
      this.total = res.total || this.list.length
      this.totalPages = res.totalPages || 1
      this.loading = false
      this.loadStills(res.list)
    },
    // 给每部片异步补拉 3 张剧照，海报位变成轮播；拉到前显示海报
    loadStills(list) {
      ;(list || []).forEach((m) => {
        if (!m || !m.id || this.stills[m.id]) return
        getMovieStills(m.id).then((urls) => {
          if (urls && urls.length) {
            this.stills[m.id] = urls
          }
        })
      })
    },
    reload() {
      this.page = 1
      this.list = []
      this.load()
    },
    // 翻页：保持页码，重新请求该页数据后回到列表顶部
    goPage(p) {
      if (this.loading || p < 1 || p > this.totalPages || p === this.page) return
      this.page = p
      this.load()
      this.scrollToList()
    },
    prevPage() {
      this.goPage(this.page - 1)
    },
    nextPage() {
      this.goPage(this.page + 1)
    },
    scrollToList() {
      const q = uni.createSelectorQuery().in(this)
      q.select('#discover-list').boundingClientRect()
      q.selectViewport().scrollOffset()
      q.exec((res) => {
        if (!res || !res[0] || !res[1]) return
        uni.pageScrollTo({ scrollTop: res[1].scrollTop + res[0].top - 16, duration: 0 })
      })
    },
    metaOf(m) {
      return [m.year, m.runtime ? m.runtime + ' min' : '', (m.genres || []).slice(0, 3).join(' / ')]
        .filter(Boolean)
        .join(' · ')
    },
    // 记住筛选组合，下次进片库直接沿用
    savePref() {
      try {
        uni.setStorageSync('screen_film_pref', {
          genre: this.genre,
          sort: this.sort,
          minRating: this.minRating,
          year: this.year
        })
      } catch (e) {
        /* 存储失败不影响筛选 */
      }
    },
    pickSort(s) {
      if (this.sort === s) return
      this.sort = s
      this.savePref()
      this.reload()
    },
    pickGenre(g) {
      if (this.genre === g) return
      this.genre = g
      this.savePref()
      this.reload()
    },
    pickRating(v) {
      if (this.minRating === v) return
      this.minRating = v
      this.savePref()
      this.reload()
    },
    toggleYear() {
      this.year = this.year ? '' : '2020 年代'
      this.savePref()
      this.reload()
    },
    fmtPlay(n) {
      const v = Number(n) || 0
      if (v >= 100000000) return (v / 100000000).toFixed(1).replace(/\.0$/, '') + '亿'
      if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + '万'
      return String(v)
    },
    // 跳 B 站小程序播放；失败复制网页链接兜底
    openClip(c) {
      if (!c || !c.bvid) return
      const copy = () => {
        uni.setClipboardData({
          data: 'https://www.bilibili.com/video/' + c.bvid,
          success() {
            uni.showToast({ title: '已在剪贴板，去浏览器打开即可观看', icon: 'none' })
          }
        })
      }
      if (!c.aid) {
        copy()
        return
      }
      const ts = Date.now()
      uni.navigateToMiniProgram({
        appId: 'wx7564fd5313d24844',
        path:
          'pages/video/video?__preload_=' +
          (ts * 10 + 3) +
          '&__key_=' +
          (ts * 10 + 4) +
          '&avid=' + c.aid,
        envVersion: 'release',
        fail: copy
      })
    },
    open(m) {
      if (m && m.id) {
        uni.navigateTo({ url: '/pages/detail/detail?id=' + m.id })
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  padding-bottom: calc(30rpx + var(--window-bottom, 0px));
}

/* 顶部标题 */
.head {
  position: relative;
  padding: 24rpx 36rpx 0;
  display: flex;
  align-items: center;
}

/* 报头：拼贴字母拼出 FILM LIBRARY（素材库·复古拼贴字母） */
.filmlib {
  display: flex;
  align-items: flex-end;
}

.fl {
  height: 50rpx;
  flex: none;
  margin-right: 3rpx;
}

.fl-gap {
  width: 16rpx;
  flex: none;
}

/* 片库页头的旧书目录剪报（素材库·复古报纸拼贴） */
.head-clip {
  right: 26rpx;
  top: 34rpx;
  width: 230rpx;
  height: 46rpx;
  transform: rotate(-4deg);
  opacity: 0.95;
}

/* 剪报本身是彩色的，午夜场不参与线稿反色 */
.theme-night .head-clip {
  filter: none;
}

/* 结果计数 */
.count {
  padding: 24rpx 36rpx 0;
}

.boxtag.cyanbg {
  background: $cyan;
}

.boxtag.violetbg {
  background: $violet;
}

/* 热门单集 / 拉片卡 */
.epcard {
  flex: none;
  width: 168rpx;
  margin-right: 16rpx;
}

.epcard:last-child {
  margin-right: 0;
}

.epcover {
  position: relative;
  width: 168rpx;
  height: 168rpx;
  border: 4rpx solid $ink;
  border-radius: 18rpx;
  overflow: hidden;
  background: $violet;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-2deg);
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}

/* 拉片卡封面底色用品红，呼应顶部「拉片」入口 */
.clipcover {
  background: $magenta;
}

.epc-img {
  width: 100%;
  height: 100%;
}

.epc-g {
  font-size: 54rpx;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.7);
}

.epc-play {
  position: absolute;
  right: 8rpx;
  bottom: 8rpx;
  width: 38rpx;
  height: 38rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $yellow;
  border: 3rpx solid $ink;
  border-radius: 50%;
}

.epc-play-t {
  font-size: 19rpx;
  font-weight: 900;
  color: $ink;
  margin-left: 3rpx;
}

.epc-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 8rpx;
  font-size: 18rpx;
  font-weight: 900;
  line-height: 1.4;
  color: $ink;
  min-height: 50rpx;
}

.epc-meta {
  display: block;
  margin-top: 4rpx;
  font-size: 16rpx;
  font-weight: 900;
  color: $violet;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.epc-sub {
  display: block;
  margin-top: 3rpx;
  font-family: $font-mono;
  font-size: 15rpx;
  font-weight: 700;
  color: #8a8377;
}

/* 板块头搜索入口 */
.bsearch {
  margin-left: auto;
  font-size: 20rpx;
  font-weight: 900;
  color: $violet;
}

/* 顶部入口：榜单 / 电台 / 拉片 */
.entryrow {
  display: flex;
  padding: 24rpx 36rpx 0;
}

.entry {
  flex: 1;
  height: 118rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $yellow;
  border: 4rpx solid $ink;
  border-radius: 16rpx;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
  margin-right: 18rpx;
}

.entry:last-child {
  margin-right: 0;
}

.entry.magenta {
  background: $magenta;
}

.entry.cyan {
  background: $cyan;
}

.entryhover {
  transform: translate(2rpx, 2rpx);
  box-shadow: 2rpx 2rpx 0 rgba(20, 17, 16, 0.85);
}

/* 入口图标：纯 CSS 线稿，随主题取 $ink */
.ic {
  flex: none;
  margin-right: 14rpx;
}

/* 榜单：三根递增柱 */
.ic-rank {
  width: 40rpx;
  height: 40rpx;
  display: flex;
  align-items: flex-end;
}

.bar {
  width: 10rpx;
  margin-right: 5rpx;
  background: $ink;
  border-radius: 2rpx;
}

.bar:last-child {
  margin-right: 0;
}

.b1 {
  height: 20rpx;
}

.b2 {
  height: 30rpx;
}

.b3 {
  height: 40rpx;
}

/* 电台：耳机 */
.ic-radio {
  position: relative;
  width: 44rpx;
  height: 32rpx;
}

.ic-radio .hp-band {
  position: absolute;
  left: 0;
  top: 0;
  width: 44rpx;
  height: 24rpx;
  border: 4rpx solid $ink;
  border-bottom: 0;
  border-radius: 24rpx 24rpx 0 0;
  box-sizing: border-box;
}

.ic-radio .hp-cup {
  position: absolute;
  bottom: 0;
  width: 13rpx;
  height: 17rpx;
  background: $ink;
  border-radius: 4rpx;
}

.ic-radio .hp-cup.l {
  left: 0;
}

.ic-radio .hp-cup.r {
  right: 0;
}

/* 拉片：胶片条 */
.ic-film {
  position: relative;
  width: 44rpx;
  height: 34rpx;
  border: 4rpx solid $ink;
  border-radius: 6rpx;
}

.ic-film .perf {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 7rpx;
  background: repeating-linear-gradient(to bottom, $ink 0 5rpx, transparent 5rpx 11rpx);
}

.ic-film .perf.l {
  left: 4rpx;
}

.ic-film .perf.r {
  right: 4rpx;
}

.etx {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.entry-t {
  font-size: 32rpx;
  font-weight: 900;
  color: $ink;
  letter-spacing: 4rpx;
}

.entry-s {
  margin-top: 6rpx;
  font-family: $font-mono;
  font-size: 15rpx;
  font-weight: 800;
  color: rgba(20, 17, 16, 0.55);
}

/* 卡片板块（热门节目 / 拉片精选共用） */
.boxcard {
  margin: 20rpx 36rpx 0;
  background: $white;
  border: $bd;
  border-radius: 20rpx;
  padding: 20rpx 0 14rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.85);
}

.boxhead {
  display: flex;
  align-items: center;
  padding: 0 22rpx;
}

.boxtitle {
  font-size: 30rpx;
  font-weight: 900;
  letter-spacing: -1rpx;
  color: $ink;
}

.boxtag {
  margin-left: 14rpx;
  font-family: $font-mono;
  font-size: 15rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  background: $magenta;
  color: $white;
  padding: 4rpx 10rpx;
  border-radius: 8rpx;
  transform: rotate(-2deg);
}

.boxscroll {
  width: 100%;
  margin-top: 18rpx;
}

.boxrow {
  display: flex;
  padding: 12rpx 22rpx 2rpx;
}

.boxhover {
  transform: translate(2rpx, 2rpx);
  box-shadow: 2rpx 2rpx 0 rgba(20, 17, 16, 0.85);
}

.count-t {
  font-size: 22rpx;
  font-weight: 700;
  color: #9a9384;
}

/* 排序三段式 */
.seg {
  display: flex;
  margin: 28rpx 36rpx 0;
  background: $white;
  border: $bd;
  border-radius: 999rpx;
  padding: 6rpx;
  box-shadow: $shadow-sm;
}

.seg-item {
  flex: 1;
  text-align: center;
  padding: 14rpx 0;
  border-radius: 999rpx;
  font-size: 25rpx;
  font-weight: 700;
  color: #8a8377;
}

.seg-item.on {
  background: $ink;
  color: $yellow;
  font-weight: 900;
}

/* 筛选 chips */
.chips {
  width: 100%;
  margin-top: 20rpx;
  white-space: nowrap;
}

.chips-row {
  display: flex;
  padding: 0 36rpx;
}

.chip {
  flex: none;
  padding: 12rpx 28rpx;
  border: 4rpx solid $ink;
  border-radius: 999rpx;
  background: $white;
  font-size: 23rpx;
  font-weight: 800;
  color: $ink;
  margin-right: 14rpx;
}

.chip.on {
  background: $cyan;
  box-shadow: 5rpx 5rpx 0 $ink;
}

.chip.small {
  padding: 8rpx 22rpx;
  font-size: 21rpx;
}

/* 影片列表 */
.mlist {
  padding: 10rpx 36rpx 0;
}

/* 首屏骨架 */
.sk-list {
  padding: 10rpx 36rpx 0;
}

.sk-row {
  display: flex;
  padding: 26rpx 0;
  border-bottom: 4rpx dashed rgba(20, 17, 16, 0.08);
}

.sk-poster {
  width: 168rpx;
  height: 240rpx;
  border-radius: 12rpx;
  background: var(--gray-2);
  animation: skPulse 1.1s ease-in-out infinite;
}

.sk-body {
  flex: 1;
  margin-left: 22rpx;
  padding-top: 6rpx;
}

.sk-line {
  height: 24rpx;
  margin-bottom: 18rpx;
  border-radius: 8rpx;
  background: var(--gray-2);
  animation: skPulse 1.1s ease-in-out infinite;
}

.sk-line.w70 {
  width: 70%;
}

.sk-line.w45 {
  width: 45%;
}

.sk-line.w80 {
  width: 80%;
}

@keyframes skPulse {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}

.mrow {
  position: relative;
  padding: 26rpx 0;
  border-bottom: 4rpx dashed rgba(20, 17, 16, 0.16);
}

.mrow:last-child {
  border-bottom: none;
}

/* 卡片上部：海报 + 剧照轮播并排 */
.mrow-top {
  display: flex;
}

.mposter {
  position: relative;
  width: 150rpx;
  height: 212rpx;
  flex: none;
  border: 4rpx solid $ink;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 5rpx 5rpx 0 rgba(20, 17, 16, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
}

.mp-img {
  width: 100%;
  height: 100%;
}

.mp-g {
  font-size: 52rpx;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.85);
}

.mscore {
  position: absolute;
  left: 8rpx;
  bottom: 8rpx;
  background: $yellow;
  border: 3rpx solid $ink;
  border-radius: 10rpx;
  padding: 2rpx 10rpx;
  transform: rotate(-3deg);
}

.mscore-t {
  font-family: $font-mono;
  font-size: 21rpx;
  font-weight: 800;
  color: $ink;
}

.minfo {
  margin-top: 18rpx;
}

/* 剧照轮播：海报右侧横向大图，手动滑动 */
.mstills {
  flex: 1;
  min-width: 0;
  height: 212rpx;
  margin-left: 20rpx;
  border: 4rpx solid $ink;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 5rpx 5rpx 0 rgba(20, 17, 16, 0.85);
  background: #e8e0cf;
}

.mtitle {
  display: block;
  font-size: 29rpx;
  font-weight: 900;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mmeta {
  display: block;
  margin-top: 6rpx;
  font-size: 21rpx;
  font-weight: 700;
  color: #8a8377;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mov {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 12rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #4a443d;
}

.ms-swiper {
  width: 100%;
  height: 100%;
}

.ms-img {
  width: 100%;
  height: 100%;
}

.ms-ph {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ms-ph-t {
  font-family: $font-mono;
  font-size: 20rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  color: rgba(255, 255, 255, 0.75);
}

.empty {
  padding: 90rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.empty-t {
  font-size: 28rpx;
  font-weight: 900;
  color: $ink;
}

.empty-s {
  margin-top: 10rpx;
  font-size: 22rpx;
  color: #9a9384;
}

.retry {
  margin-top: 30rpx;
  background: $ink;
  border: $bd;
  border-radius: 999rpx;
  padding: 16rpx 52rpx;
  box-shadow: 6rpx 6rpx 0 $magenta;
}

.retry-t {
  font-size: 24rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $yellow;
}

.loadmore {
  text-align: center;
  padding: 16rpx 0 0;
}

.loadmore-t {
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  color: #b3ab9c;
  letter-spacing: 3rpx;
}

/* 分页（与播客搜索一致） */
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 16rpx 36rpx 50rpx;
}

.pg-btn {
  padding: 14rpx 26rpx;
  border: $bd-thin;
  border-radius: 999rpx;
  background: $white;
  box-shadow: $shadow-xs;
}

.pg-btn.off {
  opacity: 0.35;
  box-shadow: none;
}

.pg-hover {
  transform: translate(2rpx, 2rpx);
  box-shadow: none;
}

.pg-t {
  font-size: 23rpx;
  font-weight: 800;
  color: $ink;
}

.pg-info {
  margin: 0 28rpx;
  font-family: $font-mono;
  font-size: 22rpx;
  font-weight: 700;
  color: #8a8377;
}

.pressed {
  opacity: 0.9;
}

/* ===== 午夜场主题局部校正 ===== */
.theme-night .hsub,
.theme-night .seg-item.on,
.theme-night .retry {
  background: $paper;
  color: $yellow;
  box-shadow: inset 0 0 0 2rpx $ink;
}

.theme-night .chip.on,
.theme-night .mscore-t {
  color: #10100e;
}

.theme-night .mrow {
  border-color: rgba(240, 234, 223, 0.16);
}

/* ===== 午夜场扫尾（浅色主题不受影响） ===== */
/* 顶部三张彩底磁贴（榜单/电台/拉片）：$ink 文字/图标/描边夜间翻米白，彩底上看不清
   → 三张统一锁回墨色（病根1），保持「墨字 + 彩底」的孟菲斯观感 */
.theme-night .entry {
  border-color: #141110;
}
.theme-night .entry-t {
  color: #141110;
}
/* 榜单：三根递增柱 */
.theme-night .bar {
  background: #141110;
}
/* 电台：耳机 */
.theme-night .hp-band {
  border-color: #141110;
}
.theme-night .hp-cup {
  background: #141110;
}
/* 拉片：胶片条 */
.theme-night .ic-film {
  border-color: #141110;
}
.theme-night .perf {
  background: repeating-linear-gradient(to bottom, #141110 0 5rpx, transparent 5rpx 11rpx);
}
/* 播放角标 / 评分贴：黄底 + $ink 文字描边，锁墨（病根1） */
.theme-night .epc-play {
  border-color: #141110;
}
.theme-night .epc-play-t {
  color: #141110;
}
.theme-night .mscore {
  border-color: #141110;
}
/* 板块标签 $white 作文字色，夜间翻深 → 锁白 */
.theme-night .boxtag {
  color: #fff;
}
/* 选中 chip：$ink 硬投影夜间变刺眼米白块，锁墨 */
.theme-night .chip.on {
  box-shadow: 5rpx 5rpx 0 #141110;
}
/* 剧情简介写死深灰字 → 米白系（病根3） */
.theme-night .mov {
  color: #cfc7b8;
}
/* 剧照位写死的浅米底 → 深卡，硬投影同步翻米白（病根4/3） */
.theme-night .mstills {
  background: var(--white);
  box-shadow: 5rpx 5rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .mposter {
  box-shadow: 5rpx 5rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .entry,
.theme-night .epcover {
  box-shadow: 4rpx 4rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .boxcard {
  box-shadow: 6rpx 6rpx 0 rgba(240, 234, 223, 0.25);
}
</style>
