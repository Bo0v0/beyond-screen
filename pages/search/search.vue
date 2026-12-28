<template>
  <view class="page" :class="themeClass">
    <view class="grain"></view>
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <view class="back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <view class="input-wrap">
        <view class="mag"></view>
        <input
          v-model="keyword"
          class="input"
          confirm-type="search"
          placeholder="片名 / 演员 / 关键词"
          placeholder-class="ph"
          :focus="true"
          @confirm="doSearch"
        />
        <text v-if="keyword" class="clear" @click="clear">✕</text>
      </view>
      <text v-if="searched" class="cancel" @click="clear">取消</text>
    </view>

    <view v-if="!searched" class="scan-row" hover-class="scan-h" :hover-stay-time="60" @click="goIdentify">
      <image class="scan-ic" src="/static/icons/eye_lens.png" mode="aspectFit" />
      <view class="scan-body">
        <text class="scan-t">识图搜片</text>
        <text class="scan-s">拍照或从相册选图，识别电影</text>
      </view>
      <text class="scan-go">›</text>
    </view>

    <view v-if="!searched" class="panel">
      <view class="sec">
        <view class="sec-head">
          <text class="sec-t">历史</text>
        </view>
        <view class="chips">
          <view
            v-for="k in history"
            :key="k"
            class="chip"
            hover-class="chip-h"
            :hover-stay-time="60"
            @click="pickHot(k)"
          >
            <text class="chip-t">{{ k }}</text>
          </view>
          <view v-if="!history.length" class="chip ghost">
            <text class="chip-t">暂无搜索记录</text>
          </view>
        </view>
      </view>

      <view class="sec">
        <view class="sec-head">
          <text class="sec-t">发现</text>
        </view>
        <view class="chips">
          <view
            v-for="k in discover"
            :key="k"
            class="chip"
            hover-class="chip-h"
            :hover-stay-time="60"
            @click="pickHot(k)"
          >
            <text class="chip-t">{{ k }}</text>
          </view>
        </view>
      </view>

      <view class="hotcard">
        <view class="hc-head">
          <text class="hc-t">实时热门电影 TOP5</text>
          <text class="hc-more" @click="goRankHub">榜单中心 ›</text>
        </view>
        <view
          v-for="(m, i) in hotList"
          :key="m.id || i"
          class="hrow"
          hover-class="hrow-h"
          :hover-stay-time="60"
          @click="open(m)"
        >
          <text class="hrank" :class="{ top: i < 3 }">{{ i + 1 }}</text>
          <image
            v-if="m.poster"
            class="hposter"
            :src="m.poster"
            mode="aspectFill"
            @error="onPosterError(m)"
          />
          <view v-else class="hposter hph">
            <text class="hph-t">影</text>
          </view>
          <view class="hbody">
            <text class="ht">{{ m.title }}</text>
            <text class="hm">{{ m.year }}</text>
            <text v-if="m.rating" class="hstars">{{ starStr(m.rating) }}</text>
          </view>
          <text class="hr">{{ m.rating ? m.rating.toFixed(1) : '—' }}</text>
        </view>
        <view v-if="!hotList.length" class="hempty">
          <text class="hempty-t">热门榜单加载中…</text>
        </view>
      </view>

      <!-- 分类小榜：最新 / 高分 / 华语 -->
      <view class="mini">
        <view class="sec-head">
          <text class="sec-t">分类速览</text>
        </view>
        <scroll-view class="mini-scroll" scroll-x :enable-flex="true">
          <view class="mini-inner">
            <view v-for="b in miniBoards" :key="b.key" class="mb">
              <view class="mb-head" :style="{ background: b.tint }">
                <text class="mb-t">{{ b.title }}</text>
                <text class="mb-more" @click="goRankHub">›</text>
              </view>
              <view
                v-for="(m, i) in b.list"
                :key="m.id || i"
                class="mb-row"
                hover-class="mb-h"
                :hover-stay-time="60"
                @click="open(m)"
              >
                <text class="mb-rank">{{ i + 1 }}</text>
                <image
                  v-if="m.poster"
                  class="mb-poster"
                  :src="m.poster"
                  mode="aspectFill"
                  @error="onPosterError(m)"
                />
                <view v-else class="mb-poster mb-ph">
                  <text class="mb-ph-t">影</text>
                </view>
                <view class="mb-body">
                  <text class="mb-name">{{ m.title }}</text>
                  <text class="mb-sub">{{ m.year }}</text>
                </view>
                <text class="mb-r">{{ m.rating ? m.rating.toFixed(1) : '—' }}</text>
              </view>
              <view v-if="!b.list.length" class="mb-empty">
                <text class="mb-empty-t">加载中…</text>
              </view>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>

    <view v-else class="results">
      <view class="res-head">
        <text class="res-t">找到 {{ results.length }} 部</text>
        <text v-if="results.length >= 20" class="res-tip">仅显示前 20 条，加关键词可缩小范围</text>
      </view>

      <view class="grid">
        <view v-for="m in results" :key="m.id" class="cell">
          <poster-card :movie="m" @pick="open" />
        </view>
      </view>

      <view v-if="!results.length" class="empty">
        <image class="deco empty-burst" src="/static/deco/burst.png" mode="aspectFit" />
        <text class="empty-t">没有找到「{{ lastKeyword }}」</text>
        <text class="empty-s">换个关键词，或去片库按类型浏览</text>
      </view>
    </view>
  </view>
