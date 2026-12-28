<template>
  <view class="page" :class="themeClass">
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <view class="back" hover-class="pressed" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <text class="head-t">拍照识电影</text>
      <view class="hold"></view>
    </view>

    <view class="intro">
      <text class="intro-t">拍下电影画面或海报，识别后帮你找到片名</text>
    </view>

    <!-- 还没选图：两个入口 -->
    <view v-if="!imagePath" class="pick">
      <view class="pick-btn camera" hover-class="pressed" @click="choose('camera')">
        <text class="pick-t">拍照</text>
      </view>
      <view class="pick-btn album" hover-class="pressed" @click="choose('album')">
        <text class="pick-t">相册</text>
      </view>
    </view>

    <!-- 已选图：预览 + 重新选择 -->
    <view v-else class="shot">
      <view class="shot-frame">
        <image class="shot-img" :src="imagePath" mode="widthFix" />
        <view v-if="status === 'loading'" class="shot-mask">
          <view class="spin"></view>
          <text class="shot-mask-t">识别中…</text>
        </view>
      </view>
      <view class="shot-ops">
        <view class="mini-btn" :class="{ off: status === 'loading' }" hover-class="pressed" @click="rechoose">
          <text class="mini-t">重新选择</text>
        </view>
      </view>
    </view>

    <!-- 失败：错误文案 + 重试 -->
    <view v-if="status === 'error'" class="state">
      <text class="state-t">{{ errMsg }}</text>
      <view class="retry" hover-class="pressed" @click="retry">
        <text class="retry-t">重试</text>
      </view>
    </view>

    <!-- 无结果 -->
    <view v-else-if="status === 'done' && !results.length" class="state">
      <text class="state-t">没认出来，换一张试试</text>
    </view>

    <!-- 结果列表 -->
    <view v-if="status === 'done' && results.length" class="list">
      <view class="list-head">
        <text class="list-t">{{ matching ? '正在匹配片库…' : '识别到 ' + results.length + ' 个可能' }}</text>
      </view>
      <view
        v-for="(r, i) in results"
        :key="i"
        class="row"
        hover-class="row-h"
        :hover-stay-time="60"
        @click="open(r)"
      >
        <image v-if="r.poster" class="thumb" :src="r.poster" mode="aspectFill" />
        <view v-else class="thumb ph">
          <text class="ph-t">影</text>
        </view>
        <view class="row-body">
          <text class="row-t">{{ r.matchTitle || r.title }}</text>
          <text class="row-s">{{ r.matchYear ? r.matchYear + ' · 片库匹配' : '未匹配到片库条目' }}</text>
        </view>
        <text class="row-go">›</text>
      </view>
    </view>
  </view>
</template>

<script>
import { store } from '@/store'
import { findTmdbByTitle } from '@/api/movie'

