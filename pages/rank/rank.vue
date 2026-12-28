<template>
  <view class="page" :class="themeClass" :style="{ paddingTop: statusBar + 'px' }">
    <view class="nav">
      <view class="nav-back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="nav-title">{{ title }}</text>
      <view class="nav-ph"></view>
    </view>

    <view v-if="!col && !tmdb" class="seg-wrap">
      <view class="seg">
        <view
          v-for="c in cats"
          :key="c"
          class="seg-item"
          :class="{ on: cat === c }"
          @click="switchCat(c)"
        >
          <text>{{ c }}</text>
        </view>
      </view>
      <scroll-view class="types" scroll-x :enable-flex="true">
        <view class="types-inner">
          <view
            v-for="t in types"
            :key="t"
            class="chip"
            :class="{ on: type === t }"
            @click="switchType(t)"
          >
            <text>{{ t }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <view v-if="list.length" class="mlist">      <view
        v-for="m in list"
        :key="(m.id || '') + m.title"
        class="mrow"
        hover-class="pressed"
        :hover-stay-time="60"
        @click="openMovie(m)"
      >
        <view class="mrow-top">
          <view class="mposter">
            <image
              v-if="m.poster"
              class="mp-img"
              :src="m.poster"
              mode="aspectFill"
              @error="onImgErr(m)"
            />
            <text v-else class="mp-g">{{ m.title.slice(0, 1) }}</text>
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
          <text class="mno">NO.{{ m.no || '-' }}</text>
          <text class="mtitle">{{ m.title }}</text>
          <text class="mmeta">{{ m.year }}</text>
          <text v-if="m.overview" class="mov">{{ m.overview }}</text>
        </view>
      </view>
    </view>

    <view v-else-if="!loading" class="empty">
      <text class="empty-t">没有拿到榜单数据，下拉重试</text>
    </view>

    <!-- 分页 -->
    <view v-if="list.length && (page > 1 || hasNext)" class="pager">
      <view class="pg" :class="{ off: page <= 1 }" hover-class="pg-hover" @click="goPage(page - 1)">
        <text class="pg-t">‹ 上一页</text>
      </view>
      <text class="pg-n">第 {{ page }} 页</text>
      <view
        class="pg"
        :class="{ off: !hasNext }"
        hover-class="pg-hover"
        @click="goPage(page + 1)"
      >
        <text class="pg-t">下一页 ›</text>
      </view>
    </view>

    <view v-if="loading" class="loading">
      <text class="loading-t">加载中…</text>
    </view>
  </view>
</template>

<script>
import { getDoubanRank, getRankCollection, getTmdbRank, findTmdbByTitle, getMovieStills } from '@/api/movie'

const CATS = ['热门', '最新', '豆瓣高分', '冷门佳片']
const TYPES = ['全部', '华语', '欧美', '韩国', '日本']
const LIMIT = 24 // recent_hot 单页数量
const COL_LIMIT = 20 // subject_collection 服务端单页上限 20

export default {
  data() {
    return {
      statusBar: 0,
      cats: CATS,
      types: TYPES,
      title: '榜单',
      col: '',
      tmdb: '',
      cat: '热门',
      type: '全部',
      list: [],
      page: 1,
      hasNext: false,
      stills: {},
      loading: false
    }
  },
  onLoad(opt) {
    opt = opt || {}
    if (opt.col) {
      // 主题榜单模式（Top250 / 一周口碑榜等），隐藏分类筛选
      this.col = opt.col
      this.title = decodeURIComponent(opt.title || '豆瓣榜单')
    } else if (opt.tmdb) {
      // TMDB 官方榜单模式（IMDb 高分榜 / 全球热门榜），隐藏分类筛选
      this.tmdb = decodeURIComponent(opt.tmdb)
      this.title = decodeURIComponent(opt.title || '榜单')
    } else {
      if (opt.cat) this.cat = decodeURIComponent(opt.cat)
      if (opt.type) this.type = decodeURIComponent(opt.type)
      this.title = decodeURIComponent(opt.title || '豆瓣榜单')
    }
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.loadPage(1)
  },
  onPullDownRefresh() {
    this.loadPage(1).finally(() => uni.stopPullDownRefresh())
  },
  methods: {
    // 按页拉取：豆瓣按 start 偏移，TMDB 按 page 参数
    async loadPage(page) {
      if (this.loading || page < 1) return
      this.loading = true
      try {
        const size = this.tmdb ? 20 : this.col ? COL_LIMIT : LIMIT
        const start = (page - 1) * size
        const items = this.tmdb
          ? await getTmdbRank(this.tmdb, page)
          : this.col
            ? await getRankCollection(this.col, start, COL_LIMIT)
            : await getDoubanRank(this.cat, this.type, start, LIMIT)
        // 全榜连续名次
        items.forEach((it, i) => {
          it.no = start + i + 1
        })
        this.list = items
        this.page = page
        this.hasNext = items.length >= size
        this.loadStills(items)
      } finally {
        this.loading = false
      }
    },
    goPage(page) {
      if (page < 1) return
      if (page > this.page && !this.hasNext) return
      this.loadPage(page)
      uni.pageScrollTo({ scrollTop: 0, duration: 200 })
    },
    switchCat(c) {
      if (this.cat === c) return
      this.cat = c
      this.loadPage(1)
    },
    switchType(t) {
      if (this.type === t) return
      this.type = t
      this.loadPage(1)
    },
    // 片库同款：给每部片异步补拉剧照（TMDB 条目自带 id；豆瓣条目反查后顺便缓存 id）
    loadStills(items) {
      ;(items || []).forEach((m) => {
        if (!m || !m.title) return
        const key = m.id || m.title
        if (this.stills[key] !== undefined) return
        this.stills[key] = []
        if (m._tmdb && m.id) {
          getMovieStills(m.id).then((urls) => {
            if (urls && urls.length) this.stills[key] = urls
          })
        } else {
          findTmdbByTitle(m.title).then((tmdbMovie) => {
            if (!tmdbMovie || !tmdbMovie.id) return
            m._tmdbId = tmdbMovie.id
            // 反查结果顺手回填简介（豆瓣榜单条目不带简介）
            if (!m.overview && tmdbMovie.overview) m.overview = tmdbMovie.overview
            getMovieStills(tmdbMovie.id).then((urls) => {
              if (urls && urls.length) this.stills[key] = urls
            })
          })
        }
      })
    },
    async openMovie(m) {
      if (!m || !m.title) return
      // TMDB 榜单自带 id；豆瓣榜单/反查缓存过则直接进详情
      if ((m._tmdb && m.id) || m._tmdbId) {
        uni.navigateTo({ url: '/pages/detail/detail?id=' + (m._tmdbId || m.id) })
        return
      }
      uni.showLoading({ title: '查找中…', mask: true })
      const tmdbMovie = await findTmdbByTitle(m.title)
      uni.hideLoading()
      if (tmdbMovie && tmdbMovie.id) {
        uni.navigateTo({ url: '/pages/detail/detail?id=' + tmdbMovie.id })
      } else {
        uni.showToast({ title: '暂未收录该影片详情', icon: 'none' })
      }
    },
    onImgErr(m) {
      m.poster = ''
    },
    back() {
      if (getCurrentPages().length > 1) {
        uni.navigateBack()
      } else {
        uni.switchTab({ url: '/pages/index/index' })
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: var(--paper, #FBF8F0);
  padding-bottom: 60rpx;
}

.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 88rpx;
  padding: 0 30rpx;
}

.nav-back {
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: #141110;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-arrow {
  color: #fbf8f0;
  font-size: 40rpx;
  margin-top: -6rpx;
}

.nav-title {
  font-size: 34rpx;
  font-weight: 800;
  color: #141110;
  letter-spacing: 2rpx;
}

.nav-ph {
  width: 64rpx;
}

.seg-wrap {
  padding: 16rpx 30rpx 0;
}

.seg {
  display: flex;
  background: #efe9dc;
  border-radius: 44rpx;
  padding: 6rpx;
}

.seg-item {
  flex: 1;
  text-align: center;
  padding: 14rpx 0;
  border-radius: 38rpx;
  font-size: 26rpx;
  color: #6b6455;
}

.seg-item.on {
  background: #141110;
  color: #fbf8f0;
  font-weight: 700;
}

.types {
  margin-top: 20rpx;
  white-space: nowrap;
}

.types-inner {
  display: flex;
  flex-direction: row;
  gap: 14rpx;
}

.chip {
  padding: 10rpx 28rpx;
  border-radius: 30rpx;
  border: 2rpx solid #d8d0bf;
  font-size: 24rpx;
  color: #6b6455;
  background: transparent;
  margin-right: 14rpx;
}

.chip.on {
  background: #ff2d7a;
  border-color: #ff2d7a;
  color: #fff;
  font-weight: 700;
}

/* 片库同款列表 */
.mlist {
  padding: 10rpx 36rpx 0;
}

.mrow {
  padding: 26rpx 0;
  border-bottom: 4rpx dashed rgba(20, 17, 16, 0.16);
}

.mrow:last-child {
  border-bottom: none;
}

.mrow-top {
  display: flex;
}

.mposter {
  position: relative;
  width: 150rpx;
  height: 212rpx;
  flex: none;
  border: 4rpx solid #141110;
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
  background: #ffd400;
  border: 3rpx solid #141110;
  border-radius: 10rpx;
  padding: 2rpx 10rpx;
  transform: rotate(-3deg);
}

.mscore-t {
  font-size: 21rpx;
  font-weight: 800;
  color: #141110;
}

.mstills {
  flex: 1;
  min-width: 0;
  height: 212rpx;
  margin-left: 20rpx;
  border: 4rpx solid #141110;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 5rpx 5rpx 0 rgba(20, 17, 16, 0.85);
  background: #e8e0cf;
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
  font-size: 22rpx;
  font-weight: 800;
  letter-spacing: 4rpx;
  color: rgba(255, 255, 255, 0.75);
}

.minfo {
  margin-top: 18rpx;
}

.mno {
  display: inline-block;
  background: #ffd400;
  border: 3rpx solid #141110;
  border-radius: 8rpx;
  padding: 2rpx 12rpx;
  font-family: $font-mono;
  font-size: 20rpx;
  font-weight: 800;
  color: #141110;
  transform: rotate(-2deg);
}

.mtitle {
  display: block;
  margin-top: 10rpx;
  font-size: 29rpx;
  font-weight: 900;
  color: #141110;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mmeta {
  display: block;
  margin-top: 6rpx;
  font-size: 22rpx;
  font-weight: 700;
  color: #8a8377;
}

.mov {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 10rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #4a443d;
}

.empty,
.loading {
  padding: 120rpx 0;
  text-align: center;
}

.empty-t,
.loading-t {
  font-size: 26rpx;
  color: #9a9384;
}

/* 分页 */
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 30rpx 10rpx;
}

.pg {
  padding: 12rpx 26rpx;
  border: 3rpx solid #141110;
  border-radius: 99rpx;
  background: #fff;
}

.pg-hover {
  background: #ffd400;
}

.pg.off {
  opacity: 0.3;
}

.pg-t {
  font-size: 22rpx;
  font-weight: 800;
  color: #141110;
}

.pg-n {
  font-family: Menlo, Consolas, monospace;
  font-size: 22rpx;
  font-weight: 700;
  color: #9a9384;
}

.pressed {
  opacity: 0.8;
}
</style>
