<template>
  <view class="timeline-container" :class="[`theme-${currentTheme}`]">
    <block v-for="year in Object.keys(groupedTimeline).sort((a,b) => b - a)" :key="year">
      <view class="timeline-year" @tap="toggleYear(year)">
        <view class="year-header">
          <text class="year-text">{{ year }}</text>
          <text class="year-count">({{ groupedTimeline[year].length }})</text>
        </view>
        <text class="year-toggle" :class="{ 'year-toggle-rotate': expandedYear === year }">▼</text>
      </view>

      <view 
        class="timeline-group"
        :class="{ 'timeline-group-expanded': expandedYear === year }"
      >
        <view 
          class="timeline-item" 
          v-for="(item, index) in groupedTimeline[year]" 
          :key="index"
          :class="{ 'timeline-item-highlight': item.highlight }"
        >
          <view class="timeline-left">
            <view class="timeline-dot-wrapper">
              <view 
                class="timeline-dot" 
                :class="{ 'dot-with-icon': item.icon }"
                :style="{ backgroundColor: item.dotColor || primaryColor }"
              >
                <text v-if="item.icon" class="timeline-icon" :class="item.icon"></text>
              </view>
              <view 
                class="timeline-dot-ring"
                :class="{ 'highlight-pulse': item.highlight }"
              ></view>
            </view>
            <view class="timeline-line" v-if="index !== groupedTimeline[year].length - 1"></view>
          </view>
          
          <view class="timeline-right">
            <view class="timeline-card" :class="{ 'card-highlight': item.highlight }" @tap="$emit('item-click', item)">
              <view class="timeline-header">
                <view class="timeline-time-wrapper">
                  <text class="timeline-time">{{ shortTime(item.time) }}</text>
                  <text class="timeline-version" v-if="item.version">{{ item.version }}</text>
                </view>
                <view class="timeline-tags" v-if="item.tags">
                  <text 
                    v-for="(tag, tagIndex) in item.tags" 
                    :key="tagIndex" 
                    class="timeline-tag"
                    :style="{ backgroundColor: getTagColor(tag) }"
                  >{{ tag.text }}</text>
                </view>
              </view>
              
              <view class="timeline-title">{{ item.title }}</view>
              
              <view class="timeline-content-wrap">
                <view 
                  class="timeline-content"
                  :class="{
                    'timeline-content-collapsed': item.collapsed && !item.expanded,
                    'timeline-content-expanded': item.expanded
                  }"
                >{{ item.collapsed && !item.expanded ? shortText(item.content) : item.content }}</view>
                
                <view class="timeline-images" v-if="item.images && item.images.length">
                  <image 
                    v-for="(img, imgIndex) in item.images" 
                    :key="imgIndex"
                    :src="img.url || '/static/logo.png'"
                    mode="aspectFill"
                    @tap.stop="previewImage(item.images, imgIndex)"
                    class="timeline-image"
                    :class="{ 'single-image': item.images.length === 1 }"
                  ></image>
                </view>

                <view 
                  v-if="item.collapsed" 
                  class="timeline-expand"
                  @tap.stop="toggleExpand(index, year)"
                >
                  <text>{{ item.expanded ? '收起' : '展开' }}</text>
                  <text class="expand-icon" :class="{ 'expand-icon-rotate': item.expanded }">▼</text>
                </view>
              </view>

              <view class="timeline-go">去小萝卜报名 ›</view>

              <view class="timeline-footer" v-if="item.links">
                <view 
                  class="timeline-link" 
                  v-for="(link, linkIndex) in item.links" 
                  :key="linkIndex"
                  @tap="handleLink(link)"
                >
                  <text>{{ link.text }}</text>
                  <text class="link-arrow">→</text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </block>

    <view v-if="hasMore" class="load-more" @tap="loadMore">
      <text class="load-more-text">加载更多</text>
    </view>
  </view>
</template>

