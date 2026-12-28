<template>
  <view class="page" :class="themeClass">
    <view class="blob blob-a"></view>
    <view class="blob blob-b"></view>
    <view class="grain"></view>

    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="nav">
      <view class="brand">
        <view class="brand-en">
          <image class="bl w15" src="/static/deco/l_s.png" mode="aspectFit" />
          <image class="bl w19" src="/static/deco/l_c.png" mode="aspectFit" />
          <image class="bl w13" src="/static/deco/l_r.png" mode="aspectFit" />
          <image class="bl w15" src="/static/deco/l_e1.png" mode="aspectFit" />
          <image class="bl w19" src="/static/deco/l_e2.png" mode="aspectFit" />
          <image class="bl w17" src="/static/deco/l_n.png" mode="aspectFit" />
        </view>
      </view>
      <view class="icon-btn" hover-class="pressed" @click="goSearch">
        <view class="mag"></view>
      </view>
    </view>

    <view class="searchbar" hover-class="pressed" @click="goSearch">
      <view class="mag dark"></view>
      <text class="ph">搜索电影、演员、导演</text>
    </view>

    <swiper
      class="hero"
      circular
      :autoplay="true"
      :interval="4500"
      :duration="420"
      @change="onSwiper"
    >
      <swiper-item v-for="(m, i) in home.hero" :key="m.id">
        <view class="hero-card" :class="{ 'on-img': m.backdrop }" :style="{ background: grad(m) }" @click="openHero(i)">
          <image
            v-if="m.backdrop"
            class="hero-img"
            :src="m.backdrop"
            mode="aspectFill"
          />
          <view class="hero-shade"></view>
          <view class="halftone"></view>
          <view class="ring"></view>
          <text v-if="!m.backdrop" class="hero-ghost">{{ m.glyph }}</text>

          <view class="hero-score">
            <text class="hs-num">{{ m.rating || '—' }}</text>
            <text class="hs-label">TMDB</text>
          </view>

          <view class="hero-body">
            <text class="hero-kicker">正在热映 · NOW SHOWING</text>
            <text class="hero-title">{{ m.title }}</text>
            <text class="hero-en">{{ m.originalTitle }}</text>
            <text class="hero-meta">{{ metaOf(m) }}</text>
            <view class="hero-actions">
              <view class="btn-primary" hover-class="pressed" @click.stop="openHero(i)">
                查看详情
              </view>
              <view class="btn-ghost" hover-class="pressed" @click.stop="onFav(m)">
                {{ isFav(m.id) ? '已收藏' : '收藏' }}
              </view>
            </view>
          </view>
        </view>
      </swiper-item>
    </swiper>

    <view class="dots">
      <view
        v-for="(m, i) in home.hero"
        :key="m.id"
        class="dot"
        :class="{ on: i === heroIndex }"
      ></view>
    </view>

    <section-title title="正在热映" icon="/static/deco/motif_sparkle.png" more="ALL →" @more="goDiscovery" />
    <scroll-view class="hscroll" scroll-x :enable-flex="true">
      <view class="hrow">
        <view v-for="m in home.now" :key="m.id" class="hcell">
          <poster-card :movie="m" layout="row" @pick="onPick" />
        </view>
      </view>
    </scroll-view>

    <section-title title="即将上映" icon="/static/deco/motif_comets.png" more="SOON →" @more="goDiscovery" />
    <scroll-view class="hscroll" scroll-x :enable-flex="true">
      <view class="hrow">
        <view v-for="m in home.upcoming" :key="m.id" class="hcell">
          <poster-card :movie="m" layout="row" @pick="onPick" />
        </view>
      </view>
    </scroll-view>

    <section-title title="榜单" icon="/static/deco/motif_star4.png" more="全部榜单 →" @more="goRankHub" />
    <scroll-view class="hscroll" scroll-x :enable-flex="true">
      <view class="hrow">
        <view
          v-for="(r, i) in rankCards"
          :key="r.key"
          class="rank-cell"
          :style="{ background: r.color }"
          hover-class="pressed"
          :hover-stay-time="60"
          @click="openRank(r)"
        >
          <image
            v-if="r.cover"
            class="rank-cover"
            :src="r.cover"
            mode="aspectFill"
            @error="fixRankCover(i)"
          />
          <view class="rank-shade"></view>
          <view class="rank-info">
            <text class="rank-name">{{ r.name }}</text>
            <text class="rank-en">{{ r.en }}</text>
            <text v-if="r.topTitle" class="rank-top">No.1 {{ r.topTitle }}</text>
            <text v-else class="rank-top">DOUBAN →</text>
          </view>
        </view>
        <view class="rank-cell more" hover-class="pressed" @click="goRankHub">
          <text class="rcm-t">全部</text>
          <text class="rcm-t2">榜单</text>
          <text class="rcm-arrow">→</text>
        </view>
      </view>
    </scroll-view>

    <section-title title="猫眼票房榜" icon="/static/deco/motif_spiral.png" more="票房分析 →" @more="goBoxOffice" />
    <view class="bchart">
      <view class="bchart-head">
        <view class="bchart-tabs">
          <view
            v-for="t in boxTabs"
            :key="t.k"
            class="bchart-tab"
            :class="{ on: boxMode === t.k }"
            hover-class="pressed"
            :hover-stay-time="60"
            @click="switchBoxMode(t.k)"
          >
            <text class="bchart-tab-t">{{ t.label }}</text>
          </view>
        </view>
        <text v-if="boxDate" class="bchart-date">{{ boxDate }}</text>
      </view>
      <view class="bchart-body">
        <!-- 榜单条：序号 + 片名 + 等比数据条，片名过长自动换行 -->
        <view v-if="boxData.length" class="brank">
          <view
            v-for="(b, i) in boxData"
            :key="i"
            class="brow"
            hover-class="brow-hover"
            :hover-stay-time="60"
            @click="openBox(b)"
          >
            <text class="brow-rank" :class="{ top: i < 3 }">{{ i + 1 }}</text>
            <view class="brow-main">
              <view class="brow-line">
                <text class="brow-name">{{ b.nm }}</text>
                <text class="brow-val">{{ b.val }}{{ boxUnit }}</text>
              </view>
              <view class="brow-track">
                <view class="brow-bar" :style="{ width: b.pct + '%' }"></view>
              </view>
            </view>
          </view>
        </view>
        <view v-else class="bchart-empty">
          <text class="bchart-empty-t">票房数据加载中…</text>
        </view>
      </view>
      <text class="bchart-hint">数据来源：猫眼专业版 · 点击条目查看影片详情</text>
      <view class="bchart-more" hover-class="pressed" :hover-stay-time="60" @click="goBoxOffice">
        <text class="bchart-more-t">进入票房专题 ›</text>
      </view>
    </view>

    <section-title title="同城观影" icon="/static/deco/motif_swoosh.png" more="观影团 →" @more="goLocal" />
    <view class="localcard" hover-class="pressed" :hover-stay-time="60" @click="goLocal">
      <view class="localcard-l">
        <text class="localcard-t">本地观影团</text>
        <text class="localcard-s">实时名录 · 头像 / 活动数 / 会员数 · 数据来自小萝卜报名</text>
      </view>
      <view class="localcard-btn">
        <text class="localcard-btn-t">查看</text>
      </view>
    </view>

    <section-title title="影院正在上映" icon="/static/deco/motif_sparkle.png" more="票房榜 →" @more="goBoxOffice" />
    <scroll-view v-if="nowList.length" class="theater" scroll-x :enable-flex="true">
      <view class="throw">
        <view
          v-for="m in nowList"
          :key="m.id"
          class="thitem"
          hover-class="pressed"
          :hover-stay-time="60"
          @click="openNow(m)"
        >
          <view class="thposter" :style="{ background: (m.colors && m.colors[0]) || '#ccc' }">
            <image v-if="m.poster" class="thimg" :src="m.poster" mode="aspectFill" />
            <text v-else class="thglyph">{{ m.glyph }}</text>
            <view v-if="m.rating" class="thscore">
              <text class="thscore-t">{{ m.rating.toFixed(1) }}</text>
            </view>
          </view>
          <text class="thname">{{ m.title }}</text>
          <view class="thbtn" hover-class="pressed" :hover-stay-time="60" @click.stop="buyNow(m)">
            <text class="thbtn-t">购票</text>
          </view>
        </view>
      </view>
    </scroll-view>

    <image class="deco foot-divider" src="/static/deco/divider.png" mode="aspectFit" />
    <view class="foot">SCREEN v1.0 · 35MM FILM CLUB</view>
  </view>
