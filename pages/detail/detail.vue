<template>
  <view class="page" :class="themeClass">
    <view class="grain"></view>
    <block v-if="movie">
      <view class="hero" :style="{ background: grad }">
        <image
          v-if="movie.backdrop"
          class="hero-img"
          :src="movie.backdrop"
          mode="aspectFill"
        />
        <view v-if="movie.backdrop" class="hero-shade"></view>
        <view class="halftone"></view>
        <view class="ring"></view>
        <text v-if="!movie.backdrop" class="ghost">{{ movie.glyph }}</text>
        <view class="fade"></view>

        <view class="back" :style="{ top: statusBar + 12 + 'px' }" @click="back">
          <text class="back-arrow">‹</text>
        </view>

        <view class="hero-top">
          <text class="h1">{{ movie.title }}</text>
          <text class="en">{{ movie.originalTitle }}</text>
        </view>
      </view>

      <view class="score-panel">
        <view class="score-main">
          <text class="score-num">{{ movie.rating || '—' }}</text>
          <text class="score-label">TMDB RATING</text>
        </view>
        <view class="score-bars">
          <view v-for="b in bars" :key="b.star" class="sbar">
            <text class="sbar-k">{{ b.star }}★</text>
            <view class="track">
              <view class="fill" :style="{ width: b.pct + '%' }"></view>
            </view>
            <text class="sbar-v">{{ b.pct }}%</text>
          </view>
        </view>
      </view>

      <view class="tags">
        <text v-for="g in movie.genres" :key="g" class="tag hl">{{ g }}</text>
        <text class="tag">{{ movie.year }}</text>
        <text v-if="movie.runtime" class="tag">{{ movie.runtime }} min</text>
        <text v-if="movie.tagline" class="tag hl2">{{ movie.tagline }}</text>
      </view>

      <view class="block">
        <view class="bhead">
          <view class="bx"></view>
          <text class="bt">剧情简介</text>
        </view>
        <text class="btext">{{ movie.overview }}</text>
      </view>

      <view v-if="movie.cast && movie.cast.length" class="block">
        <view class="bhead">
          <view class="bx lilac"></view>
          <text class="bt">演职员</text>
          <text
            v-if="movie.castTotal > movie.cast.length"
            class="bmore"
            @click="goCast"
          >全部 {{ movie.castTotal }} 人 ›</text>
        </view>
        <scroll-view class="cast" scroll-x :enable-flex="true">
          <view class="cast-inner">
            <view
              v-for="(c, i) in movie.cast"
              :key="i"
              class="cast-item"
              hover-class="cast-hover"
              :hover-stay-time="60"
              @click="goPerson(c)"
            >
              <view class="cast-av" :style="{ background: c.color }">
                <image v-if="c.avatar" class="cast-img" :src="c.avatar" mode="aspectFill" />
                <text v-else class="cast-g">{{ c.glyph }}</text>
              </view>
              <text class="cast-name">{{ c.name }}</text>
              <text class="cast-char">{{ c.char }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <view v-if="movie.stills && movie.stills.length" class="block">
        <view class="bhead">
          <view class="bx cyan"></view>
          <text class="bt">剧照</text>
          <text
            v-if="movie.stillTotal > movie.stills.length"
            class="bmore"
            @click="goStills"
          >全部 {{ movie.stillTotal }} 张 ›</text>
        </view>
        <scroll-view class="stills" scroll-x :enable-flex="true">
          <view class="stills-inner">
            <view
              v-for="(s, i) in movie.stills"
              :key="i"
              class="still"
              :style="{ background: s.color || '#11C8FF' }"
              @click="previewStills(i)"
            >
              <image v-if="s.img" class="still-img" :src="s.img" mode="aspectFill" />
              <view class="still-dots"></view>
              <text class="still-t">STILL {{ ('0' + (i + 1)).slice(-2) }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <view v-if="trailers.length" class="block">
        <view class="bhead">
          <view class="bx cyan"></view>
          <text class="bt">预告片</text>
          <text class="bmore">{{ trailers.length }} 条</text>
        </view>
        <scroll-view class="trailers" scroll-x :enable-flex="true">
          <view class="tr-inner">
            <view
              v-for="(t, i) in trailers"
              :key="i"
              class="tr"
              hover-class="cast-hover"
              :hover-stay-time="60"
              @click="playTrailer(i)"
            >
              <view class="tr-cover">
                <image v-if="t.cover" class="tr-img" :src="t.cover" mode="aspectFill" />
                <view class="tr-play">
                  <text class="tr-play-arrow">▶</text>
                </view>
                <text v-if="t.runtime" class="tr-dur">{{ t.runtime }}</text>
              </view>
              <text class="tr-title">{{ t.title }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <view class="block">
        <view class="bhead">
          <view class="bx magenta"></view>
          <text class="bt">短评</text>
          <text v-if="movie._dbId" class="bmore" @click="goComments">全部短评 ›</text>
        </view>
        <!-- 我的评论：置顶，只展示最新一篇，旧稿保留在影评列表 -->
        <view v-if="myReviews.length" class="myrev">
          <view class="myrev-head">
            <text class="myrev-tag">我的评论</text>
            <text class="myrev-time">{{ myReviews[0].time }}</text>
            <text v-if="myReviews.length > 1" class="myrev-again">
              已重写 {{ myReviews.length - 1 }} 次
            </text>
            <text class="myrev-more" @click="goMyReviews">全部 ›</text>
          </view>
          <rich-text class="myrev-text" :nodes="myHtml"></rich-text>
          <text v-if="myLong" class="myrev-all" @click.stop="myOpen = !myOpen">
            {{ myOpen ? '收起' : '查看全部' }}
          </text>
        </view>
        <view v-if="movie.reviews && movie.reviews.length">
          <view v-for="(r, i) in movie.reviews" :key="i" class="review">
            <view class="rv-av" :style="{ background: r.color }">
              <image
                v-if="r.avatar"
                class="rv-av-img"
                :src="r.avatar"
                mode="aspectFill"
                @error="onAvErr(i)"
              />
              <text v-else class="rv-init">{{ r.initial }}</text>
            </view>
            <view class="rv-body">
              <view class="rv-top">
                <text class="rv-name">{{ r.name }}</text>
                <text v-if="r.stars" class="rv-stars">{{ starText(r.stars) }}</text>
                <text v-if="r.source" class="rv-src">{{ r.source }}</text>
                <text class="rv-time">{{ r.time }}</text>
              </view>
              <text class="rv-text">{{ r.text }}</text>
            </view>
          </view>
        </view>
        <view v-if="!(movie.reviews && movie.reviews.length) && !myReviews.length" class="empty-review">
          <image class="deco er-scribble" src="/static/deco/scribble.png" mode="aspectFit" />
          <text class="er-t">还没有短评，来写第一条</text>
        </view>
      </view>

      <view v-if="longReviews.length" class="block">
        <view class="bhead">
          <view class="bx lilac"></view>
          <text class="bt">影评</text>
          <text class="bmore" @click="goReviews">全部 {{ longTotal }} 篇 ›</text>
        </view>
        <view
          v-for="(r, i) in longReviews"
          :key="r.id || i"
          class="lr"
          hover-class="cast-hover"
          :hover-stay-time="60"
          @click="goFullReview(r)"
        >
          <image
            v-if="r.cover"
            class="lr-cover"
            :src="r.cover"
            mode="aspectFill"
            @error="onLrCoverErr(i)"
          />
          <text class="lr-title">{{ r.title }}</text>
          <view class="lr-meta">
            <text class="lr-name">{{ r.name }}</text>
            <text v-if="r.stars" class="lr-stars">{{ starText(r.stars) }}</text>
            <text class="lr-votes">{{ r.votes }} 有用</text>
          </view>
          <text class="lr-abs">{{ r.text }}</text>
        </view>
      </view>

      <view class="block">
        <view class="bhead">
          <view class="bx orange"></view>
          <text class="bt">拉片视频</text>
          <text class="bmore">{{ clips.length ? clips.length + ' 条 · 点击看' : 'B 站精选' }}</text>
        </view>
        <scroll-view v-if="clips.length" class="trailers" scroll-x :enable-flex="true">
          <view class="tr-inner">
            <view
              v-for="c in clips"
              :key="c.bvid"
              class="tr"
              hover-class="cast-hover"
              :hover-stay-time="60"
              @click="goClip(c)"
            >
              <view class="tr-cover">
                <image v-if="c.pic" class="tr-img" :src="c.pic" mode="aspectFill" />
                <view class="tr-play">
                  <text class="tr-play-arrow">▶</text>
                </view>
                <text class="tr-dur">{{ c.duration }}</text>
              </view>
              <text class="tr-title">{{ c.title }}</text>
              <text class="clip-meta">{{ c.author }} · {{ fmtPlay(c.play) }} 次播放</text>
            </view>
          </view>
        </scroll-view>
        <view v-else class="bili-guide" hover-class="cast-hover" :hover-stay-time="60" @click="copyBiliSearch">
          <view class="bili-glyph">
            <text class="bili-glyph-t">▶</text>
          </view>
          <view class="bili-g-body">
            <text class="bili-g-t">去 B 站看《{{ movie.title }}》拉片</text>
            <text class="bili-g-s">逐镜头深度解析 · 点击复制搜索链接，去浏览器观看</text>
          </view>
          <text class="bili-g-arrow">›</text>
        </view>
      </view>

      <view v-if="albums.length" class="block">
        <view class="bhead">
          <view class="bx pink"></view>
          <text class="bt">原声带 OST</text>
          <text class="bmore">30 秒试听</text>
        </view>
        <scroll-view class="ost-strip" scroll-x :enable-flex="true">
          <view class="ost-strip-inner">
            <view
              v-for="a in albums"
              :key="a.cid"
              class="ost-album"
              hover-class="cast-hover"
              :hover-stay-time="60"
              @click="goOstPlayer(a)"
            >
              <view class="ost-cover">
                <image v-if="a.cover" class="ost-img" :src="a.cover" mode="aspectFill" />
                <text v-else class="ost-g">♪</text>
                <view class="ost-play">
                  <text class="ost-play-t">▶</text>
                </view>
                <text v-if="a.count" class="ost-count">{{ a.count }} 首</text>
              </view>
              <text class="ost-name">{{ a.name }}</text>
              <text class="ost-artist">{{ a.artist }}</text>
            </view>
          </view>
        </scroll-view>
        <text class="ost-note">音频来自 Apple Music 30 秒试听片段</text>
      </view>

      <view v-if="similar && similar.length" class="block">
        <view class="bhead">
          <view class="bx mint"></view>
          <text class="bt">相关推荐</text>
        </view>
        <scroll-view class="similar" scroll-x :enable-flex="true">
          <view class="similar-inner">
            <view
              v-for="s in similar"
              :key="s.id || s.title"
              class="sim-card"
              hover-class="cast-hover"
              :hover-stay-time="60"
              @click="openSimilar(s)"
            >
              <view class="sim-poster" :style="{ background: (s.colors && s.colors[0]) || '#ccc' }">
                <image v-if="s.poster" class="sim-img" :src="s.poster" mode="aspectFill" />
                <text v-else class="sim-g">{{ s.glyph || '影' }}</text>
                <view v-if="s.rating" class="sim-score">
                  <text class="sim-score-t">{{ s.rating.toFixed(1) }}</text>
                </view>
              </view>
              <text class="sim-title">{{ s.title }}</text>
              <text class="sim-meta">{{ s.year }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 片尾卡：花体线收束，像老电影的 FIN -->
      <view class="fin">
        <image class="deco fin-orn" src="/static/deco/ribbon.png" mode="aspectFit" />
        <text class="fin-t">FIN · 全剧终</text>
      </view>

      <view class="bottom-bar">
        <view class="fav" :class="{ on: faved }" hover-class="pressed" @click="onFav">
          <image
            class="heart-ic"
            :src="faved ? '/static/icons/heart_w.png' : '/static/icons/heart_ink.png'"
            mode="aspectFit"
          />
        </view>
        <view
          class="arc"
          :class="arc ? 'arc-' + arc.status : ''"
          hover-class="pressed"
          @click="openArchive"
        >
          <text class="arc-t">{{ arcLabel }}</text>
        </view>
        <view v-if="inTheater" class="buy" hover-class="pressed" @click="buyTicket">购票</view>
        <view class="write" hover-class="pressed" @click="goReview">{{ myReviews.length ? '重写影评' : '写影评' }}</view>
      </view>

      <!-- 观影档案弹层 -->
      <view v-if="showArchive" class="aov" @click="closeArchive">
        <view class="asheet" @click.stop>
          <view class="ahead">
            <view class="ahead-l">
              <text class="atitle">观影档案</text>
              <text class="amovie">{{ movie.title }} · {{ movie.year }}</text>
            </view>
            <view class="aclose" @click="closeArchive">
              <text class="aclose-t">✕</text>
            </view>
          </view>

          <view class="aseg">
            <view
              v-for="s in statusList"
              :key="s.k"
              class="aseg-i"
              :class="{ on: draftStatus === s.k }"
              @click="draftStatus = s.k"
            >
              <text class="aseg-t">{{ s.label }}</text>
            </view>
          </view>

          <!-- 只有「在看」需要设进度，已看/想看都不显示 -->
          <view v-if="draftStatus === 'watching'" class="ablock">
            <view class="ablock-top">
              <text class="ablock-l">观看进度</text>
              <text class="ablock-v">{{ draftProgress }}%</text>
            </view>
            <slider
              class="aslider"
              :value="draftProgress"
              :min="0"
              :max="100"
              :step="5"
              activeColor="#FF2D7A"
              backgroundColor="#E7E0D2"
              block-size="22"
              @change="onProgress"
              @changing="onProgress"
            />
          </view>

          <view class="ablock">
            <view class="ablock-top">
              <text class="ablock-l">我的评分</text>
              <text class="ablock-v">{{ draftRating ? draftRating + ' / 10' : '未评分' }}</text>
            </view>
            <view class="astars">
              <view
                v-for="n in 10"
                :key="n"
                class="astar"
                :class="{ on: n <= draftRating }"
                @click="onRate(n)"
              >
                <text class="astar-t">★</text>
              </view>
            </view>
            <text class="astar-tip">10 分制 · 再点同一颗星可取消评分</text>
          </view>

          <view class="abtns">
            <view v-if="arc" class="abtn ghost" hover-class="pressed" @click="onRemoveArchive">
              移除档案
            </view>
            <view class="abtn main" hover-class="pressed" @click="onSaveArchive">保存</view>
          </view>
        </view>
      </view>

      <view v-if="showTrailer" class="voverlay">
        <video
          v-if="curTrailer && curTrailer.video"
          class="vplayer"
          :src="curTrailer.video"
          :poster="curTrailer.cover"
          autoplay
          controls
          object-fit="contain"
          @ended="closeTrailer"
          @error="closeTrailer"
        />
        <view class="vclose" :style="{ top: statusBar + 12 + 'px' }" @click="closeTrailer">
          <text class="vclose-x">✕</text>
        </view>
      </view>
    </block>
  </view>
</template>

<script>
import { getDetail, getLocalMovie, getSimilar, getDoubanTrailers, fetchDoubanLongComments, getMovieOstAlbums, getBoxOffice } from '@/api/movie'
import { addHistory, isFavorite, toggleFavorite, getArchive, setArchive, removeArchive, store } from '@/store'
import { openMaoyanTicket, copyMaoyanTicket } from '@/utils/maoyan'
import { getFilmClips } from '@/utils/bili-clips'
import { renderMarkdown } from '@/utils/markdown'

export default {
  components: {},
  data() {
    return {
      statusBar: 0,
      movieId: '',
      movie: null,
      myOpen: false,
      similar: [],
      faved: false,
      trailers: [],
      showTrailer: false,
      curTrailer: null,
      longReviews: [],
      longTotal: 0,
      clips: [],
      albums: [],
      inTheater: false,
      arc: null,
      showArchive: false,
      draftStatus: 'want',
      draftProgress: 0,
      draftRating: 0,
      statusList: [
        { k: 'want', label: '想看' },
        { k: 'watching', label: '在看' },
        { k: 'watched', label: '已看' }
      ]
    }
  },
  computed: {
    // 本片下我写过的影评（本地 + 云端合并后都在 store.reviews）
    myReviews() {
      const id = String(this.movieId || '')
      if (!id) return []
      return (store.reviews || []).filter((r) => String(r.movieId || '') === id)
    },
    // 按 Markdown 渲染：保留加粗/列表/标题等格式，随主题切换深浅色
    myHtml() {
      const r = this.myReviews[0]
      const raw = String((r && r.content) || '')
      if (!raw) return ''
      const shown = this.myOpen || this.plain(raw).length <= 200 ? raw : this.plain(raw).slice(0, 200) + '…'
      return renderMarkdown(shown, store.theme === 'night')
    },
    myLong() {
      const r = this.myReviews[0]
      return this.plain(r && r.content).length > 200
    },
    arcLabel() {
      if (!this.arc) return '＋ 档案'
      return { want: '想看', watching: '在看', watched: '已看' }[this.arc.status] || '想看'
    },
    grad() {
      const c = (this.movie && this.movie.colors) || ['#FF2D7A', '#7B4DFF']
      return `linear-gradient(150deg, ${c[0]} 0%, ${c[1]} 100%)`
    },
    bars() {
      const r = (this.movie && this.movie.rating) || 0
      if (!r) {
        return [
          { star: 5, pct: 0 },
          { star: 4, pct: 0 },
          { star: 3, pct: 0 },
          { star: 2, pct: 0 }
        ]
      }
      const p5 = Math.min(96, Math.round(r * 9))
      const rest = 100 - p5
      const p4 = Math.round(rest * 0.68)
      const p3 = Math.round((rest - p4) * 0.72)
      return [
        { star: 5, pct: p5 },
        { star: 4, pct: p4 },
        { star: 3, pct: p3 },
        { star: 2, pct: Math.max(rest - p4 - p3, 0) }
      ]
    }
  },
  onLoad(opt) {
    const rawId = opt && opt.id
    this.movieId = rawId && rawId !== 'undefined' && rawId !== 'null' ? rawId : ''
    if (!this.movieId) {
      uni.showToast({ title: '电影信息缺失', icon: 'none' })
      setTimeout(() => {
        uni.navigateBack({
          fail: () => uni.switchTab({ url: '/pages/index/index' })
        })
      }, 1500)
      return
    }
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    this.load()
  },
  onUnload() {},
  methods: {
    async load() {
      const local = getLocalMovie(this.movieId)
      if (local) {
        this.movie = local
        this.arc = getArchive(local.id)
      }
      const detail = await getDetail(this.movieId)
      if (detail) {
        this.movie = detail
        this.faved = isFavorite(detail.id)
        this.arc = getArchive(detail.id)
        addHistory(detail)
        this.loadExtras()
        getSimilar(this.movieId).then((list) => {
          this.similar = (list || []).filter((m) => m && String(m.id) !== String(this.movieId))
        })
      } else if (!local) {
        uni.showToast({ title: '加载失败，请检查网络', icon: 'none' })
        setTimeout(() => {
          uni.navigateBack({
            fail: () => uni.switchTab({ url: '/pages/index/index' })
          })
        }, 1500)
      }
    },
    previewStills(i) {
      const urls = (this.movie.stills || [])
        .map((s) => s.img)
        .filter(Boolean)
      if (urls.length) {
        uni.previewImage({ urls, current: urls[i] })
      }
    },
    // 全部剧照：进瀑布流页看完整图集
    goStills() {
      const id = this.movie && this.movie.id
      if (!id) return uni.showToast({ title: '影片信息加载中，请稍后', icon: 'none' })
      uni.navigateTo({
        url: '/pages/stills/stills?id=' + id + '&title=' + encodeURIComponent(this.movie.title || '')
      })
    },
    // 全部演职员：进演职员页看全阵容 + 剧组分组
    goCast() {
      const id = this.movie && this.movie.id
      if (!id) return uni.showToast({ title: '影片信息加载中，请稍后', icon: 'none' })
      uni.navigateTo({
        url:
          '/pages/cast/cast?id=' + id +
          '&title=' + encodeURIComponent(this.movie.title || '') +
          '&dbId=' + (this.movie._dbId || '')
      })
    },
    starText(n) {
      const s = Math.max(0, Math.min(5, Number(n) || 0))
      return '★'.repeat(s) + '☆'.repeat(5 - s)
    },
    onAvErr(i) {
      const r = this.movie.reviews && this.movie.reviews[i]
      if (r) r.avatar = ''
    },
    onLrCoverErr(i) {
      const r = this.longReviews && this.longReviews[i]
      if (r) r.cover = ''
    },
    goComments() {
      uni.navigateTo({
        url:
          '/pages/comments/comments?title=' +
          encodeURIComponent(this.movie.title || '') +
          '&dbId=' +
          (this.movie._dbId || '')
      })
    },
    // 预告片 + 长评 + 相关片单：详情出来后异步补拉，失败不影响整页
    loadExtras() {
      // 拉片视频：优先命中内置清单（aid 已内置，点击直接跳 B 站小程序）；
      // 未命中 → uniCloud 云函数实时搜索（需在 HBuilderX 部署 bili-clips-search 云函数）
      const m = this.movie || {}
      const clips = getFilmClips(m.title || '')
      this.clips = clips.length ? clips : getFilmClips(m.originalTitle || '')
      if (!this.clips.length) this.searchCloudClips(m.title || m.originalTitle || '')
      // 是否院线在映：猫眼热映榜按中文片名匹配，命中才显示「购票」入口
      getBoxOffice().then((list) => {
        const nm = this.movie && this.movie.title
        const hit =
          list.find((b) => b.nm === nm) ||
          (nm ? list.find((b) => b.nm.indexOf(nm) >= 0 || nm.indexOf(b.nm) >= 0) : null)
        this.inTheater = !!hit
      })
      const dbId = this.movie._dbId || ''
      getDoubanTrailers(dbId).then((t) => {
        this.trailers = t || []
      })
      // 原声带 OST 专辑：iTunes 30s 试听，失败静默（板块自动隐藏）
      getMovieOstAlbums(m.title || '', m.originalTitle || '').then((l) => {
        this.albums = l || []
      })
      fetchDoubanLongComments(this.movie.title || '', { start: 0, count: 2, dbId }).then((d) => {
        if (d.dbId && !this.movie._dbId) this.movie._dbId = d.dbId
        this.longReviews = d.list || []
        this.longTotal = d.total || 0
      })
    },
    playTrailer(i) {
      const t = this.trailers[i]
      if (!t || !t.video) return
      this.curTrailer = t
      this.showTrailer = true
    },
    // 进 OST 播放页（专辑形式，参考网易云播放页）
    goOstPlayer(a) {
      if (!a || !a.cid) return
      uni.navigateTo({
        url:
          '/pages/ost/ost?cid=' + a.cid +
          '&name=' + encodeURIComponent(a.name || '') +
          '&artist=' + encodeURIComponent(a.artist || '') +
          '&cover=' + encodeURIComponent(a.cover || '')
      })
    },
    closeTrailer() {
      this.showTrailer = false
      this.curTrailer = null
    },
    goReviews() {
      uni.navigateTo({
        url:
          '/pages/reviews/reviews?title=' +
          encodeURIComponent(this.movie.title || '') +
          '&dbId=' +
          (this.movie._dbId || '')
      })
    },
    // 点影评卡：有 id 直接看全文，无 id 进影评列表
    goFullReview(r) {
      if (!r) return
      if (!r.id) {
        this.goReviews()
        return
      }
      uni.navigateTo({
        url:
          '/pages/review-detail/review-detail?rid=' +
          r.id +
          '&title=' +
          encodeURIComponent(r.title || '') +
          '&name=' +
          encodeURIComponent(r.name || '') +
          '&avatar=' +
          encodeURIComponent(r.avatar || '') +
          '&stars=' +
          (r.stars || '') +
          '&time=' +
          encodeURIComponent(r.time || '') +
          '&votes=' +
          (r.votes || 0) +
          '&color=' +
          encodeURIComponent(r.color || '#FF2D7A')
      })
    },
    // 购票：对上猫眼影片 id 就直达该片购票页，否则打开猫眼首页 / 复制直达链接
    buyTicket() {
      openMaoyanTicket(this.movie)
    },
    copyMaoyanLink() {
      copyMaoyanTicket(this.movie)
    },
    onFav() {
      const added = toggleFavorite(this.movie)
      this.faved = added
      uni.showToast({ title: added ? '已加入收藏' : '已取消收藏', icon: 'none' })
    },
    /* ---------------- 观影档案 ---------------- */
    openArchive() {
      const a = this.arc
      this.draftStatus = (a && a.status) || 'want'
      this.draftProgress = (a && a.progress) || 0
      this.draftRating = (a && a.myRating) || 0
      this.showArchive = true
    },
    closeArchive() {
      this.showArchive = false
    },
    onProgress(e) {
      this.draftProgress = Number(e.detail.value) || 0
    },
    onRate(n) {
      this.draftRating = this.draftRating === n ? 0 : n
    },
    onSaveArchive() {
      const patch = { status: this.draftStatus, myRating: this.draftRating }
      if (this.draftStatus === 'watched') patch.progress = 100
      else if (this.draftStatus === 'want') patch.progress = 0
      else patch.progress = this.draftProgress
      this.arc = setArchive(this.movie, patch)
      this.showArchive = false
      const label = { want: '已加入想看', watching: '已记录在看', watched: '已标记为已看' }
      uni.showToast({ title: label[this.draftStatus] || '已保存', icon: 'none' })
    },
    onRemoveArchive() {
      removeArchive(this.movie.id)
      this.arc = null
      this.showArchive = false
      uni.showToast({ title: '已移除档案', icon: 'none' })
    },
    // 写影评：带上影片 id 进入编辑页，已写过时按钮文案为「重写影评」
    goReview() {
      const id = this.movie && this.movie.id
      if (!id) return uni.showToast({ title: '影片信息加载中，请稍后', icon: 'none' })
      uni.navigateTo({ url: '/pages/review/review?id=' + id })
    },
    // 转发给好友 / 分享到朋友圈：带上片名和海报，方便答辩演示分享能力
    onShareAppMessage() {
      const m = this.movie || {}
      return {
        title: (m.title ? m.title + ' · ' : '') + '影外 BEYOND SCREEN',
        path: '/pages/detail/detail?id=' + (m.id || ''),
        imageUrl: m.poster || ''
      }
    },
    onShareTimeline() {
      const m = this.movie || {}
      return {
        title: (m.title ? m.title + ' · ' : '') + '影外 BEYOND SCREEN',
        query: 'id=' + (m.id || ''),
        imageUrl: m.poster || ''
      }
    },
    // 我的评论：纯文本展示，去掉 markdown 记号
    plain(text) {
      return String(text || '')
        .replace(/[#>*`\-]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    },
    goMyReviews() {
      uni.navigateTo({ url: '/pages/collection/collection?tab=review' })
    },
    goPerson(c) {
      if (c && c.pid) {
        // 带上豆瓣电影 id，影人页可用它匹配豆瓣影人拿生活照
        uni.navigateTo({
          url:
            '/pages/person/person?id=' + c.pid +
            '&dbId=' + (this.movie._dbId || '')
        })
      }
    },
    openSimilar(m) {
      if (m && m.id) {
        // 避免详情页无限叠加，超过 8 层时替换当前页
        if (getCurrentPages().length >= 8) {
          uni.redirectTo({ url: '/pages/detail/detail?id=' + m.id })
        } else {
          uni.navigateTo({ url: '/pages/detail/detail?id=' + m.id })
        }
      }
    },
    fmtPlay(n) {
      const v = Number(n) || 0
      if (v >= 100000000) return (v / 100000000).toFixed(1).replace(/\.0$/, '') + '亿'
      if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + '万'
      return String(v)
    },
    // 云函数实时搜索拉片视频：静默执行，成功替换兜底卡，失败保持复制链接卡
    searchCloudClips(title) {
      if (!title) return
      if (typeof uniCloud === 'undefined' || !uniCloud.importObject) {
        console.warn('[SCREEN] uniCloud 不可用，跳过云搜索')
        return
      }
      uniCloud
        .importObject('bili-clips-search', { customUI: true })
        .search(title)
        .then((res) => {
          console.log('[SCREEN] 云搜索返回:', JSON.stringify(res))
          const list = (res && res.ok && res.list) || []
          if (list.length) this.clips = list
        })
        .catch((e) => console.warn('[SCREEN] 云搜索失败:', e && e.message))
    },
    // 点击拉片卡：同步跳 B 站官方小程序对应视频页（aid 内置于清单或由云函数返回）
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
        appId: 'wx7564fd5313d24844', // 哔哩哔哩官方小程序
        path: 'pages/video/video?__preload_=' + (ts * 10 + 3) + '&__key_=' + (ts * 10 + 4) + '&avid=' + c.aid,
        envVersion: 'release',
        fail: copyLink
      })
    },
    copyBiliSearch() {
      const kw = ((this.movie && this.movie.title) || '') + ' 拉片'
      uni.setClipboardData({
        data: 'https://search.bilibili.com/all?keyword=' + encodeURIComponent(kw),
        success() {
          uni.showToast({ title: '链接已复制，去浏览器打开即可观看', icon: 'none' })
        }
      })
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
  padding-bottom: 220rpx;
}

.hero {
  position: relative;
  height: 620rpx;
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
    rgba(20, 17, 16, 0.08) 45%,
    rgba(20, 17, 16, 0.45) 78%,
    rgba(20, 17, 16, 0.12) 100%
  );
  z-index: 0;
}

.halftone {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background-image: radial-gradient(rgba(20, 17, 16, 0.5) 1.4px, transparent 1.5px);
  background-size: 8px 8px;
  opacity: 0.16;
  z-index: 1;
}

.ring {
  position: absolute;
  left: -100rpx;
  bottom: -100rpx;
  width: 340rpx;
  height: 340rpx;
  border-radius: 50%;
  border: 18rpx solid rgba(255, 255, 255, 0.22);
  z-index: 2;
}

.ghost {
  position: absolute;
  right: 20rpx;
  top: 100rpx;
  font-size: 320rpx;
  font-weight: 900;
  line-height: 1;
  color: rgba(255, 255, 255, 0.18);
  -webkit-text-stroke: 3rpx rgba(20, 17, 16, 0.18);
  z-index: 2;
}

.fade {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 220rpx;
  background: linear-gradient(180deg, rgba(251, 248, 240, 0) 0%, var(--paper, #FBF8F0) 100%);
  z-index: 3;
}

.back {
  position: absolute;
  left: 30rpx;
  z-index: 20;
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: $white;
  border: $bd;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  justify-content: center;
}

.back-arrow {
  font-size: 46rpx;
  font-weight: 900;
  line-height: 1;
  color: $ink;
  margin-top: -6rpx;
}

.hero-top {
  position: absolute;
  left: 36rpx;
  right: 36rpx;
  bottom: 34rpx;
  z-index: 5;
}

.h1 {
  display: block;
  font-size: 70rpx;
  font-weight: 900;
  letter-spacing: -3rpx;
  line-height: 1;
  color: $ink;
  text-shadow: 6rpx 6rpx 0 #fff, 12rpx 12rpx 0 rgba(20, 17, 16, 0.14);
}

.en {
  display: inline-block;
  margin-top: 16rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 800;
  letter-spacing: 4rpx;
  background: $ink;
  color: $yellow;
  padding: 6rpx 14rpx;
}

/* 评分面板 */
.score-panel {
  position: relative;
  z-index: 10;
  margin: -16rpx 30rpx 0;
  border: $bd;
  border-radius: 34rpx;
  background: $white;
  box-shadow: $shadow;
  padding: 28rpx;
  display: flex;
  align-items: center;
}

.score-main {
  width: 190rpx;
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.score-num {
  font-family: $font-mono;
  font-size: 56rpx;
  font-weight: 800;
  line-height: 1;
  background: $yellow;
  border: 5rpx solid $ink;
  border-radius: 14rpx;
  padding: 6rpx 16rpx;
  color: $ink;
}

.score-label {
  margin-top: 10rpx;
  font-family: $font-mono;
  font-size: 15rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: #8a8377;
}

.score-bars {
  flex: 1;
  margin-left: 24rpx;
}

.sbar {
  display: flex;
  align-items: center;
  margin-bottom: 8rpx;
}

.sbar-k {
  width: 54rpx;
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  color: #8a8377;
}

.track {
  flex: 1;
  height: 16rpx;
  border: 4rpx solid $ink;
  border-radius: 999rpx;
  background: $white;
  overflow: hidden;
}

.fill {
  height: 100%;
  background: $cyan;
  border-radius: 999rpx;
}

.sbar-v {
  width: 66rpx;
  text-align: right;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  color: #8a8377;
}

/* 标签 */
.tags {
  display: flex;
  flex-wrap: wrap;
  padding: 30rpx 36rpx 0;
}

.tag {
  font-size: 21rpx;
  font-weight: 800;
  padding: 6rpx 18rpx;
  border-radius: 999rpx;
  border: 4rpx solid $ink;
  background: $white;
  margin: 0 12rpx 12rpx 0;
  color: $ink;
}

.tag.hl {
  background: $cyan;
}

.tag.hl2 {
  background: $yellow;
}

/* 内容块 */
.block {
  padding: 0 36rpx;
}

.bhead {
  display: flex;
  align-items: center;
  margin: 40rpx 0 18rpx;
}

.bmore {
  margin-left: auto;
  font-size: 20rpx;
  font-weight: 800;
  color: $ink;
  background: $yellow;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  padding: 4rpx 16rpx;
}

.bx {
  width: 26rpx;
  height: 26rpx;
  background: $violet;
  border: 4rpx solid $ink;
  transform: rotate(-6deg);
  margin-right: 14rpx;
}

.bx.lilac {
  background: $lilac;
}

.bx.cyan {
  background: $cyan;
}

.bx.magenta {
  background: $magenta;
}

.bx.mint {
  background: #00c08a;
}

.bx.orange {
  background: #ff6b2d;
}

.bx.pink {
  background: #ff2d7a;
}

/* 原声带 OST 专辑横滑卡 */
.ost-strip {
  white-space: nowrap;
}
.ost-strip-inner {
  display: inline-flex;
  flex-direction: row;
  gap: 24rpx;
}
.ost-album {
  flex: none;
  width: 200rpx;
}
.ost-cover {
  position: relative;
  width: 200rpx;
  height: 200rpx;
  border-radius: 16rpx;
  overflow: hidden;
  background: #ffe066;
  border: 3rpx solid $ink;
  box-shadow: 5rpx 5rpx 0 $ink;
}
.ost-img {
  width: 100%;
  height: 100%;
}
.ost-g {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  font-size: 60rpx;
  color: $ink;
}
.ost-play {
  position: absolute;
  right: 10rpx;
  bottom: 10rpx;
  width: 46rpx;
  height: 46rpx;
  border-radius: 50%;
  background: #ff2d7a;
  border: 3rpx solid $ink;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ost-play-t {
  color: #ffffff;
  font-size: 22rpx;
}
.ost-count {
  position: absolute;
  left: 10rpx;
  bottom: 10rpx;
  background: rgba(20, 17, 16, 0.75);
  color: #ffffff;
  font-size: 18rpx;
  padding: 2rpx 10rpx;
  border-radius: 8rpx;
}
.ost-album .ost-name {
  display: block;
  margin-top: 12rpx;
  font-size: 22rpx;
  font-weight: 800;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ost-album .ost-artist {
  display: block;
  margin-top: 4rpx;
  font-size: 20rpx;
  color: #9a9384;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ost-note {
  display: block;
  font-size: 20rpx;
  color: #9a9384;
  margin-top: 10rpx;
}

.bt {
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.btext {
  font-family: $font-serif;
  font-size: 26rpx;
  line-height: 1.9;
  color: $ink;
  opacity: 0.82;
}

/* 演职员 */
.cast {
  width: 100%;
  white-space: nowrap;
}

.similar {
  width: 100%;
  white-space: nowrap;
}

/* 拉片视频入口卡（复制 B 站搜索链接） */
.bili-guide {
  display: flex;
  align-items: center;
  background: $yellow;
  border: 4rpx solid $ink;
  border-radius: 18rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.85);
  padding: 24rpx 26rpx;
}

.bili-glyph {
  width: 76rpx;
  height: 76rpx;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $ink;
  border-radius: 14rpx;
  transform: rotate(-6deg);
}

.bili-glyph-t {
  font-size: 28rpx;
  font-weight: 900;
  color: $yellow;
  margin-left: 6rpx;
}

.bili-g-body {
  flex: 1;
  margin: 0 20rpx;
  overflow: hidden;
}

.bili-g-t {
  display: block;
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bili-g-s {
  display: block;
  margin-top: 6rpx;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  color: rgba(20, 17, 16, 0.72);
}

.bili-g-arrow {
  flex: none;
  font-size: 34rpx;
  font-weight: 900;
  color: $ink;
}

.similar-inner {
  display: flex;
  padding: 8rpx 4rpx 16rpx;
}

/* 相关推荐卡片：留出间距 */
.sim-card {
  width: 240rpx;
  flex: none;
  margin-right: 30rpx;
}

.sim-poster {
  position: relative;
  height: 336rpx;
  border: 4rpx solid $ink;
  border-radius: 18rpx;
  overflow: hidden;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
}

.sim-img {
  width: 100%;
  height: 100%;
}

.sim-g {
  font-size: 56rpx;
  font-weight: 900;
  color: rgba(255, 255, 255, 0.85);
}

.sim-score {
  position: absolute;
  right: 10rpx;
  top: 10rpx;
  background: $yellow;
  border: 3rpx solid $ink;
  border-radius: 10rpx;
  padding: 2rpx 10rpx;
  transform: rotate(4deg);
}

.sim-score-t {
  font-family: $font-mono;
  font-size: 21rpx;
  font-weight: 800;
  color: $ink;
}

.sim-title {
  display: block;
  margin-top: 14rpx;
  font-size: 25rpx;
  font-weight: 900;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sim-meta {
  display: block;
  margin-top: 4rpx;
  font-size: 21rpx;
  color: #9a9384;
}

.cast-inner {
  display: flex;
  padding: 4rpx 0 12rpx;
}

.cast-item {
  width: 136rpx;
  flex: none;
  margin-right: 22rpx;
  text-align: center;
}

.cast-hover {
  transform: translate(3rpx, 3rpx);
  opacity: 0.85;
}

.cast-av {
  width: 108rpx;
  height: 108rpx;
  border-radius: 50%;
  border: $bd;
  box-shadow: 6rpx 6rpx 0 $ink;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cast-img {
  width: 100%;
  height: 100%;
}

.cast-g {
  font-size: 38rpx;
  font-weight: 900;
  color: #fff;
  -webkit-text-stroke: 1px #141110;
}

.cast-name {
  display: block;
  margin-top: 14rpx;
  font-size: 21rpx;
  font-weight: 800;
  color: $ink;
  max-width: 136rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cast-char {
  display: block;
  margin-top: 4rpx;
  max-width: 136rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 18rpx;
  color: #9a9384;
  font-weight: 700;
}

/* 剧照 */
.stills {
  width: 100%;
  white-space: nowrap;
}

.stills-inner {
  display: flex;
  padding: 4rpx 0 12rpx;
}

.still {
  position: relative;
  width: 326rpx;
  height: 188rpx;
  flex: none;
  margin-right: 20rpx;
  border: $bd;
  border-radius: 22rpx;
  overflow: hidden;
  box-shadow: $shadow-sm;
}

.still-img {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}

.still-dots {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.55) 1.3px, transparent 1.4px);
  background-size: 8px 8px;
  opacity: 0.55;
}

.still-t {
  position: absolute;
  left: 14rpx;
  bottom: 14rpx;
  font-family: $font-mono;
  font-size: 16rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  background: $ink;
  color: $yellow;
  padding: 4rpx 10rpx;
  border-radius: 6rpx;
  z-index: 2;
}

/* 短评 */
.review {
  display: flex;
  padding: 22rpx 0;
  border-bottom: 4rpx dashed rgba(20, 17, 16, 0.18);
}

.review:last-child {
  border-bottom: none;
}

.rv-av {
  width: 58rpx;
  height: 58rpx;
  border-radius: 50%;
  border: 4rpx solid $ink;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.rv-av-img {
  width: 100%;
  height: 100%;
}

.rv-init {
  font-size: 21rpx;
  font-weight: 800;
  color: #fff;
}

.rv-body {
  flex: 1;
  min-width: 0;
  margin-left: 18rpx;
}

.rv-top {
  display: flex;
  align-items: center;
}

.rv-name {
  font-size: 23rpx;
  font-weight: 800;
  color: $ink;
}

.rv-stars {
  margin-left: 12rpx;
  font-size: 17rpx;
  font-weight: 800;
  background: $yellow;
  border: 3rpx solid $ink;
  padding: 0 8rpx;
  border-radius: 6rpx;
  letter-spacing: 1rpx;
}

.rv-time {
  margin-left: auto;
  font-size: 17rpx;
  color: #b3ab9c;
  font-family: $font-mono;
  font-weight: 700;
}

.rv-src {
  margin-left: 12rpx;
  font-size: 15rpx;
  font-weight: 800;
  font-family: $font-mono;
  letter-spacing: 1rpx;
  background: $ink;
  color: $yellow;
  padding: 1rpx 8rpx;
  border-radius: 6rpx;
}

.rv-text {
  display: block;
  margin-top: 10rpx;
  font-family: $font-serif;
  font-size: 24rpx;
  line-height: 1.85;
  color: $ink;
  opacity: 0.78;
}

/* 我的评论：置顶卡片，和豆瓣短评区分 */
.myrev {
  margin: 6rpx 0 20rpx;
  padding: 18rpx 20rpx;
  border: 3rpx dashed $ink;
  border-radius: 14rpx;
  background: $yellow;
}

.myrev-head {
  display: flex;
  align-items: center;
}

.myrev-tag {
  padding: 2rpx 10rpx;
  border-radius: 6rpx;
  background: $magenta;
  color: #fff;
  font-size: 18rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
}

.myrev-time {
  margin-left: 12rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  color: rgba(20, 17, 16, 0.6);
}

.myrev-again {
  margin-left: 12rpx;
  padding: 2rpx 8rpx;
  border: 2rpx solid rgba(20, 17, 16, 0.4);
  border-radius: 6rpx;
  font-size: 16rpx;
  font-weight: 800;
  color: rgba(20, 17, 16, 0.6);
}

.myrev-more {
  margin-left: auto;
  font-size: 19rpx;
  font-weight: 900;
  color: $magenta;
}

.myrev-text {
  display: block;
  margin-top: 10rpx;
  font-family: $font-serif;
  font-size: 24rpx;
  line-height: 1.8;
  color: $ink;
}

.myrev-all {
  display: inline-block;
  margin-top: 8rpx;
  font-size: 20rpx;
  font-weight: 900;
  color: $magenta;
  text-decoration: underline;
}

.empty-review {
  position: relative;
  padding: 24rpx 0 40rpx;
}

/* 涂鸦线条：强调「来写第一条」（素材库·涂鸦线条） */
.er-scribble {
  right: 20rpx;
  top: 6rpx;
  width: 130rpx;
  height: 82rpx;
  transform: rotate(-8deg);
  opacity: 0.24;
}

.er-t {
  font-size: 22rpx;
  color: #9a9384;
}

/* 预告片 */
.trailers {
  width: 100%;
  white-space: nowrap;
}

.tr-inner {
  display: flex;
  padding: 4rpx 0 12rpx;
}

.tr {
  width: 326rpx;
  flex: none;
  margin-right: 20rpx;
}

.tr-cover {
  position: relative;
  height: 188rpx;
  border: $bd;
  border-radius: 22rpx;
  overflow: hidden;
  box-shadow: $shadow-sm;
  background: $ink;
}

.tr-img {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
}

.tr-play {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: rgba(20, 17, 16, 0.72);
  border: 4rpx solid #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2;
}

.tr-play-arrow {
  color: #fff;
  font-size: 24rpx;
  margin-left: 4rpx;
}

.tr-dur {
  position: absolute;
  right: 12rpx;
  bottom: 12rpx;
  font-family: $font-mono;
  font-size: 16rpx;
  font-weight: 800;
  background: $ink;
  color: $yellow;
  padding: 4rpx 10rpx;
  border-radius: 6rpx;
  z-index: 2;
}

.tr-title {
  display: block;
  margin-top: 12rpx;
  font-size: 22rpx;
  font-weight: 800;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.clip-meta {
  display: block;
  margin-top: 4rpx;
  font-size: 18rpx;
  color: #9a9384;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 影评卡片 */
.lr {
  background: var(--white, #fff);
  border: 3rpx solid rgba(20, 17, 16, 0.9);
  border-radius: 20rpx;
  padding: 26rpx 28rpx;
  margin-bottom: 26rpx;
  box-shadow: 6rpx 6rpx 0 rgba(20, 17, 16, 0.12);
}

.lr-cover {
  width: 100%;
  height: 280rpx;
  border: 3rpx solid rgba(20, 17, 16, 0.85);
  border-radius: 14rpx;
  margin-bottom: 18rpx;
  display: block;
}

.lr:last-child {
  margin-bottom: 0;
}

.lr-title {
  display: block;
  font-size: 29rpx;
  font-weight: 900;
  color: $ink;
}

.lr-meta {
  display: flex;
  align-items: center;
  margin-top: 10rpx;
}

.lr-name {
  font-size: 21rpx;
  font-weight: 800;
  color: #6b6455;
}

.lr-stars {
  margin-left: 12rpx;
  font-size: 17rpx;
  font-weight: 800;
  background: $yellow;
  border: 3rpx solid $ink;
  padding: 0 8rpx;
  border-radius: 6rpx;
}

.lr-votes {
  margin-left: auto;
  font-size: 17rpx;
  font-family: $font-mono;
  font-weight: 700;
  color: #b3ab9c;
}

.lr-abs {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  margin-top: 12rpx;
  font-size: 22rpx;
  line-height: 1.8;
  color: #4a443d;
}

/* 视频全屏层 */
.voverlay {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 100;
  background: rgba(20, 17, 16, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
}

.vplayer {
  width: 100%;
  height: 422rpx;
}

.vclose {
  position: absolute;
  left: 30rpx;
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: $white;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vclose-x {
  font-size: 30rpx;
  font-weight: 900;
  color: $ink;
}

/* 底部操作条 */
/* 片尾卡：手绘花体线 + FIN */
.fin {
  position: relative;
  padding: 30rpx 0 6rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.fin-orn {
  position: relative;
  width: 300rpx;
  height: 200rpx;
  opacity: 0.3;
}

.fin-t {
  margin-top: 4rpx;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 800;
  letter-spacing: 6rpx;
  color: #b3ab9c;
}

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  padding: 20rpx 30rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: linear-gradient(180deg, rgba(251, 248, 240, 0) 0%, $paper 34%);
}

.fav {
  width: 92rpx;
  height: 92rpx;
  border-radius: 50%;
  border: $bd;
  background: $white;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.fav.on {
  background: $magenta;
}

.heart-ic {
  width: 46rpx;
  height: 46rpx;
}

.write {
  flex: 1;
  height: 92rpx;
  margin-left: 18rpx;
  border-radius: 999rpx;
  border: $bd;
  background: $ink;
  color: $yellow;
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 3rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 8rpx 8rpx 0 $magenta;
}

.buy {
  flex: none;
  width: 168rpx;
  height: 92rpx;
  margin-left: 18rpx;
  border-radius: 999rpx;
  border: $bd;
  background: $cyan;
  color: $ink;
  font-size: 28rpx;
  font-weight: 900;
  letter-spacing: 3rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 8rpx 8rpx 0 $violet;
}

/* 档案入口 */
.arc {
  flex: none;
  height: 92rpx;
  margin-left: 18rpx;
  padding: 0 26rpx;
  border-radius: 999rpx;
  border: $bd;
  background: $white;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  justify-content: center;
}

.arc-t {
  font-size: 24rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
  white-space: nowrap;
}

.arc-want {
  background: $yellow;
}

.arc-watching {
  background: $cyan;
}

.arc-watched {
  background: $mint;
}

/* 档案弹层 */
.aov {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 90;
  background: rgba(20, 17, 16, 0.55);
  display: flex;
  align-items: flex-end;
}

.asheet {
  width: 100%;
  background: $paper;
  border-top: $bd;
  border-radius: 36rpx 36rpx 0 0;
  padding: 30rpx 32rpx;
  padding-bottom: calc(30rpx + env(safe-area-inset-bottom));
}

.ahead {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.ahead-l {
  flex: 1;
  min-width: 0;
}

.atitle {
  display: block;
  font-size: 34rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: $ink;
}

.amovie {
  display: block;
  margin-top: 8rpx;
  font-family: $font-mono;
  font-size: 19rpx;
  font-weight: 700;
  color: #9a9384;
}

.aclose {
  width: 60rpx;
  height: 60rpx;
  margin-left: 16rpx;
  border: $bd-thin;
  border-radius: 50%;
  background: $white;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.aclose-t {
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.aseg {
  display: flex;
  margin-top: 26rpx;
  border: $bd;
  border-radius: 18rpx;
  overflow: hidden;
  box-shadow: $shadow-xs;
}

.aseg-i {
  flex: 1;
  padding: 20rpx 0;
  background: $white;
  display: flex;
  align-items: center;
  justify-content: center;
}

.aseg-i + .aseg-i {
  border-left: $bd;
}

.aseg-i.on {
  background: $yellow;
}

.aseg-t {
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.ablock {
  margin-top: 26rpx;
}

.ablock-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ablock-l {
  font-size: 24rpx;
  font-weight: 900;
  color: $ink;
}

.ablock-v {
  font-family: $font-mono;
  font-size: 22rpx;
  font-weight: 800;
  color: $magenta;
}

.aslider {
  margin: 6rpx 6rpx 0;
}

.astars {
  display: flex;
  margin-top: 16rpx;
}

.astar {
  flex: 1;
  height: 64rpx;
  margin-right: 6rpx;
  border: $bd-thin;
  border-radius: 12rpx;
  background: $white;
  display: flex;
  align-items: center;
  justify-content: center;
}

.astar:last-child {
  margin-right: 0;
}

.astar-t {
  font-size: 26rpx;
  color: #d8d1c3;
  line-height: 1;
}

.astar.on {
  background: $magenta;
}

.astar.on .astar-t {
  color: $yellow;
}

.astar-tip {
  display: block;
  margin-top: 12rpx;
  font-size: 18rpx;
  color: #9a9384;
}

.abtns {
  display: flex;
  margin-top: 30rpx;
}

.abtn {
  height: 88rpx;
  border-radius: 999rpx;
  border: $bd;
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.abtn.ghost {
  width: 200rpx;
  margin-right: 18rpx;
  background: $white;
  color: $ink;
  box-shadow: $shadow-xs;
}

.abtn.main {
  flex: 1;
  background: $ink;
  color: $yellow;
  box-shadow: 8rpx 8rpx 0 $magenta;
}

/* ===== 午夜场主题局部校正 ===== */
.theme-night .h1 {
  text-shadow: 6rpx 6rpx 0 rgba(0, 0, 0, 0.55), 12rpx 12rpx 0 rgba(0, 0, 0, 0.18);
}

.theme-night .en,
.theme-night .still-t,
.theme-night .rv-src,
.theme-night .tr-dur,
.theme-night .abtn.main {
  background: $paper;
  color: $yellow;
  border: 2rpx solid $ink;
}

.theme-night .write {
  background: $magenta;
  color: #fff;
  box-shadow: 8rpx 8rpx 0 rgba(0, 0, 0, 0.5);
}

/* 未收藏的爱心是墨色 png，夜间深色按钮底上会隐身，反白成米白（≈--ink） */
.theme-night .fav:not(.on) .heart-ic {
  filter: invert(1);
}

.theme-night .buy {
  color: #0b0a08;
}

.theme-night .score-num {
  color: #141110;
}

/* 黄底元素夜间校正：$ink 夜间翻米白 → 黄底米白字不可读，文字/描边锁回墨色 */
.theme-night .bmore,
.theme-night .bili-guide,
.theme-night .sim-score,
.theme-night .rv-stars,
.theme-night .lr-stars,
.theme-night .aseg-i.on,
.theme-night .arc-want {
  color: #141110;
  border-color: #141110;
}
/* 自带 color: $ink 的子元素要逐个锁 */
.theme-night .tag.hl2,
.theme-night .sim-score-t,
.theme-night .bili-g-t,
.theme-night .bili-g-arrow,
.theme-night .aseg-i.on .aseg-t,
.theme-night .arc-want .arc-t {
  color: #141110;
}
/* tagline 标语 pill 的描边同步锁墨色 */
.theme-night .tag.hl2 {
  border-color: #141110;
}
/* 「我的评论」例外：内部是随主题渲染的 markdown 富文本（夜间浅字），
   黄卡翻深底才能配浅字；时间/重写次数两个深灰小字同步换成米白系 */
.theme-night .myrev {
  background: $paper;
}
.theme-night .myrev .myrev-time {
  color: rgba(240, 234, 223, 0.6);
}
.theme-night .myrev .myrev-again {
  color: rgba(240, 234, 223, 0.6);
  border-color: rgba(240, 234, 223, 0.4);
}
/* 长评卡：描边/投影/灰字写死了深色，夜间翻米白系（$ink 变量管不到这批） */
.theme-night .lr {
  border-color: rgba(240, 234, 223, 0.9);
  box-shadow: 6rpx 6rpx 0 rgba(240, 234, 223, 0.12);
}
.theme-night .lr-cover {
  border-color: rgba(240, 234, 223, 0.85);
}
.theme-night .lr-name {
  color: #b3ab9c;
}
.theme-night .lr-votes,
.theme-night .lr-abs {
  color: #cfc7b8;
}
/* 短评之间的虚线分隔同理 */
.theme-night .review {
  border-bottom-color: rgba(240, 234, 223, 0.22);
}
</style>