</template>

<script>
import PosterCard from '@/components/poster-card/poster-card.vue'
import { searchMovies, searchDoubanMovies, getDoubanRank, findTmdbByTitle } from '@/api/movie'

const HIST_KEY = 'sc_search_hist'

export default {
  components: { PosterCard },
  data() {
    return {
      statusBar: 0,
      keyword: '',
      lastKeyword: '',
      searched: false,
      results: [],
      history: [],
      hotList: [],
      miniBoards: [
        { key: 'latest', title: '最新电影', tint: 'rgba(255,212,0,.24)', cat: '最新', type: '全部', list: [] },
        { key: 'high', title: '豆瓣高分', tint: 'rgba(255,45,122,.16)', cat: '豆瓣高分', type: '全部', list: [] },
        { key: 'cn', title: '华语热门', tint: 'rgba(17,200,255,.18)', cat: '热门', type: '华语', list: [] }
      ],
      discover: ['豆瓣高分', '冷门佳片', '2026 新片', '华语电影', '宫崎骏', '科幻史诗']
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.history = uni.getStorageSync(HIST_KEY) || []
    this.loadHot()
  },
  methods: {
    // 豆瓣实时热门 + 三个分类小榜，并行拉取
    async loadHot() {
      const [hot, latest, high, cn] = await Promise.all([
        getDoubanRank('热门', '全部', 0, 5),
        getDoubanRank('最新', '全部', 0, 3),
        getDoubanRank('豆瓣高分', '全部', 0, 3),
        getDoubanRank('热门', '华语', 0, 3)
      ])
      // 标注豆瓣来源，点击时先换成 TMDB id 再进详情
      const tag = (list) => (list || []).map((m) => ({ ...m, db: true }))
      this.hotList = tag(hot).slice(0, 5)
      this.miniBoards[0].list = tag(latest).slice(0, 3)
      this.miniBoards[1].list = tag(high).slice(0, 3)
      this.miniBoards[2].list = tag(cn).slice(0, 3)
      this.fillPosters(this.hotList)
      // 小榜同样可能有缺图：合并成一次回填，避免逐个请求
      this.fillPosters([].concat(...this.miniBoards.map((b) => b.list)))
    },
    // 豆瓣部分封面拿不到：用 TMDB 同名海报补，仍没有就显示占位块
    async fillPosters(list) {
      if (!list || !list.length) return
      await Promise.all(
        list.map(async (m) => {
          if (m.poster || m.fallbackTried) return
          m.fallbackTried = true
          const hit = await findTmdbByTitle(m.title)
          if (hit && hit.poster) m.poster = hit.poster
        })
      )
    },
    onPosterError(m) {
      if (!m) return
      if (!m.fallbackTried) {
        m.poster = ''
        this.fillPosters([m])
        return
      }
      m.poster = ''
    },
    async doSearch() {
      const k = this.keyword.trim()
      if (!k) {
        uni.showToast({ title: '先输入关键词', icon: 'none' })
        return
      }
      uni.showLoading({ title: '搜索中' })
      let list = await searchMovies(k)
      if (!list || !list.length) list = await searchDoubanMovies(k)
      uni.hideLoading()
      this.results = list || []
      this.lastKeyword = k
      this.searched = true
      this.saveHistory(k)
    },
    saveHistory(k) {
      const list = [k].concat(this.history.filter((x) => x !== k)).slice(0, 8)
      this.history = list
      uni.setStorageSync(HIST_KEY, list)
    },
    // 评分转五星（10 分制 → 5 星）
    starStr(r) {
      const n = Math.max(0, Math.min(5, Math.round(Number(r) / 2)))
      return '★'.repeat(n) + '☆'.repeat(5 - n)
    },
    pickHot(k) {
      this.keyword = k
      this.doSearch()
    },
    clear() {
      this.keyword = ''
      this.searched = false
      this.results = []
    },
    goRankHub() {
      uni.navigateTo({ url: '/pages/rank-hub/rank-hub' })
    },
    // 识图入口：先选图并上传，再进识别页自动识别
    goIdentify() {
      uni.showActionSheet({
        itemList: ['拍照', '从相册选择'],
        success: (r) => {
          const sourceType = r.tapIndex === 0 ? 'camera' : 'album'
          const done = (res) => {
            const f = (res && res.tempFiles && res.tempFiles[0]) || null
            const p = (f && f.tempFilePath) || (res && res.tempFilePaths && res.tempFilePaths[0])
            if (p) this.prepareIdentify(p)
          }
          const fail = (e) => {
            const msg = String((e && e.errMsg) || '')
            if (!/cancel/i.test(msg)) uni.showToast({ title: msg || '打开相机失败', icon: 'none' })
          }
          if (uni.chooseMedia) {
            uni.chooseMedia({
              count: 1,
              mediaType: ['image'],
              sourceType: [sourceType],
              success: done,
              fail
            })
          } else {
            uni.chooseImage({ count: 1, sourceType: [sourceType], success: done, fail })
          }
        }
      })
    },
    async prepareIdentify(path) {
      if (typeof uniCloud === 'undefined' || !uniCloud.uploadFile) {
        uni.showToast({ title: '云服务不可用，无法上传', icon: 'none' })
        return
      }
      uni.showLoading({ title: '上传中…', mask: true })
      try {
        const up = await uniCloud.uploadFile({
          filePath: path,
          cloudPath: 'lens/' + Date.now() + '.jpg'
        })
        const fileID = up && (up.fileID || up.fileId)
        if (!fileID) throw new Error('上传失败')
        uni.hideLoading()
        uni.navigateTo({
          url:
            '/pages/identify/identify?fileID=' +
            encodeURIComponent(fileID) +
            '&local=' +
            encodeURIComponent(path)
        })
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: '图片上传失败，请重试', icon: 'none' })
      }
    },
    async open(m) {
      let id = m.id
      // 豆瓣条目：先换成 TMDB id 再进详情
      if (m.db) {
        const hit = await findTmdbByTitle(m.title)
        if (!hit) {
          uni.showToast({ title: '详情暂不可用', icon: 'none' })
          return
        }
        id = hit.id
      }
      uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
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
  padding-bottom: 40rpx;
}

.head {
  display: flex;
  align-items: center;
  padding: 18rpx 30rpx 8rpx;
}

.back {
  width: 66rpx;
  height: 66rpx;
  flex: none;
  border: $bd;
  border-radius: 50%;
  background: $white;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-arrow {
  font-size: 42rpx;
  font-weight: 900;
  color: $ink;
  line-height: 1;
  margin-top: -6rpx;
}

.cancel {
  flex: none;
  margin-left: 18rpx;
  font-size: 24rpx;
  font-weight: 800;
  color: $ink;
}

.input-wrap {
  flex: 1;
  height: 80rpx;
  margin: 0 16rpx;
  padding: 0 20rpx;
  border: $bd;
  border-radius: 22rpx;
  background: $white;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
}

.mag {
  width: 20rpx;
  height: 20rpx;
  border: 4rpx solid $ink;
  border-radius: 50%;
  position: relative;
  flex: none;
}

.mag::after {
  content: '';
  position: absolute;
  width: 10rpx;
  height: 4rpx;
  background: $ink;
  right: -12rpx;
  bottom: -3rpx;
  transform: rotate(45deg);
  border-radius: 3rpx;
}

.input {
  flex: 1;
  margin-left: 16rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: $ink;
}

/* 识图入口：搜索框右侧的胶囊按钮 */
/* 识图搜片：独立整行入口 */
.scan-row {
  margin: 18rpx 32rpx 0;
  padding: 20rpx 24rpx;
  display: flex;
  align-items: center;
  border: $bd;
  border-radius: 26rpx;
  background: $white;
  box-shadow: $shadow-sm;
}

.scan-h {
  transform: translate(4rpx, 4rpx);
  box-shadow: none;
}

.scan-ic {
  width: 56rpx;
  height: 56rpx;
  flex: none;
  margin-right: 18rpx;
}

.scan-body {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.scan-t {
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

.scan-s {
  margin-top: 4rpx;
  font-size: 20rpx;
  font-weight: 600;
  color: #9a9384;
}

.scan-go {
  margin-left: 12rpx;
  font-size: 36rpx;
  font-weight: 900;
  color: $magenta;
}

.ph {
  color: #a8a195;
}

.clear {
  font-size: 22rpx;
  color: #a8a195;
  padding: 0 6rpx;
}

/* 搜索前置页：历史 / 发现 / 实时热门 */
.panel {
  padding: 26rpx 32rpx 0;
}

.sec {
  margin-bottom: 28rpx;
}

.sec-head {
  display: flex;
  align-items: center;
  margin-bottom: 18rpx;
}

.sec-t {
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.chips {
  display: flex;
  flex-wrap: wrap;
}

.chip {
  height: 60rpx;
  padding: 0 22rpx;
  margin: 0 14rpx 14rpx 0;
  border: 3rpx solid $ink;
  border-radius: 12rpx;
  background: $white;
  display: flex;
  align-items: center;
}

.chip-h {
  background: $yellow;
}

.chip-t {
  font-size: 22rpx;
  font-weight: 700;
  color: $ink;
}

.chip.ghost {
  border-style: dashed;
  opacity: 0.5;
}

/* 实时热门榜 */
.hotcard {
  margin-top: 4rpx;
  border: $bd;
  border-radius: 26rpx;
  background: $white;
  box-shadow: $shadow-sm;
  overflow: hidden;
}

.hc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 22rpx 14rpx;
  border-bottom: 2rpx solid rgba(20, 17, 16, 0.1);
}

.hc-t {
  font-size: 25rpx;
  font-weight: 900;
  color: $ink;
}

.hc-more {
  font-size: 20rpx;
  color: #9a9384;
}

.hrow {
  display: flex;
  align-items: center;
  padding: 16rpx 22rpx;
  border-bottom: 2rpx solid rgba(20, 17, 16, 0.06);
}

.hrow:last-child {
  border-bottom: none;
}

.hrow-h {
  background: rgba(255, 212, 0, 0.16);
}

.hrank {
  width: 40rpx;
  flex: none;
  font-family: $font-mono;
  font-size: 24rpx;
  font-weight: 800;
  color: #9a9384;
}

.hrank.top {
  color: $magenta;
}

.hposter {
  width: 74rpx;
  height: 104rpx;
  flex: none;
  border: 3rpx solid $ink;
  border-radius: 10rpx;
}

.hph {
  display: flex;
  align-items: center;
  justify-content: center;
  background: $paper;
}

.hph-t {
  font-size: 30rpx;
  font-weight: 900;
  color: #b3ab9c;
}

.hbody {
  flex: 1;
  margin-left: 18rpx;
  display: flex;
  flex-direction: column;
}

.ht {
  font-size: 25rpx;
  font-weight: 800;
  color: $ink;
}

.hm {
  margin-top: 6rpx;
  font-size: 19rpx;
  color: #9a9384;
}

.hstars {
  margin-top: 6rpx;
  font-size: 18rpx;
  letter-spacing: 1rpx;
  color: #f0a500;
}

.hr {
  flex: none;
  font-family: $font-mono;
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.hempty {
  padding: 38rpx 0;
  display: flex;
  justify-content: center;
}

.hempty-t {
  font-size: 21rpx;
  color: #9a9384;
}

/* 分类小榜：横向滑动的三张卡片 */
.mini {
  margin-top: 30rpx;
}

.mini-scroll {
  width: 100%;
  white-space: nowrap;
}

.mini-inner {
  display: flex;
}

.mb {
  width: 344rpx;
  flex: none;
  margin-right: 16rpx;
  border: $bd;
  border-radius: 22rpx;
  background: $white;
  box-shadow: $shadow-xs;
  overflow: hidden;
}

.mb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14rpx 16rpx;
  border-bottom: 2rpx solid rgba(20, 17, 16, 0.1);
}

.mb-t {
  font-size: 22rpx;
  font-weight: 900;
  color: $ink;
}

.mb-more {
  font-size: 22rpx;
  font-weight: 900;
  color: $ink;
  opacity: 0.45;
}

.mb-row {
  display: flex;
  align-items: center;
  padding: 12rpx 14rpx;
}

.mb-h {
  background: rgba(255, 212, 0, 0.14);
}

.mb-rank {
  width: 28rpx;
  flex: none;
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 800;
  color: #9a9384;
}

.mb-poster {
  width: 52rpx;
  height: 74rpx;
  flex: none;
  border-radius: 8rpx;
  border: 2rpx solid $ink;
}

.mb-ph {
  display: flex;
  align-items: center;
  justify-content: center;
  background: $paper;
}

.mb-ph-t {
  font-size: 22rpx;
  font-weight: 900;
  color: #b3ab9c;
}

.mb-body {
  flex: 1;
  margin-left: 12rpx;
  display: flex;
  flex-direction: column;
}

.mb-name {
  font-size: 21rpx;
  font-weight: 800;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 150rpx;
}

.mb-sub {
  margin-top: 4rpx;
  font-size: 17rpx;
  color: #9a9384;
}

.mb-r {
  flex: none;
  font-family: $font-mono;
  font-size: 20rpx;
  font-weight: 900;
  color: $ink;
}

.mb-empty {
  padding: 26rpx 0;
  display: flex;
  justify-content: center;
}

.mb-empty-t {
  font-size: 19rpx;
  color: #9a9384;
}

/* 结果 */
.results {
  padding: 26rpx 0 0;
}

.res-head {
  padding: 0 36rpx 16rpx;
}

.res-t {
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: #8a8377;
}

.res-tip {
  display: block;
  margin-top: 6rpx;
  font-size: 19rpx;
  color: #a9a294;
}

.grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  padding: 0 36rpx;
}

.cell {
  width: 210rpx;
  margin-right: 24rpx;
  margin-bottom: 36rpx;
}

.cell:nth-child(3n) {
  margin-right: 0;
}

.empty {
  position: relative;
  padding: 60rpx 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* 放射线条：像一束没打中片名的追光（素材库·放射线条） */
.empty-burst {
  left: 50%;
  top: 50%;
  width: 330rpx;
  height: 330rpx;
  margin-left: -165rpx;
  margin-top: -190rpx;
  opacity: 0.1;
}

.empty-t {
  font-size: 27rpx;
  font-weight: 900;
  color: $ink;
}

.empty-s {
  margin-top: 10rpx;
  font-size: 21rpx;
  color: #9a9384;
}

/* 午夜场：亮色标签上的文字改用深色，保证对比度 */
.theme-night .hot-k {
  color: #10100e;
}
/* 午夜场：识图搜片入口的镜头图标是深色 PNG，夜间卡片翻深底后隐身 → 反白 */
.theme-night .scan-ic {
  filter: invert(1);
}
</style>