<script>
// 预设题配置
const THEMES = {
  default: {
    name: '默认蓝',
    primary: '#2979ff',
    dotColor: '#2979ff',
    tagColors: {
      feature: '#52c41a',
      bugfix: '#ff4d4f',
      optimization: '#1890ff',
      other: '#722ed1'
    }
  },
  green: {
    name: '清新绿',
    primary: '#00b578',
    dotColor: '#00b578',
    tagColors: {
      feature: '#52c41a',
      bugfix: '#ff7875',
      optimization: '#36cfc9',
      other: '#9254de'
    }
  },
  purple: {
    name: '优雅紫',
    primary: '#722ed1',
    dotColor: '#722ed1',
    tagColors: {
      feature: '#52c41a',
      bugfix: '#ff4d4f',
      optimization: '#2979ff',
      other: '#eb2f96'
    }
  },
  dark: {
    name: '暗夜',
    primary: '#177ddc',
    dotColor: '#177ddc',
    tagColors: {
      feature: '#49aa19',
      bugfix: '#d32029',
      optimization: '#177ddc',
      other: '#642ab5'
    }
  }
}

export default {
  name: 'Timeline',
  emits: ['item-click', 'load-more'],
  props: {
    timelineData: {
      type: Array,
      default: () => []
    },
    theme: {
      type: [String, Object],
      default: 'default'
    },
    themeColor: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      localTimelineData: [],
      hasMore: false,
      currentTheme: 'default',
      expandedYear: null
    }
  },
  computed: {
    groupedTimeline() {
      // 先按年份分组
      const groups = {};
      this.localTimelineData.forEach(item => {
        const year = new Date(item.time).getFullYear();
        if (!groups[year]) groups[year] = [];
        groups[year].push(item);
      });

      // 对每个年份组内的数据按时间排序
      Object.keys(groups).forEach(year => {
        groups[year].sort((a, b) => new Date(b.time) - new Date(a.time));
      });

      // 将对象转换为数组，按年份排序后再转回对象
      return Object.fromEntries(
        Object.entries(groups)
          .sort(([yearA], [yearB]) => Number(yearB) - Number(yearA))
      );
    },
    
    // 获取当前主题配置
    themeConfig() {
      // 如果是自定义主题对象
      if (typeof this.theme === 'object') {
        return {
          ...THEMES.default, // 默认值
          ...this.theme // 自定义值覆盖
        }
      }
      // 如果是预设主题名称
      return THEMES[this.theme] || THEMES.default
    },
    
    // 获取主题主色
    primaryColor() {
      return this.themeColor || this.themeConfig.primary
    }
  },
  methods: {
    // 时间只显示 月-日，年份交给分组标题
    shortTime(t) {
      return t ? String(t).slice(5) : '';
    },
    // 收起时按字数截断（小程序对 line-clamp / mask 支持不稳，直接截字符串最可靠）
    shortText(t) {
      if (!t) return '';
      return t.length > 60 ? t.slice(0, 60) + '…' : t;
    },
    previewImage(images, current) {
      uni.previewImage({
        urls: images.map(img => img.url),
        current: images[current].url
      });
    },
    toggleExpand(index, year) {
      const yearGroup = this.localTimelineData.filter(
        item => new Date(item.time).getFullYear().toString() === year
      );
      yearGroup[index].expanded = !yearGroup[index].expanded;
    },
    handleLink(link) {
      if (link.type === 'url') {
        // 处理外部链接
        // #ifdef H5
        window.open(link.url, '_blank');
        // #endif
        
        // #ifdef APP-PLUS
        plus.runtime.openURL(link.url);
        // #endif
        
        // #ifdef MP
        uni.setClipboardData({
          data: link.url,
          success: () => {
            uni.showToast({
              title: '链接已复制',
              icon: 'none'
            });
          }
        });
        // #endif
      } else {
        // 处理页面跳转
        uni.navigateTo({
          url: link.url
        });
      }
    },
    loadMore() {
      this.$emit('load-more');
    },
    // 获取标签颜色
    getTagColor(tag) {
      if (tag.color) return tag.color;
      const tagType = tag.type || 'other';
      return this.themeConfig.tagColors[tagType] || this.primaryColor;
    },
    // 新增：切换年份展开状态
    toggleYear(year) {
      if (this.expandedYear === year) {
        this.expandedYear = null;
      } else {
        this.expandedYear = year;
      }
    }
  },
  watch: {
    theme: {
      immediate: true,
      handler(newTheme) {
        this.currentTheme = typeof newTheme === 'string' ? newTheme : 'custom';
      }
    },
    timelineData: {
      immediate: true,
      handler(newData) {
        // 对数据进行时间排序，最新的在前面
        const sortedData = [...newData].sort((a, b) => {
          return new Date(b.time) - new Date(a.time);
        });
        
        // 处理展开/收起状态
        this.localTimelineData = sortedData.map(item => ({
          ...item,
          expanded: false,
          collapsed: item.content && item.content.length > 60
        }));
        
        this.hasMore = newData.length >= 10;
        
        // 默认展开最新的年份
        if (!this.expandedYear && sortedData.length > 0) {
          this.expandedYear = new Date(sortedData[0].time).getFullYear().toString();
        }
      }
    }
  }
}
</script>

