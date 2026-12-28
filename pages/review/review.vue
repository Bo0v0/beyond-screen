<template>
  <view class="page" :class="themeClass">
    <view :style="{ height: statusBar + 'px' }"></view>

    <view class="head">
      <view class="back" @click="backTo">
        <text class="back-arrow">‹</text>
      </view>
      <view class="mid">
        <text class="mid-t">写影评</text>
        <text class="mid-s">MARKDOWN</text>
      </view>
      <view class="head-sp"></view>
    </view>

    <view v-if="movie" class="movie-chip">
      <view class="mini" :style="{ background: chipGrad }">
        <image v-if="movie.poster" class="mini-img" :src="movie.poster" mode="aspectFill" />
        <text v-else class="mini-g">{{ movie.glyph }}</text>
      </view>
      <view class="chip-body">
        <text class="chip-t">{{ movie.title }}</text>
        <text class="chip-s">{{ movie.originalTitle }} · {{ movie.year }}</text>
      </view>
      <text class="chip-rate">{{ movie.rating || '—' }}</text>
    </view>

    <view class="mode-tabs">
      <view class="mt" :class="{ on: mode === 'edit' }" @click="mode = 'edit'">
        <text class="mt-t">编辑</text>
      </view>
      <view class="mt" :class="{ on: mode === 'preview' }" @click="mode = 'preview'">
        <text class="mt-t">预览</text>
      </view>
    </view>

    <view class="toolbar">
      <view class="tool" @click="insert('h1')"><text class="tool-t">H1</text></view>
      <view class="tool" @click="insert('h2')"><text class="tool-t">H2</text></view>
      <view class="tool" @click="insert('b')"><text class="tool-t b">B</text></view>
      <view class="tool" @click="insert('i')"><text class="tool-t it">I</text></view>
      <view class="tool" @click="insert('quote')"><text class="tool-t">”</text></view>
      <view class="tool" @click="insert('ul')"><text class="tool-t">≡</text></view>
      <view class="tool wide" @click="insert('hr')"><text class="tool-t small">分割线</text></view>
    </view>

    <view class="editor">
      <textarea
        v-if="mode === 'edit'"
        v-model="content"
        class="md-input"
        :maxlength="500"
        placeholder="在这里写下你的观后感，支持 # 标题、**加粗**、> 引用、- 列表、--- 分割线…"
        placeholder-class="md-ph"
        :adjust-position="true"
      />
      <scroll-view v-else class="md-preview" scroll-y>
        <rich-text :nodes="previewHtml"></rich-text>
      </scroll-view>
    </view>

    <view class="pub" hover-class="pressed" @click="publish">
      <text class="pub-t">发布</text>
    </view>

    <view class="foot">
      <text class="foot-t" :class="{ 'foot-full': count >= 500 }">{{ count }} / 500 字</text>
      <text class="foot-t">支持 Markdown · 自动存草稿</text>
    </view>
  </view>
</template>

<script>
import { getDetail, getLocalMovie, findTmdbByTitle } from '@/api/movie'
import { renderMarkdown } from '@/utils/markdown'
import { addReview, store } from '@/store'

