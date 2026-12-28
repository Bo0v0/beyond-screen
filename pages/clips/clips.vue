<template>
  <view class="page" :class="themeClass">
    <!-- 顶栏 -->
    <view class="topbar" :style="{ paddingTop: statusBar + 'px' }">
      <view class="back" @click="back">
        <text class="back-arrow">‹</text>
      </view>
      <view class="tcenter">
        <text class="h1">拉片实验室</text>
        <text class="hsub">FILM LAB</text>
      </view>
      <view class="back ghost"></view>
    </view>

    <!-- 搜索 -->
    <view class="searchrow">
      <view class="searchbox">
        <text class="sicon">⌕</text>
        <input
          class="sinput"
          v-model="kw"
          placeholder="输入电影名，搜全网拉片"
          placeholder-class="sph"
          confirm-type="search"
          @confirm="doSearch"
        />
        <text v-if="kw" class="sclear" @click="clearKw">✕</text>
      </view>
      <view class="sbtn" hover-class="pressed" :hover-stay-time="60" @click="doSearch">
        <text class="sbtn-t">搜索</text>
      </view>
    </view>

    <!-- 推荐视频 / 搜索结果 -->
    <view class="block">
      <view class="bhead">
        <view class="bx magenta"></view>
        <text class="bt">{{ listTitle }}</text>
        <text v-if="shown.length" class="bmore">{{ shown.length }} 条</text>
      </view>

      <!-- 筛选（实时搜索后出现）：B 站官方搜索参数，切换即重新搜索 -->
      <view v-if="fromCloud && searched" class="ftabs">
        <view class="ftab-row">
          <text class="ftab-label">排序</text>
          <view
            v-for="t in SORTS"
            :key="t.name"
            class="ftab"
            :class="{ on: sortTab === t.name }"
            hover-class="ftab-hover"
            :hover-stay-time="60"
            @click="pickFilter('sort', t)"
          >
            <text class="ftab-t">{{ t.name }}</text>
          </view>
        </view>
        <view class="ftab-row">
          <text class="ftab-label">时长</text>
          <view
            v-for="t in DURS"
            :key="t.name"
            class="ftab"
            :class="{ on: durTab === t.name }"
            hover-class="ftab-hover"
            :hover-stay-time="60"
            @click="pickFilter('dur', t)"
          >
            <text class="ftab-t">{{ t.name }}</text>
          </view>
        </view>
        <view class="ftab-row">
          <text class="ftab-label">分区</text>
          <view
            v-for="t in ZONES"
            :key="t.name"
            class="ftab"
            :class="{ on: zoneTab === t.name }"
            hover-class="ftab-hover"
            :hover-stay-time="60"
            @click="pickFilter('zone', t)"
          >
            <text class="ftab-t">{{ t.name }}</text>
          </view>
        </view>
      </view>

      <view v-if="loading" class="state">
        <text class="state-t">正在全网搜拉片…</text>
      </view>

      <view v-else-if="shown.length" class="vlist">
        <view
          v-for="c in shown"
          :key="c.bvid"
          class="vcard"
          hover-class="vhover"
          :hover-stay-time="60"
          @click="goClip(c)"
        >
          <view class="vcover">
            <image v-if="c.pic" class="vimg" :src="c.pic" mode="aspectFill" />
            <text v-if="c.duration" class="vdur">{{ c.duration }}</text>
          </view>
          <view class="vbody">
            <text class="vtitle">{{ c.title }}</text>
            <text class="vauthor">{{ c.author }}</text>
            <view class="vmeta">
              <text class="vplays">{{ fmtPlay(c.play) }} 次观看</text>
              <text class="vtag">bilibili</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 去B站看更多 -->
      <view
        v-if="searched && results.length"
        class="more"
        hover-class="more-hover"
        :hover-stay-time="60"
        @click="goBiliMore"
      >
        <text class="more-t">在 B 站查看更多 ›</text>
      </view>

      <view v-else-if="searched && results.length" class="state">
        <text class="state-t">没找到「{{ searched }}」的相关视频</text>
        <text class="state-s">换个关键词或筛选条件试试</text>
      </view>
    </view>

    <!-- 经典拉片片库（参考片库形式） -->
    <view class="block">
      <view class="bhead">
        <view class="bx"></view>
        <text class="bt">经典拉片片库</text>
        <text class="bmore">{{ classics.length }} 部</text>
      </view>
      <view class="flist">
        <view
          v-for="name in classics"
          :key="name"
          class="frow"
          hover-class="vhover"
          :hover-stay-time="60"
          @click="showFilm(name)"
        >
          <view class="fposter">
            <image v-if="firstClip(name) && firstClip(name).pic" class="fimg" :src="firstClip(name).pic" mode="aspectFill" />
            <text v-else class="fg">{{ name.slice(0, 1) }}</text>
          </view>
          <text class="fname">{{ name }}</text>
        </view>
      </view>
    </view>

    <view class="footgap"></view>
  </view>