</template>

<script>
import PosterCard from '@/components/poster-card/poster-card.vue'
import SectionTitle from '@/components/section-title/section-title.vue'
import { getHome, RANK_GROUPS, getRankCover, getBoxDaily, getNowPlayingCN, searchMovies, findTmdbByTitle } from '@/api/movie'
import { openMaoyanTicket, copyMaoyanTicket } from '@/utils/maoyan'
import { toggleFavorite, isFavorite } from '@/store'

export default {
  components: { PosterCard, SectionTitle },
  data() {
    return {
      statusBar: 0,
      heroIndex: 0,
      home: { hero: [], now: [], upcoming: [], trending: [] },
      rankCards: RANK_GROUPS.reduce(
        (a, g) => a.concat(g.ranks.map((r) => ({ ...r, cover: '', topTitle: '' }))),
        []
      ).slice(0, 6),
      // 猫眼票房榜图表
      boxTabs: [
        { k: 'y', label: '昨日票房' },
        { k: 'total', label: '累计票房' }
      ],
      boxMode: 'y',
      boxList: [],
      // 柱状图数据：nm 片名、val 数值、pct 柱高百分比
      boxData: [],
      boxDate: '',
      boxUnit: '万元',
      // 影院正在上映（购票）
      nowList: []
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.load()
    this.loadRankCovers()
    this.loadBox()
    this.loadNow()
  },
  methods: {
    async load() {
      this.home = await getHome()
    },
    // 分享首页：应用级转发，答辩演示可直接展示
    onShareAppMessage() {
      return {
        title: '影外 BEYOND SCREEN · 电影资讯与观影档案',
        path: '/pages/index/index'
      }
    },
    onShareTimeline() {
      return { title: '影外 BEYOND SCREEN · 电影资讯与观影档案' }
    },
    metaOf(m) {
      return [m.year, (m.genres || []).join(' / '), m.runtime ? m.runtime + ' min' : '']
        .filter(Boolean)
        .join(' · ')
    },
    grad(m) {
      const c = m.colors || ['#FF2D7A', '#7B4DFF']
      return `linear-gradient(150deg, ${c[0]} 0%, ${c[1]} 100%)`
    },
    onSwiper(e) {
      this.heroIndex = e.detail.current
    },
    open(id) {
      if (!id) return
      uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
    },
    // 轮播点击：用索引直接取数据，避免小程序事件闭包传参丢失
    openHero(i) {
      const m = (this.home.hero || [])[i]
      if (m && m.id) {
        this.open(m.id)
      }
    },
    onPick(m) {
      this.open(m.id)
    },
    onFav(m) {
      const added = toggleFavorite(m)
      uni.showToast({ title: added ? '已加入收藏' : '已取消收藏', icon: 'none' })
    },
    isFav(id) {
      return isFavorite(id)
    },
    goSearch() {
      uni.navigateTo({ url: '/pages/search/search' })
    },
    goDiscovery() {
      uni.switchTab({ url: '/pages/discovery/discovery' })
    },
    goRankHub() {
      uni.navigateTo({ url: '/pages/rank-hub/rank-hub' })
    },
    openRank(r) {
      let url = '/pages/rank/rank?title=' + encodeURIComponent(r.name)
      if (r.tmdb) url += '&tmdb=' + encodeURIComponent(r.tmdb)
      else if (r.col) url += '&col=' + r.col
      else url += '&cat=' + encodeURIComponent(r.cat || '热门') + '&type=' + encodeURIComponent(r.type || '全部')
      uni.navigateTo({ url })
    },
    loadRankCovers() {
      // 只给首页展示的前 6 个榜单拉封面
      this.rankCards.forEach((r, i) => {
        getRankCover(r).then(({ cover, topTitle }) => {
          this.rankCards[i].cover = cover
          this.rankCards[i].topTitle = topTitle
        })
      })
    },
    // 封面加载失败：清掉坏图，再用片名查 TMDB 兜底
    async fixRankCover(i) {
      const r = this.rankCards[i]
      if (!r || r.coverTried) {
        if (r) r.cover = ''
        return
      }
      r.coverTried = true
      r.cover = ''
      if (!r.topTitle) return
      const hit = await findTmdbByTitle(r.topTitle)
      if (hit && hit.poster) this.rankCards[i].cover = hit.poster
    },
    async loadBox() {
      const list = await getBoxDaily()
      this.boxList = list || []
      // 猫眼返回的 date 是各片上映日期，不是榜单日期；
      // 榜里的 yBox 是昨日票房，所以日期取昨天，而不是今天
      const d = new Date(Date.now() - 86400000)
      this.boxDate = d.getMonth() + 1 + '月' + d.getDate() + '日'
      this.buildBoxChart()
    },
    switchBoxMode(k) {
      if (this.boxMode === k) return
      this.boxMode = k
      this.buildBoxChart()
    },
    // 构建竖向柱状图数据（按榜单顺序，柱高按最大值等比换算）
    buildBoxChart() {
      const key = this.boxMode === 'total' ? 'totalBox' : 'yBox'
      // 累计模式按累计金额降序取前 8，否则按猫眼昨日榜顺序
      const base =
        this.boxMode === 'total'
          ? this.boxList
              .slice()
              .sort((a, b) => (Number(b.totalBox) || 0) - (Number(a.totalBox) || 0))
          : this.boxList
      const list = base.slice(0, 8)
      const raw = list.map((b) => Number(b[key]) || 0)
      const max = Math.max.apply(null, raw.concat([0]))
      // 累计票房常达数亿：超过 1 亿（10000 万）改用「亿」，避免数字过长
      const useYi = max >= 10000
      this.boxUnit = useYi ? '亿元' : '万元'
      const vals = raw.map((v) => (useYi ? Number((v / 10000).toFixed(2)) : Math.round(v)))
      const top = Math.max.apply(null, vals.concat([0])) || 1
      this.boxData = list.map((b, i) => ({
        nm: b.nm,
        val: vals[i],
        // 最低保留 3%，避免数值过小时柱条不可见
        pct: Math.max(3, Math.round((vals[i] / top) * 100))
      }))
    },
    // 点击票房影片：按片名搜 TMDB 进详情（猫眼 id 与 TMDB id 不通）
    async openBox(b) {
      if (!b || !b.nm) return
      uni.showLoading({ title: '查找中…' })
      try {
        const list = await searchMovies(b.nm)
        uni.hideLoading()
        if (list && list.length) {
          uni.navigateTo({ url: '/pages/detail/detail?id=' + list[0].id })
        } else {
          uni.showToast({ title: '未找到该片详情', icon: 'none' })
        }
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: '未找到该片详情', icon: 'none' })
      }
    },
    // 「票房分析 →」进入票房专题页（图表 + 排名表格 + 上映日历）
    goBoxOffice() {
      uni.navigateTo({ url: '/pages/boxoffice/boxoffice' })
    },
    // 同城观影：本地观影俱乐部名录（数据来自小萝卜报名）
    goLocal() {
      uni.navigateTo({ url: '/pages/local/local' })
    },
    // 影院正在上映（购票）
    async loadNow() {
      const list = await getNowPlayingCN()
      if (list) this.nowList = list
    },
    openNow(m) {
      if (m && m.id) uni.navigateTo({ url: '/pages/detail/detail?id=' + m.id })
    },
    // 购票：对上猫眼影片 id 就直达该片购票页，否则打开猫眼首页 / 复制直达链接
    buyNow(m) {
      openMaoyanTicket(m)
    },
    copyBuyLink(m) {
      copyMaoyanTicket(m)
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  padding-bottom: calc(40rpx + var(--window-bottom, 0px));
  position: relative;
  overflow: hidden;
}

/* 背景几何装饰 */
.blob {
  position: fixed;
  border-radius: 50%;
  z-index: 0;
  pointer-events: none;
}

.blob-a {
  width: 520rpx;
  height: 520rpx;
  background: $magenta;
  opacity: 0.12;
  left: -180rpx;
  top: -120rpx;
}

.blob-b {
  width: 640rpx;
  height: 640rpx;
  background: $cyan;
  opacity: 0.12;
  right: -220rpx;
  bottom: -260rpx;
}

/* 顶栏 */
.nav {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 36rpx 8rpx;
}

.brand {
  display: flex;
  align-items: center;
}

/* 报头：杂志剪贴字母拼出的 SCREEN（素材库·复古拼贴字母） */
.brand-en {
  display: flex;
  align-items: center;
  height: 52rpx;
}

.bl {
  height: 52rpx;
  flex: none;
  margin-right: 3rpx;
}

.bl.w13 {
  width: 25rpx;
}

.bl.w15 {
  width: 29rpx;
}

.bl.w17 {
  width: 34rpx;
}

.bl.w19 {
  width: 38rpx;
}

.icon-btn {
  width: 70rpx;
  height: 70rpx;
  border: $bd;
  border-radius: 22rpx;
  background: $white;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 用 CSS 画放大镜，避免依赖图标字体 */
.mag {
  width: 22rpx;
  height: 22rpx;
  border: 5rpx solid $ink;
  border-radius: 50%;
  position: relative;
}

.mag::after {
  content: '';
  position: absolute;
  width: 12rpx;
  height: 5rpx;
  background: $ink;
  right: -13rpx;
  bottom: -4rpx;
  transform: rotate(45deg);
  border-radius: 4rpx;
}

.mag.dark {
  border-color: $ink;
}

/* 搜索条 */
.searchbar {
  position: relative;
  z-index: 2;
  margin: 16rpx 36rpx 0;
  height: 84rpx;
  border: $bd;
  border-radius: 26rpx;
  background: $white;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  padding: 0 26rpx;
}

.ph {
  flex: 1;
  margin-left: 16rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: #8a8377;
}

/* 头图轮播 */
.hero {
  position: relative;
  z-index: 2;
  margin: 22rpx 36rpx 0;
  height: 640rpx;
  border: $bd;
  border-radius: 38rpx;
  overflow: hidden;
  box-shadow: $shadow;
}

.hero-card {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.hero-img {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

.hero-shade {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    180deg,
    rgba(20, 17, 16, 0.05) 30%,
    rgba(20, 17, 16, 0.72) 100%
  );
  z-index: 1;
}

/* 有真实图片时文字换白，保证可读性 */
.hero-card.on-img .hero-title {
  color: #ffffff;
  text-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.85);
}

.hero-card.on-img .hero-meta {
  color: rgba(255, 255, 255, 0.92);
}

.halftone {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background-image: radial-gradient(rgba(20, 17, 16, 0.55) 1.4px, transparent 1.5px);
  background-size: 8px 8px;
  opacity: 0.16;
  z-index: 1;
}

.ring {
  position: absolute;
  right: -100rpx;
  top: -100rpx;
  width: 340rpx;
  height: 340rpx;
  border-radius: 50%;
  border: 18rpx solid rgba(20, 17, 16, 0.12);
  z-index: 2;
}

.hero-ghost {
  position: absolute;
  right: 20rpx;
  top: 120rpx;
  font-size: 300rpx;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.18);
  -webkit-text-stroke: 3rpx rgba(20, 17, 16, 0.25);
  line-height: 1;
  z-index: 2;
}

.hero-score {
  position: absolute;
  top: 26rpx;
  right: 26rpx;
  z-index: 4;
  background: $magenta;
  border: $bd;
  border-radius: 20rpx;
  padding: 10rpx 18rpx;
  box-shadow: $shadow-sm;
  transform: rotate(7deg);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.hs-num {
  font-family: $font-mono;
  font-size: 44rpx;
  font-weight: 800;
  color: #fff;
  line-height: 1;
}

.hs-label {
  font-family: $font-mono;
  font-size: 15rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: #fff;
  margin-top: 2rpx;
}

.hero-body {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 42rpx;
  z-index: 3;
}

.hero-kicker {
  display: inline-block;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 3rpx;
  background: $ink;
  color: $yellow;
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
  margin-bottom: 18rpx;
}

.hero-title {
  display: block;
  font-size: 78rpx;
  font-weight: 900;
  letter-spacing: -4rpx;
  line-height: 1;
  color: $ink;
  text-shadow: 6rpx 6rpx 0 #fff;
}

.hero-en {
  display: inline-block;
  margin-top: 16rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  letter-spacing: 4rpx;
  background: $white;
  border: 4rpx solid $ink;
  padding: 4rpx 12rpx;
  color: $ink;
}

.hero-meta {
  display: block;
  margin-top: 16rpx;
  font-size: 22rpx;
  font-weight: 700;
  color: rgba(20, 17, 16, 0.78);
}

.hero-actions {
  display: flex;
  align-items: center;
  margin-top: 28rpx;
}

.btn-primary {
  height: 78rpx;
  padding: 0 46rpx;
  border-radius: 999rpx;
  border: $bd;
  background: $ink;
  color: $yellow;
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  display: flex;
  align-items: center;
  box-shadow: 8rpx 8rpx 0 $magenta;
}

.btn-ghost {
  height: 78rpx;
  padding: 0 34rpx;
  border-radius: 999rpx;
  border: $bd;
  background: $white;
  color: $ink;
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  display: flex;
  align-items: center;
  margin-left: 18rpx;
  box-shadow: $shadow-sm;
}

.dots {
  display: flex;
  justify-content: center;
  padding-top: 22rpx;
  position: relative;
  z-index: 2;
}

.dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  border: 4rpx solid $ink;
  background: $white;
  margin: 0 6rpx;
}

.dot.on {
  background: $magenta;
}

/* 横滑 */
.hscroll {
  position: relative;
  z-index: 2;
  width: 100%;
  white-space: nowrap;
}

.hrow {
  display: flex;
  padding: 6rpx 36rpx 16rpx;
}

.hcell {
  flex: none;
  margin-right: 24rpx;
}

/* 榜单卡 */
.rank-cell {
  position: relative;
  flex: none;
  width: 300rpx;
  height: 400rpx;
  border: 4rpx solid $ink;
  border-radius: 26rpx;
  overflow: hidden;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.9);
}

