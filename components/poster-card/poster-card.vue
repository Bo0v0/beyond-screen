<template>
  <!-- 布局类加 pc- 前缀：页面里也有 .grid/.list/.row 这类容器类，
       H5 下父级 scoped 样式会作用到子组件根节点，同名会互相污染 -->
  <view class="pc" :class="['pc-' + layout, themeClass]" hover-class="pc-hover" :hover-stay-time="60" @click="onTap">
    <view class="art" :style="{ background: gradient }">
      <image
        v-if="movie.poster && !broken"
        class="pic"
        :src="movie.poster"
        mode="aspectFill"
        lazy-load
        @error="broken = true"
      />
      <text v-if="!movie.poster || broken" class="glyph">{{ glyph }}</text>
      <view v-if="showRate" class="rate">
        <text class="rate-t">{{ movie.rating ? movie.rating : '—' }}</text>
      </view>
    </view>
    <view class="info">
      <text class="title">{{ movie.title }}</text>
      <text class="meta">{{ metaText }}</text>
    </view>
  </view>
</template>

<script>
import { store } from '@/store'

export default {
  name: 'poster-card',
  props: {
    movie: {
      type: Object,
      required: true
    },
    layout: {
      type: String,
      default: 'grid' // grid | row | list
    },
    showRate: {
      type: Boolean,
      default: true
    }
  },
  emits: ['pick'],
  data() {
    return { broken: false }
  },
  computed: {
    themeClass() {
      return 'theme-' + (store.theme || 'pop')
    },
    gradient() {
      const c = this.movie.colors || ['#7B4DFF', '#11C8FF']
      return `linear-gradient(150deg, ${c[0]} 0%, ${c[1]} 100%)`
    },
    glyph() {
      return this.movie.glyph || (this.movie.title || '影').slice(0, 1)
    },
    metaText() {
      const g = (this.movie.genres || [])[0] || ''
      return [this.movie.year || '', g].filter(Boolean).join(' · ')
    }
  },
  methods: {
    onTap() {
      // 事件名用 pick：避免与原生 tap 冲突导致小程序端参数被事件对象顶掉
      this.$emit('pick', this.movie)
    }
  }
}
</script>

<style lang="scss" scoped>
.pc {
  width: 210rpx;
}

.pc-hover {
  transform: translate(4rpx, 4rpx);
  opacity: 0.92;
}

.pc.pc-row {
  width: 220rpx;
}

.art {
  position: relative;
  height: 300rpx;
  border: $bd;
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pc.pc-row .art {
  height: 308rpx;
}

.pic {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}

.glyph {
  position: relative;
  font-size: 104rpx;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.92);
  -webkit-text-stroke: 2px #141110;
  line-height: 1;
}

.rate {
  position: absolute;
  top: 10rpx;
  right: 10rpx;
  background: $yellow;
  border: 3rpx solid $ink;
  border-radius: 10rpx;
  padding: 2rpx 10rpx;
}

.rate-t {
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 800;
  color: $ink;
}

/* 午夜场：评分贴纸文字改深色 */
.theme-night .rate-t {
  color: #141110;
}

.info {
  padding-top: 14rpx;
}

.title {
  display: block;
  font-size: 24rpx;
  font-weight: 800;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta {
  display: block;
  margin-top: 5rpx;
  font-size: 18rpx;
  font-weight: 700;
  color: #8a8377;
  font-family: $font-mono;
  letter-spacing: 0.5rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 单行列表卡片 */
.pc.pc-list {
  width: 100%;
  display: flex;
  align-items: center;
  padding: 18rpx;
  background: $white;
  border: $bd;
  border-radius: 30rpx;
  box-shadow: $shadow-sm;
}

.pc.pc-list .art {
  width: 124rpx;
  height: 178rpx;
  flex: none;
  margin-right: 24rpx;
  border-radius: 16rpx;
  box-shadow: none;
}

.pc.pc-list .glyph {
  font-size: 58rpx;
}

.pc.pc-list .info {
  flex: 1;
  min-width: 0;
  padding-top: 0;
}

.pc.pc-list .title {
  white-space: normal;
  font-size: 27rpx;
}

.pc.pc-list .meta {
  margin-top: 10rpx;
  font-size: 20rpx;
}
</style>
