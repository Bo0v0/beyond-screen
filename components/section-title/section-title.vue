<template>
  <view class="st" :class="themeClass">
    <view class="left">
      <image class="motif" :src="icon" mode="aspectFit" />
      <text class="title">{{ title }}</text>
    </view>
    <view v-if="more" class="more" @click="$emit('more')">
      <text class="more-t">{{ more }}</text>
    </view>
  </view>
</template>

<script>
import { store } from '@/store'

export default {
  name: 'section-title',
  computed: {
    themeClass() {
      return 'theme-' + (store.theme || 'pop')
    }
  },
  props: {
    title: {
      type: String,
      default: ''
    },
    more: {
      type: String,
      default: ''
    },
    icon: {
      type: String,
      default: '/static/deco/spark.png'
    }
  },
  emits: ['more']
}
</script>

<style lang="scss" scoped>
.st {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 50rpx 36rpx 20rpx;
}

.left {
  display: flex;
  align-items: center;
}

/* 标题前的四角星（素材库·y2k 矢量图） */
.motif {
  width: 34rpx;
  height: 32rpx;
  margin-right: 10rpx;
  flex: none;
}

.theme-night .motif {
  filter: invert(1);
}

.title {
  font-size: 33rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

.more {
  display: flex;
  align-items: center;
  background: $yellow;
  border: 4rpx solid $ink;
  border-radius: 999rpx;
  padding: 7rpx 20rpx 7rpx 22rpx;
  box-shadow: $shadow-xs;
  transform: rotate(-2deg);
}

.more-t {
  font-family: $font-mono;
  font-size: 21rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  line-height: 1;
  color: $ink;
}

/* 午夜场：薄荷色胶囊上的文字改用深色 */
.theme-night .more-t {
  color: #10100e;
}
</style>