export default {
  data() {
    return {
      statusBar: 0,
      imagePath: '',
      status: 'idle', // idle / loading / done / error
      results: [],
      errMsg: '',
      fileID: '',
      matching: false,
      opening: false
    }
  },
  onLoad(q) {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    // 从搜索页带图进入：直接用已上传的文件识别，不再二次上传
    const fileID = q && q.fileID ? decodeURIComponent(q.fileID) : ''
    const local = q && q.local ? decodeURIComponent(q.local) : ''
    if (fileID) {
      this.imagePath = local
      this.fileID = fileID
      this.results = []
      this.errMsg = ''
      this.status = 'loading'
      this.identify(fileID)
    }
  },
  methods: {
    choose(sourceType) {
      if (this.status === 'loading') return
      const done = (res) => {
        const f = (res && res.tempFiles && res.tempFiles[0]) || null
        const p = (f && f.tempFilePath) || (res && res.tempFilePaths && res.tempFilePaths[0])
        if (p) this.start(p)
      }
      const fail = (e) => {
        const msg = String((e && e.errMsg) || '')
        if (/cancel/i.test(msg)) return
        // 相机/相册被拒、隐私协议未声明时，必须把原因显示出来
        uni.showToast({ title: msg || '打开相机失败', icon: 'none' })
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
    },
    rechoose() {
      if (this.status === 'loading') return
      this.imagePath = ''
      this.results = []
      this.errMsg = ''
      this.fileID = ''
      this.status = 'idle'
    },
    start(path) {
      if (this.status === 'loading') return
      this.imagePath = path
      this.fileID = ''
      this.results = []
      this.errMsg = ''
      this.status = 'loading'
      this.identify()
    },
    retry() {
      if (!this.imagePath && !this.fileID) {
        this.status = 'idle'
        return
      }
      this.results = []
      this.errMsg = ''
      this.status = 'loading'
      this.identify(this.fileID)
    },
    // 客户端兜底超时，避免云函数异常时一直转圈
    withTimeout(p, ms) {
      let timer = null
      return new Promise((resolve, reject) => {
        timer = setTimeout(() => resolve({ ok: false, msg: '识别超时，请重试' }), ms)
        p.then(
          (v) => {
            clearTimeout(timer)
            resolve(v)
          },
          (e) => {
            clearTimeout(timer)
            reject(e)
          }
        )
      })
    },
    async identify(preFileID) {
      try {
        const uid = store.userId || 'SCREEN_2024'
        let fileID = preFileID || ''
        if (!fileID) {
          if (typeof uniCloud === 'undefined' || !uniCloud.uploadFile) {
            throw new Error('当前环境不支持云存储')
          }
          const up = await uniCloud.uploadFile({
            filePath: this.imagePath,
            cloudPath: 'lens/' + uid + '_' + Date.now() + '.jpg'
          })
          fileID = up && (up.fileID || up.fileId)
          if (!fileID) throw new Error('图片上传失败')
        }
        this.fileID = fileID

        const obj = uniCloud.importObject('image-search', { customUI: true })
        const r = await this.withTimeout(obj.search({ uid, fileID }), 30000)
        if (!r || !r.ok) {
          this.status = 'error'
          this.errMsg = this.friendly(r && r.msg)
          return
        }
        this.results = Array.isArray(r.list) ? r.list : []
        this.status = 'done'
        this.enrich()
      } catch (e) {
        console.warn('[SCREEN] 识图失败:', (e && e.message) || e)
        this.status = 'error'
        this.errMsg = this.friendly(e && e.message)
      }
    },
    // 用片名并行查 TMDB，补上海报、年份，命中即可直接进详情
    async enrich() {
      if (!this.results.length) return
      this.matching = true
      const list = this.results.slice(0, 8)
      const out = await Promise.all(
        list.map(async (r) => {
          const q = String(r.title || '')
            .replace(/\s*[（(]\d{4}[)）]\s*$/, '')
            .trim()
          const hit = q ? await findTmdbByTitle(q) : null
          if (!hit || !hit.id) return r
          return {
            ...r,
            tmdbId: hit.id,
            matchTitle: hit.title,
            matchYear: hit.year,
            poster: hit.poster
          }
        })
      )
      this.results = out
      this.matching = false
    },
    friendly(msg) {
      const s = String(msg || '')
      if (!s) return '识别失败'
      if (/run out|out of searches|quota|exceed/i.test(s)) return '识别额度用完，稍后再试'
      return s
    },
    // 已匹配的直接进详情；没匹配上的再查一次
    async open(r) {
      if (!r || !r.title || this.opening) return
      if (r.tmdbId) {
        uni.navigateTo({ url: '/pages/detail/detail?id=' + r.tmdbId })
        return
      }
      this.opening = true
      const q = r.title.replace(/\s*[（(]\d{4}[)）]\s*$/, '').trim() || r.title
      const hit = await findTmdbByTitle(q)
      this.opening = false
      if (hit && hit.id) {
        uni.navigateTo({ url: '/pages/detail/detail?id=' + hit.id })
      } else {
        uni.showToast({ title: '暂未找到该片详情', icon: 'none' })
      }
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
  padding-bottom: 60rpx;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 30rpx 0;
}

.back {
  width: 66rpx;
  height: 66rpx;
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

.head-t {
  font-size: 32rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.hold {
  width: 66rpx;
}

.intro {
  padding: 26rpx 36rpx 0;
}

.intro-t {
  font-size: 24rpx;
  font-weight: 600;
  line-height: 1.6;
  color: $gray-1;
}

/* 取图入口 */
.pick {
  display: flex;
  padding: 40rpx 36rpx 0;
}

.pick-btn {
  flex: 1;
  height: 132rpx;
  border: $bd;
  border-radius: 26rpx;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pick-btn.camera {
  background: $yellow;
}

.pick-btn.album {
  background: $cyan;
  margin-left: 24rpx;
}

.pick-t {
  font-size: 34rpx;
  font-weight: 900;
  letter-spacing: 4rpx;
  color: $ink;
}

/* 预览 */
.shot {
  padding: 34rpx 36rpx 0;
}

.shot-frame {
  position: relative;
  width: 100%;
  min-height: 240rpx;
  border: $bd;
  border-radius: 28rpx;
  background: $white;
  box-shadow: $shadow;
  overflow: hidden;
}

.shot-img {
  width: 100%;
  height: auto;
  display: block;
}

.shot-mask {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(20, 17, 16, 0.55);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.spin {
  width: 56rpx;
  height: 56rpx;
  border: 6rpx solid $white;
  border-top-color: $magenta;
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.shot-mask-t {
  margin-top: 18rpx;
  font-size: 24rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: $white;
}

.shot-ops {
  margin-top: 22rpx;
  display: flex;
  justify-content: flex-end;
}

.mini-btn {
  padding: 12rpx 26rpx;
  border: $bd-thin;
  border-radius: 16rpx;
  background: $white;
  box-shadow: $shadow-xs;
}

.mini-btn.off {
  opacity: 0.45;
}

.mini-t {
  font-size: 22rpx;
  font-weight: 800;
  color: $ink;
}

/* 错误 / 空态 */
.state {
  margin: 34rpx 36rpx 0;
  padding: 44rpx 28rpx;
  border: $bd;
  border-radius: 26rpx;
  background: $white;
  box-shadow: $shadow-sm;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.state-t {
  font-size: 26rpx;
  font-weight: 800;
  line-height: 1.6;
  text-align: center;
  color: $ink;
}

.retry {
  margin-top: 26rpx;
  height: 70rpx;
  padding: 0 44rpx;
  border: $bd-thin;
  border-radius: 14rpx;
  background: $magenta;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
}

.retry-t {
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $white;
}

/* 结果 */
.list {
  padding: 34rpx 36rpx 0;
}

.list-head {
  margin-bottom: 16rpx;
}

.list-t {
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: $gray-1;
}

.row {
  display: flex;
  align-items: center;
  padding: 16rpx;
  margin-bottom: 18rpx;
  border: $bd;
  border-radius: 22rpx;
  background: $white;
  box-shadow: $shadow-xs;
}

.row-h {
  background: $yellow;
}

.thumb {
  width: 96rpx;
  height: 132rpx;
  flex: none;
  border: $bd-thin;
  border-radius: 12rpx;
  background: $paper;
}

.thumb.ph {
  background: $mint;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ph-t {
  font-size: 34rpx;
  font-weight: 900;
  color: $ink;
}

.row-body {
  flex: 1;
  margin-left: 18rpx;
  display: flex;
  flex-direction: column;
}

.row-t {
  font-size: 27rpx;
  font-weight: 800;
  line-height: 1.4;
  color: $ink;
}

.row-s {
  margin-top: 8rpx;
  font-size: 20rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
  color: $gray-1;
}

.row-go {
  flex: none;
  margin-left: 10rpx;
  font-size: 34rpx;
  font-weight: 900;
  color: $ink;
  opacity: 0.4;
}

/* ===== 午夜场校正（浅色主题不受影响） ===== */
/* 拍照/相册两个取图入口：黄底/青底 + $ink 文字描边，夜间翻米白看不清 → 锁墨（病根1） */
.theme-night .pick-btn {
  border-color: #141110;
}
.theme-night .pick-t {
  color: #141110;
}
/* 无海报占位的「影」字在薄荷绿底上，同款锁墨 */
.theme-night .ph-t {
  color: #141110;
}
/* 结果行 hover 变黄底时，标题 $ink 文字随之锁墨 */
.theme-night .row-h .row-t {
  color: #141110;
}
</style>