.rank-cover {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}

.rank-shade {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(180deg, rgba(20, 17, 16, 0.06) 24%, rgba(20, 17, 16, 0.8) 100%);
}

.rank-info {
  position: absolute;
  left: 20rpx;
  right: 20rpx;
  bottom: 20rpx;
}

.rank-name {
  display: block;
  font-size: 30rpx;
  font-weight: 900;
  color: #fff;
  text-shadow: 3rpx 3rpx 0 rgba(20, 17, 16, 0.85);
}

.rank-en {
  display: block;
  margin-top: 6rpx;
  font-family: $font-mono;
  font-size: 15rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: rgba(255, 255, 255, 0.85);
}

.rank-top {
  display: block;
  margin-top: 10rpx;
  font-size: 19rpx;
  font-weight: 700;
  color: $yellow;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 「全部榜单」卡 */
.rank-cell.more {
  background: $ink;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 0 30rpx;
}

.rcm-t {
  font-size: 44rpx;
  font-weight: 900;
  color: $yellow;
  letter-spacing: 2rpx;
}

.rcm-t2 {
  font-size: 44rpx;
  font-weight: 900;
  color: #fff;
  letter-spacing: 2rpx;
}

.rcm-arrow {
  margin-top: 20rpx;
  font-size: 30rpx;
  font-weight: 900;
  color: $magenta;
}

/* 猫眼票房榜图表 */
.bchart {
  margin: 0 28rpx 8rpx;
  background: $white;
  border: $bd;
  border-radius: 20rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.9);
  overflow: hidden;
  position: relative;
  z-index: 2;
}
.bchart-head {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 20rpx 12rpx;
  border-bottom: 3rpx dashed rgba(20, 17, 16, 0.14);
}
.bchart-tabs {
  display: flex;
  flex-direction: row;
}
.bchart-tab {
  padding: 8rpx 22rpx;
  margin-right: 12rpx;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  background: $paper;
}
.bchart-tab.on {
  background: $yellow;
  box-shadow: 3rpx 3rpx 0 rgba(20, 17, 16, 0.85);
}
.bchart-tab-t {
  font-size: 20rpx;
  font-weight: 900;
  color: $ink;
}
.bchart-date {
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  color: #b3ab9c;
}
.bchart-body {
  padding: 8rpx 22rpx 0;
}
/* 榜单条 */
.brank {
  display: flex;
  flex-direction: column;
}
.brow {
  display: flex;
  align-items: flex-start;
  padding: 12rpx 0;
  border-bottom: 2rpx dashed rgba(20, 17, 16, 0.12);
}
.brow:last-child {
  border-bottom: none;
}
.brow-hover {
  opacity: 0.75;
}
.brow-rank {
  flex: none;
  width: 40rpx;
  font-family: $font-mono;
  font-size: 26rpx;
  font-weight: 900;
  line-height: 1.3;
  color: rgba(20, 17, 16, 0.35);
}
.brow-rank.top {
  color: $magenta;
}
.brow-main {
  flex: 1;
  margin-left: 8rpx;
  overflow: hidden;
}
.brow-line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
.brow-name {
  flex: 1;
  margin-right: 14rpx;
  font-size: 24rpx;
  font-weight: 800;
  line-height: 1.3;
  color: $ink;
}
.brow-val {
  flex: none;
  font-family: $font-mono;
  font-size: 22rpx;
  font-weight: 900;
  color: $magenta;
}
.brow-track {
  height: 12rpx;
  margin-top: 8rpx;
  background: rgba(20, 17, 16, 0.07);
  border: 2rpx solid rgba(20, 17, 16, 0.85);
  border-radius: 999rpx;
  overflow: hidden;
}
.brow-bar {
  height: 100%;
  background: $magenta;
  border-radius: 999rpx;
}
.bchart-empty {
  height: 320rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.bchart-empty-t {
  font-size: 22rpx;
  font-weight: 700;
  color: #b3ab9c;
}
.bchart-hint {
  display: block;
  padding: 0 20rpx 16rpx;
  font-size: 17rpx;
  font-weight: 600;
  color: #b3ab9c;
}
.bchart-more {
  margin: 0 20rpx 20rpx;
  height: 76rpx;
  border: $bd-thin;
  border-radius: 999rpx;
  background: $magenta;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 5rpx 5rpx 0 rgba(20, 17, 16, 0.85);
}
.bchart-more-t {
  font-size: 24rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $white;
}

/* 同城观影入口 */
.localcard {
  margin: 4rpx 28rpx 8rpx;
  padding: 26rpx 28rpx;
  background: $cyan;
  border: $bd;
  border-radius: 20rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.9);
  display: flex;
  align-items: center;
}
.localcard-l {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.localcard-t {
  font-size: 30rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}
.localcard-s {
  margin-top: 8rpx;
  font-size: 19rpx;
  font-weight: 700;
  color: rgba(20, 17, 16, 0.62);
}
.localcard-btn {
  flex: none;
  padding: 10rpx 26rpx;
  background: $ink;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  transform: rotate(-2deg);
}
.localcard-btn-t {
  font-size: 20rpx;
  font-weight: 900;
  color: $cyan;
}

/* 影院正在上映 · 购票 */
.theater {
  width: 100%;
  white-space: nowrap;
}
.throw {
  display: flex;
  padding: 6rpx 28rpx 16rpx;
}
.thitem {
  flex: none;
  width: 172rpx;
  margin-right: 20rpx;
}
.thitem:last-child {
  margin-right: 0;
}
.thposter {
  position: relative;
  width: 172rpx;
  height: 248rpx;
  border: 4rpx solid $ink;
  border-radius: 14rpx;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 4rpx 4rpx 0 rgba(20, 17, 16, 0.85);
}
.thimg {
  width: 100%;
  height: 100%;
}
.thglyph {
  font-size: 56rpx;
  font-weight: 900;
  color: $ink;
  opacity: 0.5;
}
.thscore {
  position: absolute;
  right: -4rpx;
  bottom: -4rpx;
  background: $yellow;
  border: 3rpx solid $ink;
  border-radius: 10rpx 0 0 0;
  padding: 2rpx 12rpx;
}
.thscore-t {
  font-family: $font-mono;
  font-size: 20rpx;
  font-weight: 900;
  color: $ink;
}
.thname {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 14rpx;
  font-size: 22rpx;
  font-weight: 900;
  line-height: 1.4;
  color: $ink;
  min-height: 62rpx;
}
.thbtn {
  display: inline-flex;
  margin-top: 8rpx;
  background: $magenta;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  padding: 6rpx 32rpx;
  transform: rotate(-2deg);
  box-shadow: 3rpx 3rpx 0 rgba(20, 17, 16, 0.85);
}
.thbtn-t {
  font-size: 20rpx;
  font-weight: 900;
  color: $white;
}

.foot {
  text-align: center;
  padding: 40rpx 0 20rpx;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 3rpx;
  color: #b3ab9c;
  position: relative;
  z-index: 2;
}

/* 页脚装饰分隔线（素材库·复古装饰花纹） */
.foot-divider {
  position: relative;
  display: block;
  width: 340rpx;
  height: 26rpx;
  margin: 20rpx auto 0;
  opacity: 0.26;
}

.theme-night .brand-en {
  background: $paper;
  color: $yellow;
  box-shadow: inset 0 0 0 2rpx $ink;
}

/* ===== 午夜场主题局部校正（浅色主题不受影响） ===== */
.theme-night .btn-primary {
  background: $magenta;
  color: #fff;
  box-shadow: 8rpx 8rpx 0 rgba(0, 0, 0, 0.55);
}

.theme-night .hero-kicker {
  background: $paper;
  color: $yellow;
  border: 3rpx solid $ink;
}

.theme-night .hero-title {
  text-shadow: 6rpx 6rpx 0 rgba(0, 0, 0, 0.55);
}

.theme-night .hero-card.on-img .hero-title {
  text-shadow: 6rpx 6rpx 0 rgba(0, 0, 0, 0.85);
}

.theme-night .hero-meta {
  color: rgba(240, 234, 223, 0.78);
}

.theme-night .hero-card.on-img .hero-meta {
  color: rgba(255, 255, 255, 0.92);
}

.theme-night .rank-cell.more {
  background: $paper;
}

.theme-night .localcard-t,
.theme-night .localcard-s {
  color: #0b0a08;
}

.theme-night .localcard-s {
  opacity: 0.72;
}

.theme-night .localcard-btn {
  background: #141110;
  border-color: #141110;
}

.theme-night .localcard-btn-t {
  color: $cyan;
}

.theme-night .bchart-more-t,
.theme-night .thbtn-t {
  color: #fff;
}

.theme-night .thscore-t,
.theme-night .bchart-tab.on .bchart-tab-t {
  color: #141110;
}

.theme-night .bchart-head,
.theme-night .brow {
  border-color: rgba(240, 234, 223, 0.14);
}

.theme-night .brow-track {
  background: rgba(240, 234, 223, 0.08);
  border-color: rgba(240, 234, 223, 0.4);
}

.theme-night .brow-rank {
  color: rgba(240, 234, 223, 0.4);
}

/* ===== 午夜场扫尾（浅色主题不受影响） ===== */
/* 黄底贴片：$ink 描边夜间翻米白，锁回墨色（病根1） */
.theme-night .bchart-tab.on,
.theme-night .thscore {
  border-color: #141110;
}
/* 写死的深色硬投影：夜间深底上隐身，翻低透明度米白保住剪纸感（病根3） */
.theme-night .rank-cell,
.theme-night .bchart,
.theme-night .localcard {
  box-shadow: 6rpx 6rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .thposter {
  box-shadow: 4rpx 4rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .bchart-tab.on,
.theme-night .thbtn {
  box-shadow: 3rpx 3rpx 0 rgba(240, 234, 223, 0.25);
}
.theme-night .bchart-more {
  box-shadow: 5rpx 5rpx 0 rgba(240, 234, 223, 0.25);
}
</style>