<style scoped>
/* 基础容器式 */
.timeline-container {
  padding: 30rpx;
  background: var(--theme-page-bg);
  min-height: 100vh;
}

/* 时间轴项目样式 */
.timeline-item {
  display: flex;
  position: relative;
  padding-bottom: 50rpx;
}

/* 左侧时间轴样式 */
.timeline-left {
  position: relative;
  width: 30rpx;
  margin-right: 30rpx;
  flex-shrink: 0;
}

/* 时间轴圆点样式 */
.timeline-dot-wrapper {
  position: relative;
  width: 30rpx;
  height: 30rpx;
}

.timeline-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  position: absolute;
  left: 7rpx;
  top: 7rpx;
  z-index: 2;
  background: linear-gradient(45deg, var(--theme-primary), var(--theme-primary-light));
  box-shadow: 0 0 15rpx var(--theme-primary);
}

.timeline-dot-ring {
  width: 30rpx;
  height: 30rpx;
  border: 2rpx solid var(--theme-primary);
  border-radius: 50%;
  position: absolute;
  left: 0;
  top: 0;
  opacity: 0.3;
  animation: ringPulse 2s infinite ease-out;
}

/* 连接线样式 */
.timeline-line {
  position: absolute;
  left: 14rpx;
  top: 30rpx;
  width: 2rpx;
  height: calc(100% - 20rpx);
  background: linear-gradient(
    to bottom,
    var(--theme-primary) 0%,
    var(--theme-primary-light) 100%
  );
  opacity: 0.2;
}

/* 右侧内容区域样式 */
.timeline-right {
  flex: 1;
}

/* 卡片样式 */
.timeline-card {
  background-color: var(--theme-card-bg);
  border-radius: 16rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 20rpx var(--theme-card-shadow);
  position: relative;
  transition: all 0.3s ease;
  border: 1rpx solid rgba(0, 0, 0, 0.05);
  backdrop-filter: blur(10px);
  overflow: hidden;
}

/* 添加卡片装饰效果 */
.timeline-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  width: 6rpx;
  height: 100%;
  background: linear-gradient(to bottom, var(--theme-primary), var(--theme-primary-light));
  border-radius: 6rpx 0 0 6rpx;
}

/* 年份标题样式修改 */
.timeline-year {
  padding: 40rpx 0 30rpx;
  position: relative;
}

.year-header {
  display: flex;
  align-items: baseline;
  gap: 12rpx;
}

.year-toggle {
  font-size: 24rpx;
  color: var(--theme-primary);
  transition: transform 0.3s ease;
}

.year-toggle-rotate {
  transform: rotate(180deg);
}

/* 分组内容样式 */
.timeline-group {
  max-height: 0;
  overflow: hidden;
  transition: all 0.3s ease-out;
  opacity: 0;
  background-color: var(--theme-page-bg);
}