export default {
  data() {
    return {
      statusBar: 0,
      movie: null,
      movieId: '',
      mode: 'edit',
      content: '',
      submitted: false,
      guardOn: false
    }
  },
  watch: {
    // 有内容时拦截返回，避免误触丢掉写了半天的影评
    content(v) {
      if (this.submitted) return
      this.guard(!!String(v || '').trim())
    }
  },
  computed: {
    count() {
      return this.content.replace(/\s/g, '').length
    },
    previewHtml() {
      return renderMarkdown(this.content, store.theme === 'night')
    },
    chipGrad() {
      const c = (this.movie && this.movie.colors) || ['#11C8FF', '#7CBF3F']
      return `linear-gradient(150deg, ${c[0]} 0%, ${c[1]} 100%)`
    }
  },
  onLoad(opt) {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.movieId = opt.id || ''
    const local = getLocalMovie(this.movieId)
    if (local) this.movie = local
    this.load()
  },
  onUnload() {
    if (!this.submitted && this.content.trim() && this.movie) {
      uni.setStorageSync('screen_draft_' + this.movie.id, this.content)
    }
  },
  methods: {
    // 离开确认：微信小程序原生「返回 / 侧滑」都会先弹提示
    guard(on) {
      if (this.guardOn === on) return
      this.guardOn = on
      try {
        if (on) {
          if (uni.enableAlertBeforeUnload) {
            uni.enableAlertBeforeUnload({ message: '影评还没有发布，确定离开吗？' })
          }
        } else if (uni.disableAlertBeforeUnload) {
          uni.disableAlertBeforeUnload()
        }
      } catch (e) {
        /* 低版本基础库不支持，忽略即可 */
      }
    },
    async load() {
      const detail = await getDetail(this.movieId)
      if (detail) {
        this.movie = detail
        const draft = uni.getStorageSync('screen_draft_' + detail.id)
        if (draft) this.content = String(draft).slice(0, 500)
        if (this.content.trim()) this.guard(true)
      }
      // 详情里没有海报（本地片库 / 非 TMDB 来源）时，按标题回查一次
      if (this.movie && !this.movie.poster && this.movie.title) {
        const hit = await findTmdbByTitle(this.movie.title)
        if (hit && hit.poster) this.movie = { ...hit, id: this.movieId || hit.id }
      }
    },
    insert(type) {
      const map = {
        h1: '\n# 标题\n',
        h2: '\n## 小标题\n',
        b: '**加粗文字**',
        i: '*斜体文字*',
        quote: '\n> 引用一句话\n',
        ul: '\n- 列表项\n- 列表项\n',
        hr: '\n\n---\n\n'
      }
      this.content = this.content + (map[type] || '')
      this.mode = 'edit'
    },
    publish() {
      if (!this.content.trim()) {
        uni.showToast({ title: '先写点什么吧', icon: 'none' })
        return
      }
      if (this.count > 500) {
        uni.showToast({ title: '影评最多 500 字', icon: 'none' })
        return
      }
      if (!this.movie) return
      addReview({
        movieId: this.movie.id,
        title: this.movie.title,
        content: this.content.trim(),
        rating: this.movie.rating
      })
      this.submitted = true
      this.guard(false)
      uni.removeStorageSync('screen_draft_' + this.movie.id)
      uni.showToast({ title: '影评已发布', icon: 'success' })
      setTimeout(() => this.backTo(), 800)
    },
    backTo() {
      if (getCurrentPages().length > 1) {
        uni.navigateBack()
      } else {
        uni.switchTab({ url: '/pages/mine/mine' })
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  padding-bottom: 50rpx;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 30rpx;
  border-bottom: $bd;
  background: $paper;
}

/* 占位，保证标题居中 */
.head-sp {
  width: 66rpx;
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

.mid {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.mid-t {
  font-size: 30rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.mid-s {
  margin-top: 2rpx;
  font-family: $font-mono;
  font-size: 14rpx;
  font-weight: 700;
  letter-spacing: 4rpx;
  color: #9a9384;
}

/* 电影信息 */
.movie-chip {
  display: flex;
  align-items: center;
  margin: 30rpx 32rpx 0;
  padding: 20rpx;
  border: $bd;
  border-radius: 30rpx;
  background: $white;
  box-shadow: $shadow-sm;
}

.mini {
  width: 84rpx;
  height: 114rpx;
  border: 4rpx solid $ink;
  border-radius: 14rpx;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.mini-img {
  width: 100%;
  height: 100%;
  display: block;
}

.mini-g {
  font-size: 40rpx;
  font-weight: 900;
  color: #fff;
  -webkit-text-stroke: 1px #141110;
}

.chip-body {
  flex: 1;
  min-width: 0;
  margin-left: 20rpx;
}

.chip-t {
  display: block;
  font-size: 27rpx;
  font-weight: 900;
  color: $ink;
}

.chip-s {
  display: block;
  margin-top: 6rpx;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  color: #9a9384;
  letter-spacing: 1rpx;
}

.chip-rate {
  margin-left: 12rpx;
  font-family: $font-mono;
  font-size: 26rpx;
  font-weight: 800;
  background: $yellow;
  border: 4rpx solid $ink;
  border-radius: 10rpx;
  padding: 2rpx 12rpx;
}

/* 编辑/预览 */
.mode-tabs {
  display: flex;
  margin: 26rpx 32rpx 0;
  border: $bd;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: $shadow-xs;
}

.mt {
  flex: 1;
  background: $white;
  padding: 18rpx 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mt + .mt {
  border-left: $bd;
}

.mt.on {
  background: $cyan;
}

.mt-t {
  font-size: 24rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  margin: 22rpx 32rpx 0;
}

.tool {
  width: 66rpx;
  height: 58rpx;
  border: 4rpx solid $ink;
  border-radius: 12rpx;
  background: $white;
  box-shadow: 4rpx 4rpx 0 $ink;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 12rpx 12rpx 0;
}

.tool.wide {
  width: auto;
  padding: 0 18rpx;
}

.tool-t {
  font-family: $font-mono;
  font-size: 22rpx;
  font-weight: 800;
  color: $ink;
}

.tool-t.b {
  font-weight: 900;
}

.tool-t.it {
  font-family: $font-serif;
  font-style: italic;
}

.tool-t.small {
  font-family: inherit;
  font-size: 20rpx;
}

/* 编辑区 */
.editor {
  margin: 8rpx 32rpx 0;
  border: $bd;
  border-radius: 28rpx;
  overflow: hidden;
  background: $white;
  box-shadow: $shadow-sm;
}

.md-input {
  width: 100%;
  height: 620rpx;
  padding: 26rpx;
  font-family: $font-mono;
  font-size: 23rpx;
  line-height: 1.9;
  color: $ink;
}

.md-ph {
  color: #b3ab9c;
}

.md-preview {
  height: 620rpx;
  padding: 26rpx;
}

/* 发布按钮：编辑器正下方整行 */
.pub {
  margin: 26rpx 32rpx 0;
  height: 92rpx;
  border: $bd;
  border-radius: 999rpx;
  background: $yellow;
  box-shadow: 5rpx 5rpx 0 $ink;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pub-t {
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 4rpx;
  color: $ink;
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 22rpx 36rpx 0;
}

.foot-t {
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  color: #9a9384;
  letter-spacing: 1rpx;
}

.foot-full {
  color: $magenta;
}
</style>
