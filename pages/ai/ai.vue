<template>
  <view class="page" :class="themeClass">
    <view class="grain"></view>
    <view :style="{ height: statusBar + 'px' }"></view>

    <!-- 左侧抽屉：换会话 / 新对话 / 功能入口 -->
    <view class="dw-mask" :class="{ on: drawerOpen }" @click="drawerOpen = false"></view>
    <view class="drawer" :class="{ on: drawerOpen }" :style="{ paddingTop: statusBar + 14 + 'px' }">
      <view class="dw-top">
        <view class="brand brand-dw">
          <image class="bd" style="width: 44rpx" src="/static/deco/l_a.png" mode="aspectFit" />
          <image class="bd" style="width: 11rpx" src="/static/deco/l_i2.png" mode="aspectFit" />
          <view class="bd-gap"></view>
          <image class="bd" style="width: 46rpx" src="/static/deco/l_b.png" mode="aspectFit" />
          <image class="bd" style="width: 45rpx" src="/static/deco/l_u.png" mode="aspectFit" />
          <image class="bd bd-tight" style="width: 58rpx" src="/static/deco/l_d.png" mode="aspectFit" />
          <image class="bd" style="width: 44rpx" src="/static/deco/l_d2.png" mode="scaleToFill" />
          <image class="bd" style="width: 35rpx" src="/static/deco/l_y.png" mode="aspectFit" />
        </view>
        <text class="dw-sub">{{ chatState.sessions.length }} 个对话</text>
      </view>
      <view class="dw-new" hover-class="pressed" @click="startNewChat">
        <text class="dw-new-t">＋ 开启新对话</text>
      </view>
      <scroll-view class="dw-list" scroll-y>
        <text class="dw-cap">最近对话</text>
        <view
          v-for="s in chatState.sessions"
          :key="s.id"
          class="dw-item"
          :class="{ on: s.id === chatState.currentId }"
          hover-class="dw-item-hover"
          :hover-stay-time="60"
          @click="switchChat(s.id)"
        >
          <view class="dw-item-body">
            <text class="dw-item-t">{{ s.title }}</text>
            <text class="dw-item-d">{{ fmtTime(s.updated_at) }}</text>
          </view>
          <view class="dw-del" @click.stop="delChat(s.id)">
            <text class="dw-del-t">×</text>
          </view>
        </view>
        <view v-if="!chatState.sessions.length" class="dw-empty">
          <text class="dw-empty-t">还没有对话，点上面新建一个</text>
        </view>
      </scroll-view>
      <view class="dw-foot">
        <text class="dw-cap">功能</text>
        <view class="dw-fn" hover-class="pressed" :hover-stay-time="60" @click="openSheet">
          <text class="dw-fn-t">AI 片单定制</text>
        </view>
        <view class="dw-fn" hover-class="pressed" :hover-stay-time="60" @click="goProfile">
          <text class="dw-fn-t">观影画像</text>
        </view>
      </view>
    </view>

    <view class="head">
      <view class="menu" hover-class="pressed" @click="drawerOpen = true">
        <text class="menu-t">☰</text>
      </view>
      <view class="head-body">
        <view class="brand">
          <image class="bd" style="width: 44rpx" src="/static/deco/l_a.png" mode="aspectFit" />
          <image class="bd" style="width: 11rpx" src="/static/deco/l_i2.png" mode="aspectFit" />
          <view class="bd-gap"></view>
          <image class="bd" style="width: 46rpx" src="/static/deco/l_b.png" mode="aspectFit" />
          <image class="bd" style="width: 45rpx" src="/static/deco/l_u.png" mode="aspectFit" />
          <image class="bd bd-tight" style="width: 58rpx" src="/static/deco/l_d.png" mode="aspectFit" />
          <image class="bd" style="width: 44rpx" src="/static/deco/l_d2.png" mode="scaleToFill" />
          <image class="bd" style="width: 35rpx" src="/static/deco/l_y.png" mode="aspectFit" />
        </view>
        <text class="head-s">SenseNova 驱动 · 结合收藏与档案</text>
      </view>
      <view class="reset" hover-class="pressed" @click="startNewChat">
        <text class="reset-t">＋</text>
      </view>
    </view>

    <scroll-view class="chat" scroll-y :scroll-top="scrollTop" :scroll-with-animation="true">
      <view class="chat-inner">
        <view v-if="!msgs.length" class="es">
          <view class="es-orb">
            <image class="es-base" src="/static/deco/dot-sphere.png" mode="aspectFit" />
            <image class="es-star" src="/static/deco/star-dark.png" mode="aspectFit" />
            <view class="es-copy">
              <text class="es-t">点击下方问题开始提问</text>
              <text class="es-s">也可以直接输入你想看的电影</text>
            </view>
          </view>
        </view>
        <view v-for="m in msgs" :key="m.id" class="msg" :class="m.role">
          <view class="bubble" :class="m.role">
            <text v-for="(p, i) in m.paras" :key="i" class="para">{{ p }}</text>

            <view v-if="m.recs && m.recs.length" class="recs">
              <view
                v-for="r in m.recs"
                :key="r.id"
                class="rec"
                hover-class="pressed"
                @click="openMovie(r)"
              >
                <view class="rec-art" :style="{ background: recGrad(r) }">
                  <image v-if="r.poster" class="rec-img" :src="r.poster" mode="aspectFill" />
                  <text v-else class="rec-g">{{ r.glyph }}</text>
                </view>
                <view class="rec-body">
                  <text class="rec-t">{{ r.title }}</text>
                  <text class="rec-m">{{ r.year }} · {{ (r.genres || []).join(' / ') }}</text>
                  <text v-if="r.reason" class="rec-reason">{{ r.reason }}</text>
                </view>
                <text class="rec-r">{{ r.rating || '—' }}</text>
              </view>
            </view>
          </view>
        </view>

        <view v-if="typing" class="msg ai">
          <view class="bubble ai">
            <view class="typing">
              <view class="tdot"></view>
              <view class="tdot"></view>
              <view class="tdot"></view>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>

    <view class="input-bar">
      <input
        v-model="input"
        class="input"
        placeholder="问我任何关于电影的问题…"
        placeholder-class="ph"
        confirm-type="send"
        :adjust-position="true"
        @confirm="ask()"
      />
      <view class="send" hover-class="pressed" @click="ask()">
        <text class="send-t">→</text>
      </view>
    </view>

    <!-- AI 片单定制：按条件生成片单 -->
    <view class="sh-mask" :class="{ on: sheetOpen }" @click="sheetOpen = false"></view>
    <view class="sheet" :class="{ on: sheetOpen }">
      <view class="sh-head">
        <text class="sh-t">AI 片单定制</text>
        <view class="sh-x" hover-class="pressed" @click="sheetOpen = false">
          <text class="sh-x-t">×</text>
        </view>
      </view>
      <scroll-view class="sh-body" scroll-y>
        <text class="sh-label">心情 / 场景</text>
        <view class="chips">
          <view
            v-for="m in moodList"
            :key="m"
            class="chip"
            :class="{ on: form.mood === m }"
            hover-class="chip-hover"
            :hover-stay-time="60"
            @click="form.mood = form.mood === m ? '' : m"
          >
            <text class="chip-t">{{ m }}</text>
          </view>
        </view>

        <text class="sh-label">类型偏好（可多选）</text>
        <view class="chips">
          <view
            v-for="g in genreList"
            :key="g"
            class="chip"
            :class="{ on: form.genres.indexOf(g) > -1 }"
            hover-class="chip-hover"
            :hover-stay-time="60"
            @click="toggleGenre(g)"
          >
            <text class="chip-t">{{ g }}</text>
          </view>
        </view>

        <text class="sh-label">推荐数量</text>
        <view class="chips">
          <view
            v-for="n in [3, 5, 8]"
            :key="n"
            class="chip"
            :class="{ on: form.count === n }"
            hover-class="chip-hover"
            :hover-stay-time="60"
            @click="form.count = n"
          >
            <text class="chip-t">{{ n }} 部</text>
          </view>
        </view>

        <text class="sh-label">年代偏好</text>
        <view class="chips">
          <view
            v-for="d in decadeList"
            :key="d"
            class="chip"
            :class="{ on: form.decade === d }"
            hover-class="chip-hover"
            :hover-stay-time="60"
            @click="form.decade = d"
          >
            <text class="chip-t">{{ d }}</text>
          </view>
        </view>

        <text class="sh-label">评分下限</text>
        <view class="chips">
          <view
            v-for="r in ratingList"
            :key="r"
            class="chip"
            :class="{ on: form.rating === r }"
            hover-class="chip-hover"
            :hover-stay-time="60"
            @click="form.rating = r"
          >
            <text class="chip-t">{{ r ? r.toFixed(1) + '+' : '不限' }}</text>
          </view>
        </view>
      </scroll-view>
      <view class="sh-go" hover-class="sh-go-hover" @click="generateList">
        <text class="sh-go-t">{{ typing ? 'AI 正在生成…' : '生成片单' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
import {
  searchMovies,
  getSimilar,
  getDiscovery,
  discoverMovies,
  findTmdbByTitle,
  searchDoubanMovies,
  localMovies
} from '@/api/movie'
import { chatWithAI } from '@/api/ai'
import {
  chatState,
  loadLocal,
  currentChat,
  createSession,
  pickChat,
  touchChat,
  removeChat,
  pullCloud
} from '@/utils/chat-store'

// 心情/场景 → 类型与关键词权重（片单定制用）
const MOODS = {
  想被治愈: { genres: ['剧情', '动画', '家庭'], words: ['温暖', '成长', '治愈', '友情'] },
  想烧脑: { genres: ['悬疑', '科幻', '惊悚'], words: ['时间', '真相', '记忆', '谜'] },
  想爽一下: { genres: ['动作', '冒险', '犯罪'], words: ['追逐', '复仇', '爆'] },
  想哭一场: { genres: ['剧情', '爱情'], words: ['告别', '命运', '孤独'] },
  想谈恋爱: { genres: ['爱情', '喜剧'], words: ['相遇', '心动', '浪漫'] },
  想被吓到: { genres: ['恐怖', '惊悚'], words: ['恐惧', '怪', '幽闭'] }
}

const DECADE_RANGE = {
  '2020s': [2020, 2029],
  '2010s': [2010, 2019],
  '2000s': [2000, 2009],
  '90年代': [1990, 1999]
}

export default {
  data() {
    return {
      statusBar: 0,
      input: '',
      typing: false,
      scrollTop: 0,
      scrollSeq: 0,
      seq: 100,
      chatState,
      drawerOpen: false,
      sheetOpen: false,
      moodList: Object.keys(MOODS),
      genreList: ['科幻', '剧情', '悬疑', '喜剧', '动画', '冒险', '爱情', '惊悚', '动作', '犯罪', '奇幻', '纪录'],
      decadeList: ['不限', '2020s', '2010s', '2000s', '90年代'],
      ratingList: [0, 7.5, 8, 8.5],
      form: { mood: '', genres: [], count: 5, decade: '不限', rating: 0 }
    }
  },
  computed: {
    // 当前会话的消息列表
    msgs() {
      const s = currentChat()
      return s ? s.msgs : []
    }
  },
  onLoad() {
    this.statusBar = uni.getSystemInfoSync().statusBarHeight || 0
    loadLocal()
    // 旧版本的欢迎语清理掉，空会话直接展示下方的提问提示
    chatState.sessions.forEach((s) => {
      if (s.msgs.length === 1 && s.msgs[0].role === 'ai' && !(s.msgs[0].recs || []).length) {
        s.msgs = []
      }
    })
    if (!currentChat()) createSession()
    // 云端会话后台合并，成功后刷新当前消息
    pullCloud().then((changed) => {
      if (changed) this.$nextTick(() => this.scrollBottom())
    })
    this.$nextTick(() => this.scrollBottom())
  },
  methods: {
    recGrad(m) {
      const c = m.colors || ['#7B4DFF', '#11C8FF']
      return `linear-gradient(150deg, ${c[0]} 0%, ${c[1]} 100%)`
    },
    async openMovie(m) {
      let id = m && m.id
      // 豆瓣条目 id 不能直接进详情，先换成 TMDB id
      if (m && m.db) {
        const t = await findTmdbByTitle(m.title)
        id = t && t.id
      }
      if (id) uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
    },
    scrollBottom() {
      this.scrollSeq += 1
      this.scrollTop = 100000 + this.scrollSeq
    },
    nextId() {
      this.seq = Math.max(this.seq + 1, Date.now())
      return this.seq
    },
    async ask(text) {
      if (this.typing) return
      const q = (typeof text === 'string' ? text : this.input).trim()
      if (!q) return
      const s = currentChat()
      if (!s) return
      s.msgs.push({ id: this.nextId(), role: 'me', paras: [q], recs: [] })
      this.input = ''
      this.typing = true
      this.scrollBottom()
      touchChat(s, q)

      // 最近 6 轮对话作为上下文
      const history = s.msgs
        .slice(0, -1)
        .slice(-12)
        .map((m) => ({ role: m.role === 'ai' ? 'ai' : 'user', text: (m.paras || []).join(' ') }))

      try {
        const res = await chatWithAI({ question: q, history })
        const paras = String(res.reply || '')
          .split(/\n+/)
          .map((t) => t.trim())
          .filter(Boolean)
        s.msgs.push({
          id: this.nextId(),
          role: 'ai',
          paras: paras.length ? paras : ['我没太理解，换个说法再问我一次？'],
          recs: res.picks || []
        })
      } catch (e) {
        console.warn('[SCREEN] AI 接口失败:', (e && e.message) || e)
        const fb = await this.buildReply(q)
        const tip = e && e.status === 429
          ? 'AI 这会儿请求太频繁被限流了，先用本地推荐给你一版：'
          : 'AI 接口暂时没连上，先用本地推荐给你一版：'
        s.msgs.push({
          id: this.nextId(),
          role: 'ai',
          paras: [tip].concat(fb.paras),
          recs: fb.recs || []
        })
      } finally {
        this.typing = false
        touchChat(s, '')
        this.$nextTick(() => this.scrollBottom())
      }
    },
    // AI 不可用时不再用本地 mock 凑数，直接查 TMDB / 豆瓣拿真实条目
    async buildReply(q) {
      const titleMatch = q.match(/《(.+?)》/)
      if (titleMatch) {
        const name = titleMatch[1].trim()
        const hits = await searchMovies(name)
        const base = hits[0]
        if (base) {
          const sim = (await getSimilar(base.id)).filter((m) => m.poster).slice(0, 3)
          if (sim.length) {
            return {
              paras: [`和《${base.title}》最接近的几部：`],
              recs: sim
            }
          }
        }
        const db = await searchDoubanMovies(name)
        if (db.length) {
          return {
            paras: [`TMDB 没搜到合适的相似片，按豆瓣条目给你几部：`],
            recs: db.slice(0, 3)
          }
        }
      }

      if (/推荐|看什么|片单|高分|科幻/.test(q)) {
        const d = await getDiscovery({ genre: '全部类型', sort: '评分' })
        const recs = (d.list || []).filter((m) => m.poster).slice(0, 3)
        if (recs.length) {
          return {
            paras: ['按评分给你挑了这几部：'],
            recs
          }
        }
        const db = await searchDoubanMovies('高分电影')
        if (db.length) {
          return {
            paras: ['按豆瓣高分给你挑了这几部：'],
            recs: db.slice(0, 3)
          }
        }
      }

      if (/短评|影评|写/.test(q)) {
        return {
          paras: [
            '给你三个语气的版本：',
            '① 冷峻版：沙丘之下没有胜利者，只有被预言反复碾过的人。',
            '② 技术版：维伦纽瓦把「宏大」拍成了「重量」，每一帧都在压你的耳膜。',
            '③ 短句版：史诗不是喊出来的，是沙埋出来的。'
          ]
        }
      }

      if (/诺兰|叙事|时间/.test(q)) {
        return {
          paras: [
            '诺兰的时间不是背景，而是结构本身。',
            '《记忆碎片》用倒叙切碎因果，《星际穿越》用相对论让情感错位，《信条》直接把时间当武器。',
            '共同点：时间被具象化成一种可操作的物理对象，观众必须自己拼合它。'
          ]
        }
      }

      if (/你好|hi|hello|在吗/i.test(q)) {
        return { paras: ['在的。想聊电影，还是让我按你的收藏推几部？'] }
      }

      return {
        paras: [
          '我们可以从类型、导演、情绪三个维度来找。',
          '比如：「想要一部安静、关于孤独的科幻」。'
        ]
      }
    },
    /* ---------------- 会话管理 ---------------- */
    switchChat(id) {
      pickChat(id)
      this.drawerOpen = false
      this.typing = false
      this.$nextTick(() => this.scrollBottom())
    },
    startNewChat() {
      this.drawerOpen = false
      // 当前已是空白会话时直接复用，避免连点堆出一串「新对话」
      const cur = currentChat()
      if (cur && cur.msgs.length <= 1 && (!cur.title || cur.title === '新对话')) {
        this.$nextTick(() => this.scrollBottom())
        return
      }
      createSession()
      this.typing = false
      this.$nextTick(() => this.scrollBottom())
    },
    delChat(id) {
      uni.showModal({
        title: '删除对话',
        content: '删除后不可恢复，确定删除这条对话？',
        success: (r) => {
          if (!r.confirm) return
          removeChat(id)
          if (!currentChat()) this.startNewChat()
          uni.showToast({ title: '已删除', icon: 'none' })
        }
      })
    },
    fmtTime(ts) {
      const d = Date.now() - (ts || 0)
      if (d < 60000) return '刚刚'
      if (d < 3600000) return Math.floor(d / 60000) + ' 分钟前'
      if (d < 86400000) return Math.floor(d / 3600000) + ' 小时前'
      const dt = new Date(ts || Date.now())
      return dt.getMonth() + 1 + '/' + dt.getDate()
    },
    goProfile() {
      this.drawerOpen = false
      uni.navigateTo({ url: '/pages/ai-profile/ai-profile' })
    },

    /* ---------------- 片单定制 ---------------- */
    openSheet() {
      this.drawerOpen = false
      this.sheetOpen = true
    },
    toggleGenre(g) {
      const i = this.form.genres.indexOf(g)
      if (i > -1) this.form.genres.splice(i, 1)
      else this.form.genres.push(g)
    },
    async generateList() {
      const f = this.form
      const s = currentChat() || createSession()
      const mood = MOODS[f.mood]
      const range = DECADE_RANGE[f.decade]
      // 有手选类型就用手选的，否则用心情对应的类型
      const genrePool = f.genres.length
        ? f.genres.slice()
        : mood
          ? mood.genres.slice(0, 2)
          : []
      const picked = []
      const used = {}
      this.typing = true
      this.sheetOpen = false
      this.$nextTick(() => this.scrollBottom())

      // TMDB 实时检索，条件逐级放宽：全条件 → 去年代 → 只留一个类型 → 不限
      const passes = [
        { genres: genrePool, range, rating: f.rating },
        { genres: genrePool, range: null, rating: f.rating },
        { genres: genrePool.slice(0, 1), range: null, rating: 0 },
        { genres: [], range: null, rating: 0 }
      ]
      for (const p of passes) {
        if (picked.length >= f.count) break
        const list = await discoverMovies({
          genres: p.genres,
          yearFrom: p.range ? p.range[0] : 0,
          yearTo: p.range ? p.range[1] : 0,
          minRating: p.rating,
          sort: p.rating ? '评分' : '热度'
        })
        list.forEach((m) => {
          if (picked.length >= f.count || used[m.id]) return
          used[m.id] = 1
          picked.push(m)
        })
      }

      // 断网等极端情况才退回本地片库，避免整条消息是空的
      if (!picked.length) {
        localMovies()
          .slice(0, f.count)
          .forEach((m) => picked.push(m))
      }

      const cond = [
        f.mood,
        f.genres.join('/'),
        f.decade !== '不限' ? f.decade : '',
        f.rating ? f.rating.toFixed(1) + ' 分以上' : '',
        f.count + ' 部'
      ]
        .filter(Boolean)
        .join(' · ')

      s.msgs.push({ id: this.nextId(), role: 'me', paras: ['帮我按条件定制一份片单：' + cond], recs: [] })
      const recs = picked.map((m) => ({
        id: m.id,
        title: m.title,
        year: m.year,
        rating: m.rating,
        genres: (m.genres || []).slice(0, 3),
        colors: m.colors,
        glyph: m.glyph,
        poster: m.poster || '',
        reason: this.reasonFor(m, f, mood)
      }))
      s.msgs.push({
        id: this.nextId(),
        role: 'ai',
        paras: recs.length
          ? ['按「' + cond + '」从 TMDB 实时检索出 ' + recs.length + ' 部，点卡片可以直接进详情：']
          : ['这个条件下暂时没检索到片子，把年代或类型放宽一点再试？'],
        recs
      })
      this.typing = false
      touchChat(s, '片单定制：' + cond)
      this.$nextTick(() => this.scrollBottom())
    },
    reasonFor(m, f, mood) {
      const gs = m.genres || []
      const hit = (f.genres || []).filter((g) => gs.indexOf(g) > -1)
      if (mood && mood.genres.some((g) => gs.indexOf(g) > -1)) {
        return f.mood + ' · ' + gs.slice(0, 2).join('/')
      }
      if (hit.length) return hit.join('/') + ' 契合 · 评分 ' + m.rating
      return '评分 ' + m.rating + ' · ' + (gs.slice(0, 2).join('/') || '口碑之选')
    }
  }
}
</script>

<style lang="scss" scoped>
.page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 顶栏 */
.head {
  display: flex;
  align-items: center;
  padding: 18rpx 30rpx;
  border-bottom: $bd;
  background: $paper;
  flex: none;
}

/* 复古拼贴字母品牌字 */
.brand {
  display: flex;
  align-items: center;
}

.bd {
  height: 52rpx;
  flex: none;
  margin-right: 1rpx;
}

.bd-gap {
  width: 18rpx;
  flex: none;
}

/* 拉近 U 与 D */
.bd-tight {
  margin-left: -8rpx;
}

.brand-dw {
  margin-bottom: 6rpx;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.head-body {
  flex: 1;
  margin-left: 20rpx;
}

.head-s {
  display: block;
  margin-top: 4rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
  color: #9a9384;
}

.reset {
  width: 66rpx;
  height: 66rpx;
  border: $bd;
  border-radius: 20rpx;
  background: $white;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
  justify-content: center;
}

.reset-t {
  font-size: 34rpx;
  font-weight: 900;
  color: $ink;
  line-height: 1;
}

/* 对话 */
.chat {
  flex: 1;
  height: 0;
}

.chat-inner {
  padding: 28rpx 26rpx 10rpx;
  display: flex;
  flex-direction: column;
}

.msg {
  display: flex;
  margin-bottom: 26rpx;
}

.msg.me {
  justify-content: flex-end;
}

.bubble {
  max-width: 560rpx;
  padding: 20rpx 24rpx;
  border: $bd;
  border-radius: 28rpx;
  box-shadow: $shadow-xs;
}

.bubble.ai {
  background: $white;
  border-top-left-radius: 8rpx;
}

.bubble.me {
  background: $yellow;
  border-top-right-radius: 8rpx;
}

.para {
  display: block;
  font-size: 24rpx;
  line-height: 1.85;
  color: $ink;
}

.para + .para {
  margin-top: 12rpx;
}

/* 推荐卡片 */
.recs {
  margin-top: 18rpx;
}

.rec {
  display: flex;
  align-items: center;
  padding: 14rpx;
  border: 4rpx solid $ink;
  border-radius: 18rpx;
  background: $paper;
  margin-bottom: 12rpx;
}

.rec-art {
  width: 68rpx;
  height: 94rpx;
  border: 4rpx solid $ink;
  border-radius: 10rpx;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.rec-img {
  width: 100%;
  height: 100%;
  display: block;
}

.rec-g {
  font-size: 30rpx;
  font-weight: 900;
  color: #fff;
  -webkit-text-stroke: 1px #141110;
}

.rec-body {
  flex: 1;
  min-width: 0;
  margin-left: 16rpx;
}

.rec-t {
  display: block;
  font-size: 23rpx;
  font-weight: 900;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rec-m {
  display: block;
  margin-top: 4rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  color: #9a9384;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rec-reason {
  display: block;
  margin-top: 6rpx;
  font-size: 17rpx;
  line-height: 1.5;
  color: #6d6659;
}

.rec-r {
  margin-left: 10rpx;
  font-family: $font-mono;
  font-size: 22rpx;
  font-weight: 800;
  background: $magenta;
  color: #fff;
  border: 3rpx solid $ink;
  border-radius: 8rpx;
  padding: 2rpx 10rpx;
  flex: none;
}

/* 打字点 */
.typing {
  display: flex;
  align-items: center;
  padding: 4rpx 0;
}

.tdot {
  width: 12rpx;
  height: 12rpx;
  background: $ink;
  border-radius: 3rpx;
  margin-right: 8rpx;
  animation: blink 1.1s infinite;
}

.tdot:nth-child(2) {
  animation-delay: 0.15s;
}

.tdot:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes blink {
  0%,
  60%,
  100% {
    opacity: 0.2;
    transform: translateY(0);
  }
  30% {
    opacity: 1;
    transform: translateY(-8rpx);
  }
}


/* 输入条 */
.input-bar {
  flex: none;
  display: flex;
  align-items: center;
  padding: 10rpx 26rpx 6rpx;
  padding-bottom: calc(4rpx + var(--window-bottom, 0px) + env(safe-area-inset-bottom));
  background: $paper;
}

.input {
  flex: 1;
  height: 84rpx;
  padding: 0 28rpx;
  border: $bd;
  border-radius: 999rpx;
  background: $white;
  box-shadow: $shadow-xs;
  font-size: 24rpx;
  font-weight: 600;
  color: $ink;
}

.ph {
  color: #b3ab9c;
}

.send {
  width: 84rpx;
  height: 84rpx;
  margin-left: 16rpx;
  border-radius: 50%;
  border: $bd;
  background: $ink;
  box-shadow: 5rpx 5rpx 0 $magenta;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.send-t {
  font-size: 34rpx;
  font-weight: 900;
  color: $yellow;
  line-height: 1;
}

/* 午夜场：发送键换成品红底 + 白箭头 */
.theme-night .send {
  background: $magenta;
  box-shadow: 5rpx 5rpx 0 rgba(0, 0, 0, 0.5);
}

.theme-night .send-t {
  color: #fff;
}
/* 午夜场：「我的对话」是黄底气泡，$ink 正文/描边夜间翻米白 → 黄底米白看不清，锁回墨 */
.theme-night .bubble.me {
  border-color: #141110;
}
.theme-night .bubble.me .para {
  color: #141110;
}
/* 推荐理由写死深灰字，夜间深卡上隐身 → 米白系 */
.theme-night .rec-reason {
  color: #cfc7b8;
}
/* 空会话提示 */
.es {
  padding: 130rpx 0 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* 圆作背景，文字压在圆内下半部，整体不再向下排 */
.es-orb {
  width: 600rpx;
  height: 600rpx;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding-bottom: 170rpx;
  box-sizing: border-box;
}

.es-base {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  opacity: 0.1;
}

.es-star {
  position: absolute;
  left: 50%;
  top: 46%;
  width: 240rpx;
  height: 240rpx;
  margin: -120rpx 0 0 -120rpx;
  opacity: 0.5;
  animation: spin 14s linear infinite;
}

/* 午夜场：网点球反相成浅色底，星芒反相成白色 */
.theme-night .es-base,
.theme-night .es-star {
  filter: invert(1);
}

.es-copy {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.es-t {
  font-size: 26rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

.es-s {
  margin-top: 12rpx;
  font-size: 20rpx;
  color: #9a9384;
}

/* ---------------- 左侧抽屉 ---------------- */
.menu {
  width: 64rpx;
  height: 64rpx;
  flex: none;
  margin-right: 14rpx;
  border: $bd-thin;
  border-radius: 16rpx;
  background: $paper;
  box-shadow: 4rpx 4rpx 0 $ink;
  display: flex;
  align-items: center;
  justify-content: center;
}

.menu-t {
  font-size: 30rpx;
  font-weight: 900;
  line-height: 1;
  color: $ink;
}

.dw-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(20, 17, 16, 0.42);
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.22s ease;
  z-index: 300;
}

.dw-mask.on {
  opacity: 1;
  visibility: visible;
}

.drawer {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  width: 560rpx;
  box-sizing: border-box;
  padding: 28rpx 26rpx 24rpx;
  background: $paper;
  border-right: $bd;
  transform: translateX(-100%);
  transition: transform 0.24s ease;
  z-index: 310;
  display: flex;
  flex-direction: column;
}

.drawer.on {
  transform: translateX(0);
}

.dw-top {
  flex: none;
  padding: 8rpx 4rpx 18rpx;
  border-bottom: 2rpx dashed rgba(20, 17, 16, 0.18);
}

.dw-sub {
  display: block;
  margin-top: 6rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  letter-spacing: 1rpx;
  color: #9a9384;
}

.dw-new {
  flex: none;
  height: 84rpx;
  margin: 18rpx 0 6rpx;
  border: $bd-thin;
  border-radius: 18rpx;
  background: $yellow;
  box-shadow: $shadow-xs;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dw-new-t {
  font-size: 26rpx;
  font-weight: 900;
  color: $ink;
}

.dw-list {
  flex: 1;
  height: 0;
}

.dw-cap {
  display: block;
  margin: 18rpx 4rpx 10rpx;
  font-family: $font-mono;
  font-size: 17rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: #9a9384;
}

.dw-item {
  display: flex;
  align-items: center;
  padding: 18rpx 16rpx;
  margin-bottom: 10rpx;
  border: 3rpx solid transparent;
  border-radius: 16rpx;
}

.dw-item.on {
  background: var(--white, #fff);
  border-color: $ink;
  box-shadow: 4rpx 4rpx 0 $ink;
}

.dw-item-hover {
  background: var(--white, #fff);
}

.dw-item-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.dw-item-t {
  font-size: 24rpx;
  font-weight: 800;
  color: $ink;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dw-item-d {
  margin-top: 6rpx;
  font-family: $font-mono;
  font-size: 16rpx;
  color: #9a9384;
}

.dw-del {
  flex: none;
  width: 44rpx;
  height: 44rpx;
  margin-left: 8rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dw-del-t {
  font-size: 30rpx;
  font-weight: 900;
  line-height: 1;
  color: #b3ab9c;
}

.dw-empty {
  padding: 40rpx 0;
}

.dw-empty-t {
  font-size: 20rpx;
  color: #9a9384;
}

.dw-foot {
  flex: none;
  padding-top: 10rpx;
  border-top: 2rpx dashed rgba(20, 17, 16, 0.18);
}

.dw-fn {
  height: 70rpx;
  padding: 0 18rpx;
  margin-bottom: 10rpx;
  border: 3rpx solid $ink;
  border-radius: 14rpx;
  background: var(--white, #fff);
  display: flex;
  align-items: center;
}

.dw-fn-t {
  font-size: 23rpx;
  font-weight: 900;
  color: $ink;
}

/* ---------------- 片单定制 ---------------- */
.sh-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(20, 17, 16, 0.42);
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.22s ease;
  z-index: 320;
}

.sh-mask.on {
  opacity: 1;
  visibility: visible;
}

.sheet {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  max-height: 82vh;
  background: $paper;
  border-top: $bd;
  border-radius: 30rpx 30rpx 0 0;
  transform: translateY(102%);
  transition: transform 0.26s ease;
  z-index: 330;
  display: flex;
  flex-direction: column;
}

.sheet.on {
  transform: translateY(0);
}

.sh-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 30rpx 12rpx;
}

.sh-t {
  font-size: 34rpx;
  font-weight: 900;
  letter-spacing: 1rpx;
  color: $ink;
}

.sh-x {
  width: 56rpx;
  height: 56rpx;
  border: 3rpx solid $ink;
  border-radius: 50%;
  background: var(--white, #fff);
  display: flex;
  align-items: center;
  justify-content: center;
}

.sh-x-t {
  font-size: 32rpx;
  font-weight: 900;
  line-height: 1;
  margin-top: -4rpx;
  color: $ink;
}

.sh-body {
  flex: none;
  height: 58vh;
  padding: 0 30rpx;
  box-sizing: border-box;
}

.sh-label {
  display: block;
  margin: 20rpx 0 12rpx;
  font-family: $font-mono;
  font-size: 18rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: #8a8377;
}

.chips {
  display: flex;
  flex-wrap: wrap;
}

.chip {
  padding: 12rpx 22rpx;
  margin: 0 12rpx 12rpx 0;
  border: 3rpx solid $ink;
  border-radius: 999rpx;
  background: var(--white, #fff);
}

.chip.on {
  background: $cyan;
  box-shadow: 4rpx 4rpx 0 $ink;
}

.chip-hover {
  background: rgba(17, 200, 255, 0.25);
}

.chip-t {
  font-size: 22rpx;
  font-weight: 800;
  color: $ink;
}

.sh-go {
  flex: none;
  height: 92rpx;
  margin: 16rpx 30rpx 26rpx;
  border: $bd-thin;
  border-radius: 20rpx;
  background: $magenta;
  box-shadow: $shadow-sm;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sh-go-hover {
  transform: translate(4rpx, 4rpx);
  box-shadow: none;
}

.sh-go-t {
  font-size: 30rpx;
  font-weight: 900;
  letter-spacing: 2rpx;
  color: #fff;
}
</style>