.timeline-group-expanded {
  max-height: 9999rpx;
  opacity: 1;
  transition: all 0.3s ease-in;
}

/* 添加点击反馈效果 */
.timeline-year:active {
  opacity: 0.8;
}

/* 优化年份样式 */
.year-text {
  font-size: 56rpx;
  font-weight: 800;
  background: linear-gradient(45deg, var(--theme-primary), var(--theme-primary-light));
  -webkit-background-clip: text;
  color: transparent;
  text-shadow: 0 2rpx 4rpx rgba(0, 0, 0, 0.1);
  letter-spacing: 2px;
}

.year-count {
  font-size: 24rpx;
  background: linear-gradient(45deg, var(--theme-primary), var(--theme-primary-light));
  color: #fff;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  box-shadow: 0 2rpx 8rpx var(--theme-tag-shadow);
}

/* 头部样式 */
.timeline-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
}

.timeline-time-wrapper {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.timeline-time {
  font-size: 24rpx;
  color: var(--theme-text);
  background: linear-gradient(45deg, var(--theme-bg-light), transparent);
  padding: 6rpx 20rpx;
  border-radius: 20rpx;
  backdrop-filter: blur(5px);
}

.timeline-version {
  font-size: 22rpx;
  color: var(--theme-primary);
  background: var(--theme-bg-light);
  padding: 4rpx 16rpx;
  border-radius: 12rpx;
  font-weight: 500;
}

/* 标签样式 */
.timeline-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
}

.timeline-tag {
  font-size: 20rpx;
  color: #fff;
  padding: 6rpx 20rpx;
  border-radius: 20rpx;
  background: linear-gradient(45deg, var(--tag-color), var(--tag-color-light));
  box-shadow: 0 2rpx 8rpx var(--theme-tag-shadow);
  backdrop-filter: blur(5px);
}

/* 标题样式 */
.timeline-title {
  font-size: 30rpx;
  color: var(--theme-title);
  font-weight: 600;
  margin-bottom: 12rpx;
  line-height: 1.4;
}

/* 内容样式 */
.timeline-content {
  font-size: 26rpx;
  color: var(--theme-text);
  line-height: 1.6;
  transition: max-height 0.3s ease-out;
  position: relative;
}

