<template>
  <view class="page" :class="themeClass" :style="{ paddingTop: statusBar + 'px' }">
    <view class="nav">
      <view class="nav-back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="nav-title">{{ name || '影人相册' }}</text>
      <view class="nav-ph"></view>
    </view>
    <view class="sub">
      <text class="sub-t">{{ source ? '全部照片 · ' + source : '全部照片' }}</text>
      <text v-if="total" class="sub-n">{{ total }} 张</text>
    </view>

    <view v-if="colA.length || colB.length" class="cols">
      <view class="col">
        <view
          v-for="cell in colA"
          :key="cell.key"
          class="cell"
          :style="{ height: cell.h + 'rpx' }"
          hover-class="cell-hover"
          :hover-stay-time="60"
          @click="previewOf(cell)"
        >
          <image class="cell-img" :src="cell.url" mode="aspectFill" @error="onImgErr(cell)" />
        </view>
      </view>
      <view class="col">
        <view
          v-for="cell in colB"
          :key="cell.key"
          class="cell"
          :style="{ height: cell.h + 'rpx' }"
          hover-class="cell-hover"
          :hover-stay-time="60"
          @click="previewOf(cell)"
        >
          <image class="cell-img" :src="cell.url" mode="aspectFill" @error="onImgErr(cell)" />
        </view>
      </view>
    </view>

    <view v-else-if="!loading" class="empty">
      <text class="empty-t">没有更多照片</text>
    </view>

    <view v-if="loading" class="loading">
      <text class="loading-t">加载中…</text>
    </view>
    <view v-else-if="!hasMore && (colA.length || colB.length)" class="end">
      <text class="end-t">— 到底了 —</text>
    </view>
  </view>
</template>

<script>
import { getPersonPhotoPage, getTmdbPersonPhotos } from '@/api/movie'

const PAGE = 20
// 瀑布流卡片尺寸：列宽固定 (750 - 36*2 - 22) / 2 = 328rpx，高按真实宽高比换算并限幅
const CELL_W = 328
const MIN_H = 280
const MAX_H = 640

export default {
  data() {
    return {
      statusBar: 0,
      tmdbId: '',
      dbId: '',
      name: '',
      latin: '',
      colA: [],
      colB: [],
      all: [],
      colH: [0, 0],
      seq: 0,
      total: 0,
      source: '',
      start: 0,
      loading: false,
      inited: false
    }
  },
  computed: {
    hasMore() {
      if (!this.inited) return true
      if (this.source === 'TMDB') return false
      return this.start < this.total
    }
  },
  onLoad(opt) {
    opt = opt || {}
    this.tmdbId = opt.id || ''
    this.dbId = opt.dbId || ''
    this.name = decodeURIComponent(opt.name || '')
    this.latin = decodeURIComponent(opt.latin || '')
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.load()
  },
  onReachBottom() {
    if (this.hasMore && !this.loading) this.load()
  },
  methods: {
    async load() {
      if (this.loading) return
      this.loading = true
      try {
        if (this.dbId && this.name) {
          const r = await getPersonPhotoPage(this.dbId, this.name, this.latin, {
            start: this.start,
            count: PAGE
          })
          if (r.source) {
            this.source = r.source
            this.total = r.total
            this.start += r.list.length
            this.append(r.list)
          } else if (!this.inited) {
            await this.loadTmdb()
          }
        } else if (!this.inited) {
          await this.loadTmdb()
        }
      } finally {
        this.inited = true
        this.loading = false
      }
    },
    async loadTmdb() {
      const r = await getTmdbPersonPhotos(this.tmdbId)
      this.source = r.source
      this.total = r.list.length
      this.append(r.list)
    },
    // 瀑布流分配：高按宽高比限幅换算，放进当前较矮的列
    append(items) {
      for (const it of items) {
        if (!it || !it.url) continue
        const ratio = Number(it.h) > 0 ? Number(it.w) / Number(it.h) : 1.5
        let h = Math.round(CELL_W / ratio)
        if (h < MIN_H) h = MIN_H
        if (h > MAX_H) h = MAX_H
        const idx = this.seq++
        const cell = { key: idx, url: it.url, h, idx: this.all.length }
        this.all.push(it.url)
        const c = this.colH[0] <= this.colH[1] ? 0 : 1
        if (c === 0) this.colA.push(cell)
        else this.colB.push(cell)
        this.colH[c] += h + 24
      }
    },
    previewOf(cell) {
      if (this.all.length) {
        uni.previewImage({ urls: this.all, current: this.all[Math.min(cell.idx, this.all.length - 1)] })
      }
    },
    onImgErr(cell) {
      const arr = cell.idx >= 0 ? undefined : null
      // 空图片从列里剔除
      ;[this.colA, this.colB].forEach((arr2) => {
        const i = arr2.findIndex((x) => x.key === cell.key)
        if (i >= 0) arr2.splice(i, 1)
      })
      this.all = this.all.filter((u) => u && u !== cell.url)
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
  max-width: 460rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-ph {
  width: 64rpx;
}

.sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6rpx 36rpx 0;
}

.sub-t {
  font-size: 22rpx;
  color: #9a9384;
}

.sub-n {
  font-size: 22rpx;
  font-weight: 700;
  color: #6b6455;
}

.cols {
  display: flex;
  align-items: flex-start;
  padding: 24rpx 36rpx 0;
}

.col {
  width: calc((100% - 22rpx) / 2);
  flex: none;
  min-width: 0;
}

.col:first-child {
  margin-right: 22rpx;
}

.cell {
  width: 100%;
  margin-bottom: 24rpx;
  border: 3rpx solid #141110;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 5rpx 5rpx 0 rgba(20, 17, 16, 0.55);
}

.cell-hover {
  transform: translate(3rpx, 3rpx);
  opacity: 0.88;
}

.cell-img {
  width: 100%;
  height: 100%;
}

.empty,
.loading,
.end {
  padding: 80rpx 0;
  text-align: center;
}

.empty-t,
.loading-t,
.end-t {
  font-size: 24rpx;
  color: #9a9384;
}

.end {
  padding: 60rpx 0;
}

/* 午夜场：照片卡描边/投影写死深色，翻米白系 */
.theme-night .sub-n {
  color: #b3ab9c;
}
.theme-night .cell {
  border-color: rgba(240, 234, 223, 0.85);
  box-shadow: 5rpx 5rpx 0 rgba(240, 234, 223, 0.25);
}
</style>