</template>

<script>
import { FILM_CLIPS, getFilmClips } from '@/utils/bili-clips'

export default {
  data() {
    return {
      statusBar: 20,
      kw: '',
      classics: Object.keys(FILM_CLIPS),
      results: [],
      searched: '',
      loading: false,
      fromCloud: false,
      sortTab: '综合排序',
      durTab: '全部时长',
      zoneTab: '全部分区',
      SORTS: [
        { name: '综合排序', v: '' },
        { name: '最多播放', v: 'click' },
        { name: '最新发布', v: 'pubdate' }
      ],
      DURS: [
        { name: '全部时长', v: 0 },
        { name: '10分钟内', v: 1 },
        { name: '10-30分钟', v: 2 },
        { name: '30分钟+', v: 3 }
      ],
      // 分区筛选：按 B 站返回的官方分区名（typename）归类
      ZONES: [
        { name: '全部分区', re: null },
        { name: '电影', re: /电影$/ },
        { name: '影视区', re: /影视|电影|短片|小剧场|预告/ },
        { name: '知识区', re: /科普|社科|心理|人文|历史|校园|职场|设计|野生|科学/ }
      ]
    }
  },
  computed: {
    listTitle() {
      return this.searched ? '「' + this.searched + '」' : '推荐视频'
    },
    // 推荐视频：内置清单里播放量最高的 8 条
    recos() {
      const all = []
      Object.keys(FILM_CLIPS).forEach((name) => {
        FILM_CLIPS[name].forEach((c) => all.push(c))
      })
      all.sort((a, b) => (Number(b.play) || 0) - (Number(a.play) || 0))
      return all.slice(0, 8)
    },
    // 结果区实际展示的列表：没搜索时给推荐
    shown() {
      if (!(this.searched || this.loading)) return this.recos
      const z = this.ZONES.find((x) => x.name === this.zoneTab)
      const list = z && z.re ? this.results.filter((c) => z.re.test(c.tname || '')) : this.results
      return list.slice(0, 8)
    }
  },
  onLoad() {
    const sys = uni.getSystemInfoSync()
    this.statusBar = sys.statusBarHeight || 20
  },
  methods: {
    back() {
      uni.navigateBack()
    },
    clearKw() {
      this.kw = ''
      this.results = []
      this.searched = ''
      this.fromCloud = false
      this.zoneTab = '全部分区'
    },
    // 经典片库点击：内置清单秒开，不出筛选条
    showFilm(name) {
      this.results = getFilmClips(name)
      this.searched = name
      this.fromCloud = false
      this.zoneTab = '全部分区'
    },
    // 用户切换筛选：排序/时长重新搜索（B 站官方参数），分区本地过滤
    pickFilter(kind, t) {
      if (kind === 'sort') {
        if (this.sortTab === t.name) return
        this.sortTab = t.name
        this.runSearch()
      } else if (kind === 'dur') {
        if (this.durTab === t.name) return
        this.durTab = t.name
        this.runSearch()
      } else {
        this.zoneTab = t.name
      }
    },
    firstClip(name) {
      const arr = getFilmClips(name)
      return arr && arr.length ? arr[0] : null
    },
    // 供模板角标调用
    getFilmClips(name) {
      return getFilmClips(name)
    },
    // 搜索框触发：记录关键词并执行
    doSearch() {
      const k = (this.kw || '').trim()
      if (!k || this.loading) return
      this.searched = k
      this.fromCloud = true
      this.zoneTab = '全部分区'
      this.runSearch()
    },
    // 实际调云函数：带上用户选的排序/时长（B 站官方筛选参数）
    runSearch() {
      const k = this.searched
      if (!k || this.loading) return
      this.loading = true
      this.results = []
      const order = (this.SORTS.find((x) => x.name === this.sortTab) || {}).v || ''
      const duration = (this.DURS.find((x) => x.name === this.durTab) || {}).v || 0
      uniCloud
        .importObject('bili-clips-search', { customUI: true })
        .search(k, { order, duration })
        .then((res) => {
          console.log('[SCREEN] 拉片页云搜索:', JSON.stringify(res))
          this.results = (res && res.ok && res.list) || []
        })
        .catch(() => {
          this.results = []
        })
        .finally(() => {
          this.loading = false
        })
    },
    fmtPlay(n) {
      const v = Number(n) || 0
      if (v >= 100000000) return (v / 100000000).toFixed(1).replace(/\.0$/, '') + '亿'
      if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + '万'
      return String(v)
    },
    // 跳 B 站小程序搜索页查看更多；失败兜底复制网页搜索链接
    goBiliMore() {
      const kw = encodeURIComponent(this.searched || '')
      uni.navigateToMiniProgram({
        appId: 'wx7564fd5313d24844',
        path: 'pages/search/search?keyword=' + kw,
        fail: () => {
          uni.setClipboardData({
            data: 'https://search.bilibili.com/all?keyword=' + kw,
            success: () => uni.showToast({ title: '已复制链接，去浏览器打开', icon: 'none' })
          })
        }
      })
    },
    // 跳 B 站官方小程序对应视频（aid 内置或云函数返回）；失败复制链接兜底
    goClip(c) {
      if (!c || !c.bvid) return
      const copyLink = () => {
        uni.setClipboardData({
          data: 'https://www.bilibili.com/video/' + c.bvid,
          success() {
            uni.showToast({ title: '已在剪贴板，去浏览器打开即可观看', icon: 'none' })
          }
        })
      }
      if (!c.aid) {
        copyLink()
        return
      }
      const ts = Date.now()
      uni.navigateToMiniProgram({
        appId: 'wx7564fd5313d24844',
        path: 'pages/video/video?__preload_=' + (ts * 10 + 3) + '&__key_=' + (ts * 10 + 4) + '&avid=' + c.aid,
        envVersion: 'release',
        fail: copyLink
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: $paper;
}

/* 顶栏 */
.topbar {
  display: flex;
  align-items: center;
  padding: 12rpx 28rpx 16rpx;
  position: relative;
}
.back {
  width: 64rpx;
  height: 64rpx;
  border: 4rpx solid $ink;
  border-radius: 18rpx;
  background: $white;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 6rpx 6rpx 0 $ink;
}
.back-arrow {
  font-size: 44rpx;
  font-weight: 900;
  color: $ink;
  margin-top: -6rpx;
}
.back.ghost {
  visibility: hidden;
}
.tcenter {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.h1 {
  font-size: 36rpx;
  font-weight: 900;
  color: $ink;
  letter-spacing: 2rpx;
}
.hsub {
  font-size: 20rpx;
  color: #9a9384;
  letter-spacing: 6rpx;
  margin-top: 2rpx;
}

/* 搜索 */
.searchrow {
  display: flex;
  gap: 16rpx;
  padding: 8rpx 28rpx 4rpx;
}
.searchbox {
  flex: 1;
  display: flex;
  align-items: center;
  background: $white;
  border: 4rpx solid $ink;
  border-radius: 20rpx;
  padding: 0 20rpx;
  height: 76rpx;
  box-shadow: 8rpx 8rpx 0 rgba(20, 17, 16, 0.15);
}
.sicon {
  font-size: 34rpx;
  color: $ink;
  margin-right: 12rpx;
}
.sinput {
  flex: 1;
  font-size: 28rpx;
  color: $ink;
}
.sph {
  color: #b5ada0;
}
.sclear {
  font-size: 26rpx;
  color: #9a9384;
  padding: 8rpx;
}
.sbtn {
  height: 76rpx;
  padding: 0 34rpx;
  background: #ffd400;
  border: 4rpx solid $ink;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  box-shadow: 8rpx 8rpx 0 $ink;
}
.sbtn-t {
  font-size: 28rpx;
  font-weight: 900;
  color: $ink;
}
.pressed {
  transform: translate(4rpx, 4rpx);
  box-shadow: 4rpx 4rpx 0 $ink;
}

/* 板块标题（共用） */
.bhead {
  display: flex;
  align-items: center;
  margin-bottom: 18rpx;
}
.bx {
  width: 22rpx;
  height: 22rpx;
  background: #11c8ff;
  border: 3rpx solid $ink;
  margin-right: 14rpx;
}
.bx.magenta {
  background: #ff2d7a;
}
.bt {
  font-size: 30rpx;
  font-weight: 900;
  color: $ink;
  flex: 1;
}
.bmore {
  font-size: 22rpx;
  color: #9a9384;
}

/* 经典拉片片库：片库式海报横条卡 */
.flist {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}
.frow {
  width: calc((100% - 20rpx) / 2);
  display: flex;
  flex-direction: column;
}
.fposter {
  position: relative;
  width: 100%;
  height: 240rpx;
  background: #e8e2d5;
  border-radius: 14rpx;
  overflow: hidden;
}
.fimg {
  width: 100%;
  height: 100%;
}
.fg {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 72rpx;
  font-weight: 900;
  color: rgba(20, 17, 16, 0.35);
}
.fname {
  margin-top: 10rpx;
  font-size: 26rpx;
  font-weight: 700;
  color: $ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 结果列表 */
.block {
  padding: 28rpx 28rpx 0;
}
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60rpx 0;
  gap: 12rpx;
}
.state-t {
  font-size: 28rpx;
  color: #9a9384;
}
.state-s {
  font-size: 24rpx;
  color: #b5ada0;
}

.vlist {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}
.vcard {
  display: flex;
  gap: 16rpx;
  background: $white;
  border-radius: 16rpx;
  padding: 14rpx;
}
.vhover {
  background: #f6f2e8;
}
.vcover {
  position: relative;
  width: 260rpx;
  height: 146rpx;
  background: #eee;
  border-radius: 12rpx;
  overflow: hidden;
  flex-shrink: 0;
}
.vimg {
  width: 100%;
  height: 100%;
}
.vdur {
  position: absolute;
  right: 8rpx;
  bottom: 8rpx;
  background: rgba(0, 0, 0, 0.7);
  color: $white;
  font-size: 20rpx;
  padding: 2rpx 10rpx;
  border-radius: 8rpx;
}
.vbody {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.vtitle {
  font-size: 28rpx;
  font-weight: 700;
  color: $ink;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.vauthor {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #999;
  max-width: 320rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.vmeta {
  display: flex;
  align-items: center;
  gap: 14rpx;
  margin-top: auto;
}
.vplays {
  font-size: 22rpx;
  color: #999;
}
.vtag {
  font-size: 20rpx;
  color: #fb7299;
  font-weight: 700;
}

/* 官方筛选条：排序 / 时长 */
.ftabs {
  margin-bottom: 18rpx;
}
.ftab-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 12rpx;
}
.ftab-label {
  font-size: 22rpx;
  color: #9a9384;
  margin-right: 4rpx;
}
.ftab {
  background: $white;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  padding: 6rpx 22rpx;
}
.ftab.on {
  background: #ffd400;
}
.ftab-hover {
  opacity: 0.8;
}
.ftab-t {
  font-size: 24rpx;
  font-weight: 700;
  color: $ink;
}

/* 去B站看更多 */
.more {
  margin-top: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $white;
  border: 3rpx solid #fb7299;
  border-radius: 999rpx;
  padding: 18rpx 0;
}
.more-hover {
  background: #fff0f4;
}
.more-t {
  font-size: 26rpx;
  font-weight: 700;
  color: #fb7299;
}

.footgap {
  height: 60rpx;
}

/* ===== 午夜场主题局部校正（浅色主题不受影响） ===== */
/* 搜索钮 / 筛选选中 tab：写死黄底 + $ink 文字描边，夜间米白 → 锁墨（病根1） */
.theme-night .sbtn {
  border-color: #141110;
  box-shadow: 8rpx 8rpx 0 #141110;
}
.theme-night .sbtn-t {
  color: #141110;
}
.theme-night .ftab.on {
  border-color: #141110;
}
.theme-night .ftab.on .ftab-t {
  color: #141110;
}
/* 写死的浅色底翻深（病根4）：片库海报位 / 视频封面位 / 按压反馈 */
.theme-night .fposter,
.theme-night .vcover {
  background: var(--white);
}
.theme-night .vhover,
.theme-night .more-hover {
  background: var(--gray-2);
}
/* 写死的深色字 / 深色投影翻米白系（病根3） */
.theme-night .fg {
  color: rgba(240, 234, 223, 0.35);
}
.theme-night .searchbox {
  box-shadow: 8rpx 8rpx 0 rgba(240, 234, 223, 0.15);
}
.theme-night .back {
  box-shadow: 6rpx 6rpx 0 rgba(240, 234, 223, 0.25);
}
/* 时长角标 $white 作文字色，夜间翻深 → 锁白 */
.theme-night .vdur {
  color: #fff;
}
</style>