.timeline-content-collapsed {
  max-height: 120rpx;
  overflow: hidden;
  mask-image: linear-gradient(to bottom, #000 80%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, #000 80%, transparent 100%);
}

.timeline-content-expanded {
  max-height: 2000rpx; /* 设置一个足够大的值 */
  transition: max-height 0.3s ease-in;
}

/* 图片样式 */
.timeline-images {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 16rpx;
}

.timeline-image {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.timeline-image:active {
  transform: scale(0.98);
  opacity: 0.9;
}

.single-image {
  width: 300rpx;
  height: 200rpx;
}

/* 展开按钮样式 */
.timeline-expand {
  color: var(--theme-primary);
  font-size: 24rpx;
  padding: 20rpx 0;
  text-align: center;
  background: linear-gradient(to bottom, transparent, var(--theme-card-bg));
  backdrop-filter: blur(5px);
  margin-top: -50rpx;
  position: relative;
  z-index: 1;
}

.expand-icon {
  display: inline-block;
  transition: transform 0.3s ease;
  margin-left: 4rpx;
}

.expand-icon-rotate {
  transform: rotate(180deg);
}

/* 添加展开/折叠时的渐变效果 */
.timeline-content::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 40rpx;
  background: linear-gradient(to bottom, transparent, var(--theme-card-bg));
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.timeline-content-collapsed::after {
  opacity: 1;
}

/* 底部样式 */
.timeline-footer {
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid var(--theme-bg-light);
  display: flex;
  gap: 16rpx;
}

.timeline-link {
  font-size: 24rpx;
  color: var(--theme-primary);
  padding: 8rpx 24rpx;
  border-radius: 8rpx;
  background: var(--theme-bg-light);
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.timeline-link::after {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(45deg, transparent, rgba(255, 255, 255, 0.1), transparent);
  transform: translateX(-100%);
  transition: transform 0.3s ease;
}

.timeline-link:active::after {
  transform: translateX(100%);
}

.link-arrow {
  transition: transform 0.3s ease;
}

.timeline-link:active .link-arrow {
  transform: translateX(4rpx);
}

/* 加载更多样式 */
.load-more {
  text-align: center;
  padding: 30rpx 0;
  color: #999;
  font-size: 26rpx;
}

/* 主题变量补充 */
.theme-default {
  --theme-primary: #2979ff;
  --theme-primary-light: rgba(41, 121, 255, 0.8);
  --theme-bg: #ffffff;
  --theme-bg-light: rgba(41, 121, 255, 0.05);
  --theme-title: #333333;
  --theme-text: #666666;
  --theme-tag-shadow: rgba(41, 121, 255, 0.1);
  --theme-page-bg: #f5f7fa;
  --theme-card-bg: #ffffff;
  --theme-card-shadow: rgba(0, 0, 0, 0.06);
}

.theme-green {
  --theme-primary: #00b578;
  --theme-primary-light: rgba(0, 181, 120, 0.8);
  --theme-bg: #ffffff;
  --theme-bg-light: rgba(0, 181, 120, 0.05);
  --theme-title: #333333;
  --theme-text: #666666;
  --theme-tag-shadow: rgba(0, 181, 120, 0.1);
  --theme-page-bg: #f0f9f6;
  --theme-card-bg: #ffffff;
  --theme-card-shadow: rgba(0, 181, 120, 0.06);
}

.theme-purple {
  --theme-primary: #722ed1;
  --theme-primary-light: rgba(114, 46, 209, 0.8);
  --theme-bg: #ffffff;
  --theme-bg-light: rgba(114, 46, 209, 0.08);
  --theme-title: #333333;
  --theme-text: #666666;
  --theme-tag-shadow: rgba(114, 46, 209, 0.15);
  --theme-page-bg: #f9f0ff;
  --theme-card-bg: rgba(255, 255, 255, 0.9);
  --theme-card-shadow: rgba(114, 46, 209, 0.1);
  --tag-color: var(--theme-primary);
  --tag-color-light: var(--theme-primary-light);
}

.theme-dark {
  --theme-primary: #177ddc;
  --theme-primary-light: rgba(23, 125, 220, 0.8);
  --theme-bg: #1a1a1a;
  --theme-bg-light: rgba(23, 125, 220, 0.1);
  --theme-title: #ffffff;
  --theme-text: #999999;
  --theme-tag-shadow: rgba(23, 125, 220, 0.2);
  --theme-page-bg: #141414;
  --theme-card-bg: #1f1f1f;
  --theme-card-shadow: rgba(0, 0, 0, 0.2);
}

/* 暗色主题适配 */
@media (prefers-color-scheme: dark) {
  .timeline-card {
    background-color: var(--theme-card-bg);
    box-shadow: 0 4rpx 16rpx var(--theme-card-shadow);
  }
  
  .timeline-title {
    color: var(--theme-title);
  }
  
  .timeline-content {
    color: var(--theme-text);
  }
  
  .timeline-time,
  .timeline-version {
    background: var(--theme-bg-light);
    color: var(--theme-text);
  }
  
  .year-count {
    background: var(--theme-bg-light);
  }
  
  .timeline-footer {
    border-top-color: var(--theme-bg-light);
  }
}

/* 添加动画效果 */
@keyframes ringPulse {
  0% { transform: scale(0.8); opacity: 0.3; }
  50% { transform: scale(1.2); opacity: 0.1; }
  100% { transform: scale(0.8); opacity: 0.3; }
}
/* ===== 项目内波普风格覆盖（覆盖插件默认蓝色主题） ===== */
.timeline-container {
  --theme-primary: #FF2D7A;
  --theme-primary-light: rgba(255, 45, 122, 0.8);
  --theme-page-bg: transparent;
  --theme-card-bg: #FFFFFF;
  --theme-title: #141110;
  --theme-text: rgba(20, 17, 16, 0.6);
  --theme-bg-light: rgba(255, 45, 122, 0.06);
  --theme-tag-shadow: rgba(255, 45, 122, 0.15);
  padding: 0;
  min-height: 0;
  background: transparent;
}

.timeline-year {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14rpx 0 12rpx;
}
.year-header {
  align-items: center;
  gap: 8rpx;
}
.year-text {
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  background: none;
  -webkit-background-clip: initial;
  color: #141110;
  text-shadow: none;
}
.year-count {
  font-size: 16rpx;
  font-weight: 900;
  padding: 2rpx 10rpx;
  border-radius: 999rpx;
  background: #FFD400;
  color: #141110;
  box-shadow: none;
}
.year-toggle {
  font-size: 18rpx;
  color: #141110;
}

.timeline-item {
  padding-bottom: 26rpx;
}
.timeline-left {
  width: 24rpx;
  margin-right: 18rpx;
}
.timeline-dot-wrapper {
  width: 24rpx;
  height: 24rpx;
}
.timeline-dot {
  width: 12rpx;
  height: 12rpx;
  left: 6rpx;
  top: 6rpx;
  background: #FF2D7A;
  box-shadow: none;
}
.timeline-dot-ring {
  width: 24rpx;
  height: 24rpx;
  border: 2rpx solid #141110;
  opacity: 1;
  animation: none;
}
.timeline-line {
  left: 11rpx;
  width: 2rpx;
  background: rgba(20, 17, 16, 0.22);
  opacity: 1;
}

.timeline-card {
  padding: 16rpx 18rpx 14rpx;
  border-radius: 14rpx;
  border: 3rpx solid #141110;
  box-shadow: 5rpx 5rpx 0 rgba(20, 17, 16, 0.85);
}
.timeline-card::before {
  width: 0;
}

.timeline-header {
  align-items: flex-start;
  margin-bottom: 8rpx;
}
.timeline-time {
  font-size: 22rpx;
  font-weight: 900;
  color: #141110;
  background: #FFD400;
  border: 2rpx solid #141110;
  border-radius: 8rpx;
  padding: 2rpx 10rpx;
}
.timeline-version {
  font-size: 17rpx;
  font-weight: 700;
  color: rgba(20, 17, 16, 0.5);
  background: transparent;
  padding: 0;
  margin-left: 8rpx;
}
.timeline-tags {
  gap: 6rpx;
}
.timeline-tag {
  font-size: 15rpx;
  font-weight: 900;
  color: #fff;
  padding: 2rpx 10rpx;
  border-radius: 999rpx;
  box-shadow: none;
  border: 2rpx solid #141110;
}

.timeline-title {
  margin-top: 8rpx;
  font-size: 26rpx;
  font-weight: 900;
  line-height: 1.45;
  color: #141110;
}
.timeline-content {
  white-space: pre-line;
  font-size: 20rpx;
  line-height: 1.65;
  color: rgba(20, 17, 16, 0.6);
}
.timeline-images {
  margin-top: 12rpx;
}
.timeline-image {
  width: 150rpx;
  height: 150rpx;
  border: 2rpx solid #141110;
  border-radius: 10rpx;
  box-shadow: none;
}
.single-image {
  width: 100%;
  height: 200rpx;
}
.timeline-expand {
  margin-top: 0;
  padding: 8rpx 0 0;
  background: none;
  font-size: 18rpx;
  font-weight: 800;
  color: #FF2D7A;
}
.timeline-content-expanded {
  max-height: none;
}
.timeline-content-collapsed {
  max-height: none;
  overflow: visible;
  mask-image: none;
  -webkit-mask-image: none;
}
.timeline-go {
  margin-top: 10rpx;
  font-size: 18rpx;
  font-weight: 800;
  color: #FF2D7A;
  text-align: right;
}
</style> 