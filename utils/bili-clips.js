// 经典电影拉片视频清单（B 站精选，采集于真实数据）
// 运行时通过 api.bilibili.com 直连播放（view → playurl → mp4 直链）
// 注意：api.bilibili.com 不在合法域名白名单，需在微信开发者工具勾选「不校验合法域名」

export const FILM_CLIPS = {
  '罗生门': [
    { bvid: 'BV1oi4y1D7kp', aid: 552601231, title: '影史拉片《罗生门》｜黑泽明教科书级别的视听语言，四种视角下的“不同真相 （上）', author: '戏梦电影考研', play: 38137, duration: '67:43', pic: 'https://i2.hdslb.com/bfs/archive/75380d1cc422d44312b2b23eca1928709c65a374.jpg' },
    { bvid: 'BV1qe4y1x79w', aid: 647416297, title: '黑泽明电影罗生门：樵夫上山经典的镜头调度，具有开创性的视觉表现', author: '账号已注销', play: 11312, duration: '3:51', pic: 'https://i1.hdslb.com/bfs/archive/875d8a65a76ad3ba76baad3e00c5c57dcfabbb5d.jpg' },
  ],
  '霸王别姬': [
    { bvid: 'BV1sfoWBJEg1', aid: 116448324229667, title: '7万字解读！《霸王别姬》全新观点深度剖析-一口气看完268分钟合集纯享版', author: '歪歪拉片片', play: 228379, duration: '289:38', pic: 'https://i2.hdslb.com/bfs/archive/9d1abb6f7aaccacecb9599afdca02d4dd3bd5d4c.jpg' },
    { bvid: 'BV1Wy4y1q7TV', aid: 800398932, title: '电影《霸王别姬》3小时拉片解读完整版—小楼依旧当年貌 世间已无程蝶衣 视听镜头语言解析 【博然拉片解析】', author: '博然拾影', play: 486349, duration: '211:16', pic: 'https://i0.hdslb.com/bfs/archive/044d87b91280328408483f6521188b681802880c.jpg' },
  ],
  '肖申克的救赎': [
    { bvid: 'BV1hCqWYHEKh', aid: 113617219355937, title: '6万字解析！《肖申克的救赎》2小时全解密：隐藏细节、符号与道具逐帧解析！', author: '李为啥看电影', play: 422793, duration: '133:13', pic: 'https://i1.hdslb.com/bfs/archive/de5dedef09f63f802098c5ed6e5911b2cbc7a51a.jpg' },
    { bvid: 'BV15ic7eKEZX', aid: 113802154606976, title: '《肖申克的救赎》拉片笔记与剧情拆解第一集，结合原著分析剧情，逐帧镜头语言与场面调度，安迪初入肖申克的救赎之路。', author: '看我拉片', play: 28061, duration: '32:24', pic: 'https://i2.hdslb.com/bfs/archive/a95bbcf429c4dc79ea8849d16c5f48401679a8fa.jpg' },
  ],
  '教父': [
    { bvid: 'BV1Q14y1R75X', aid: 785796116, title: '6万字一口气解析 《教父》153页全剧本！导演拍摄笔记+镜头拆解！', author: '李为啥看电影', play: 395659, duration: '181:14', pic: 'https://i1.hdslb.com/bfs/archive/1ccfe99d5453ec3f26c9b919b28dd45082eef445.jpg' },
    { bvid: 'BV18A411z71H', aid: 309298586, title: '【东倾】《教父》精讲第一期：男人一生必看的电影，史诗级经典之作，30万人打出9.0的高分！', author: '东倾电影', play: 3084946, duration: '41:4', pic: 'https://i1.hdslb.com/bfs/archive/626af3c3273831d9b029f94d02595df6b014f520.jpg' },
  ],
  '让子弹飞': [
    { bvid: 'BV1jv4y1Z76k', aid: 544096164, title: '《让子弹飞》拉片解读完整版3小时—什么叫惊喜？什么TM的叫惊喜 【博然拉片解析】【重传版】', author: '博然拾影', play: 1345702, duration: '205:41', pic: 'https://i0.hdslb.com/bfs/archive/34f1f68890e6c59b66957b946387adc3131b74fb.jpg' },
    { bvid: 'BV1Vf421Z729', aid: 1202194929, title: '《让子弹飞》10万字终极解读：剧情暗线！细恐隐喻！删减剧情！高能细节全揭秘！', author: '郭云神奇', play: 6771741, duration: '376:57', pic: 'https://i1.hdslb.com/bfs/archive/71dc7667e5162850a407eaf0efccd93d4e2e6af2.jpg' },
  ],
  '寄生虫': [
    { bvid: 'BV1r8836jEUm', aid: 117116996946111, title: '韩影最佳！4万字，220分钟，一口气看完全网5千万播放的《寄生虫》拉片！', author: '辣椒梦话', play: 1117939, duration: '223:31', pic: 'https://i0.hdslb.com/bfs/archive/838750e82db691d45658857bd886fa871f70243a.jpg' },
    { bvid: 'BV1q1Mn6rEFC', aid: 116890034835681, title: '欧美寄生兽总共三百多集，女警夜晚巡逻被寄生虫寄生，危机边缘能否逃出生天。', author: 'like爱丽丝的蛋', play: 31592, duration: '3:37', pic: 'https://i1.hdslb.com/bfs/archive/ddaf7a79906857c7094167700e3e22715df425c1.jpg' },
  ],
  '布达佩斯大饭店': [
    { bvid: 'BV1j64y1F7BA', aid: 584538030, title: '拉片细品：超越99%的喜剧电影，《布达佩斯大饭店》好在哪？', author: '拉片实验室', play: 303085, duration: '24:22', pic: 'https://i0.hdslb.com/bfs/archive/885dd077a2504ae5e9f56e07e9f808c192396f1e.jpg' },
    { bvid: 'BV1hy421h74P', aid: 1550454267, title: '【万字解析】全站最全面《布达佩斯大饭店》视觉解析！', author: '青莲依水', play: 94709, duration: '42:32', pic: 'https://i1.hdslb.com/bfs/archive/ea76352c5db191fb14cce1755f7a5db2528dac9f.jpg' },
  ],
  '楚门的世界': [
    { bvid: 'BV1qz4y1G7HN', aid: 576677804, title: '8000字，细品《楚门的世界》，是「科幻」更是「现实」，如果人生只是一场虚假，那我们该给它怎样一个结局呢？', author: '太和的房间', play: 1346885, duration: '32:26', pic: 'https://i0.hdslb.com/bfs/archive/a42cd78dd9a45042c6bafd627f164ddf764e9d81.jpg' },
    { bvid: 'BV12K421h7Uo', aid: 1702775610, title: '细节控必看！《楚门的世界》拉片对齐颗粒度！揭秘你错过的精彩细节！（上）', author: '花絮ing', play: 143186, duration: '20:20', pic: 'https://i2.hdslb.com/bfs/archive/984fbd429ba835f23b88dd38337fc78340d1e887.jpg' },
  ],
  '阿甘正传': [
    { bvid: 'BV1soRYYLE9p', aid: 114132497994653, title: '电影《阿甘正传》拉片（1）——人生就像巧克力！', author: '博然拾影', play: 70358, duration: '33:18', pic: 'https://i0.hdslb.com/bfs/archive/6c987115bc95a3424de11fdbc3025998df1b37dc.jpg' },
    { bvid: 'BV1qfmLYvEyh', aid: 113306304054903, title: '【万字重温】影史最伟大的作品之一《阿甘正传》，一个智商只有75的傻瓜，是如何影响激励了无数正常人的？', author: '90杂货铺', play: 191351, duration: '114:2', pic: 'https://i1.hdslb.com/bfs/archive/9e52f9ba4532724ef35db5d572b25348691cd614.jpg' },
  ],
  '这个杀手不太冷': [
    { bvid: 'BV1mkSXYZEer', aid: 113406430420369, title: '241万人打出9.4高分，不少人却从未看懂？万字拆解《这个杀手不太冷》', author: '迷影至下Filmlast', play: 1971978, duration: '49:48', pic: 'https://i0.hdslb.com/bfs/archive/f31c6f28b36782a2c3f73e0411b09710d5e521dd.jpg' },
    { bvid: 'BV1R34y1h7hP', aid: 811544543, title: '为何《这个杀手不太冷》能够成为经典电影 [拉片] 上', author: '小鱼陪拉片', play: 424533, duration: '13:47', pic: 'https://i1.hdslb.com/bfs/archive/f62ff5e1de36fc857124354f6dfb0ed940b30de7.jpg' },
  ],
  '盗梦空间': [
    { bvid: 'BV1VY4y1L7T7', aid: 641898216, title: '小李深陷五层梦境？惊人秘密深藏开头音乐？万字拆解神作《盗梦空间》', author: '迷影至下Filmlast', play: 1685441, duration: '47:29', pic: 'https://i1.hdslb.com/bfs/archive/ad0dd78bb7ba592492448799c8e77038e221b475.jpg' },
    { bvid: 'BV1as6yBLEgL', aid: 115988175522684, title: '【上译国语】盗梦空间 Inception(↑)', author: 'Charlielost', play: 137842, duration: '71:46', pic: 'https://i2.hdslb.com/bfs/archive/8734710225a25a46817f91a055208aecd062ccc6.jpg' },
  ],
  '星际穿越': [
    { bvid: 'BV1C5Wez5EZb', aid: 115381394020607, title: '“82分钟解读”最伟大的科幻片《星际穿越》 “原版视频” 首发于2025年2月18日其他平台', author: '影作坊', play: 2548095, duration: '82:56', pic: 'https://i0.hdslb.com/bfs/archive/b1c861e5c8e477e469d03d13c7567e9f9bb629c9.jpg' },
    { bvid: 'BV1sZdrY6ENm', aid: 114331492549651, title: '《星际穿越》视听语言深度拉片 五维空间Scene  —— 既有硬核科幻，还有绝堤泪腺！导演是怎么做到的？', author: '猫巴士带你飞', play: 12856, duration: '10:15', pic: 'https://i0.hdslb.com/bfs/archive/1c984120d0c89da1d824748e4f610ba745a08dfb.jpg' },
  ],
  '黑客帝国': [
    { bvid: 'BV1XArzYzEno', aid: 113797188686096, title: '超越99%科幻片的真·神作，人工智能圈养人类，救世主Neo降临，4万字拆解《黑客帝国》（上）', author: '迷影至下Filmlast', play: 1602081, duration: '80:1', pic: 'https://i0.hdslb.com/bfs/archive/13886fe47a5aa4681b09873384e9553c708d0abd.jpg' },
    { bvid: 'BV1dQADzhEBc', aid: 116142861586416, title: '科幻影片《黑客帝国》1999重新定义虚拟现实、动作美学、哲学科幻。', author: 'Max电台', play: 101929, duration: '220:39', pic: 'https://i1.hdslb.com/bfs/archive/19b2c0c250889c0c4e209cea379271782c2f8a6e.jpg' },
  ],
  '千与千寻': [
    { bvid: 'BV1DN4y1V7sD', aid: 899206886, title: '你可能真没看懂--逐帧解读《千与千寻》,3小时合集畅享版', author: '_风过大泽', play: 1544529, duration: '181:37', pic: 'https://i2.hdslb.com/bfs/archive/1305a9843ef85578c3de0306ae855b05739d2aaf.jpg' },
    { bvid: 'BV1EJ4m1H7gR', aid: 1253416034, title: '千寻为什么能逃脱汤屋？答案居然就在开头！丨万字拉片《千与千寻》1', author: '42手册', play: 2943208, duration: '16:4', pic: 'https://i2.hdslb.com/bfs/archive/2c3547b792839d621becdceb7fe5f54c5cff853f.jpg' },
  ],
  '龙猫': [
    { bvid: 'BV1dT4y1r7zW', aid: 938659712, title: '龙猫是死神？猫巴士差点消失！龙猫为什么会成为吉卜力的LOGO？龙猫的结局是什么意思', author: '5毒士', play: 99412, duration: '55:6', pic: 'https://i1.hdslb.com/bfs/archive/ba37730edd38432f170a1a1cd6f27fc38347cf8f.jpg' },
    { bvid: 'BV1P341177sx', aid: 423957418, title: '你真的看懂宫崎骏神作《龙猫》了吗？所谓的“大龙猫”究竟是什么呢？', author: '邸生', play: 93781, duration: '11:36', pic: 'https://i2.hdslb.com/bfs/archive/35b6f87ace483a40a0deb37555af6c2481c686fe.jpg' },
  ],
  '哈尔的移动城堡': [
    { bvid: 'BV1PD4y157zx', aid: 734962238, title: '致每颗漂泊的心--逐帧解读《哈尔的移动城堡》,4小时合集畅享版', author: '_风过大泽', play: 623908, duration: '231:19', pic: 'https://i0.hdslb.com/bfs/archive/5e8289ed392008f3d32f29729f71c13ab8bbe8cb.jpg' },
    { bvid: 'BV1Es4y1X7T2', aid: 995667448, title: '宫崎骏笔下的“林黛玉”丨颠覆性解读《哈尔的移动城堡》①', author: '42手册', play: 903268, duration: '16:36', pic: 'https://i0.hdslb.com/bfs/archive/12b5fa85479df79e9afc5075da4ec73fe92e8d39.jpg' },
  ],
  '菊次郎的夏天': [
    { bvid: 'BV1LQfsYHEHs', aid: 113884329477445, title: '《菊次郎的夏天》原版，认谱+指法全面讲解！', author: '小马单曲课堂', play: 16573, duration: '20:56', pic: 'https://i1.hdslb.com/bfs/archive/43208e0d5ea27855972be9dc0e3d9beb88c98ac7.jpg' },
    { bvid: 'BV1TE411C7ug', aid: 71360539, title: '豆瓣8.7！20分钟深度解析《菊次郎的夏天》，北野武到底想要表达什么？', author: '大魔王讲电影', play: 36585, duration: '19:50', pic: 'https://i1.hdslb.com/bfs/archive/60aca65fb5c9ad234064c7a861f7fc85d084e743.jpg' },
  ],
  '大话西游': [
    { bvid: 'BV1LM411n7W3', aid: 524327462, title: '孙悟空转世爱上白骨精？华语奇幻爱情巅峰之作！万字拆解《大话西游之月光宝盒》', author: '迷影至下Filmlast', play: 2163354, duration: '41:15', pic: 'https://i2.hdslb.com/bfs/archive/6c5fa4163e05e0de08065f479a78f64fd0b53378.jpg' },
    { bvid: 'BV1444y117HN', aid: 974494868, title: '【深度解析】周星驰《大话西游》错乱的时空，荒谬的爱情。还有那些嫁给牛魔王的你们，以及守着春三十娘的我们', author: '百晓生一请勿催更', play: 1903043, duration: '27:17', pic: 'https://i1.hdslb.com/bfs/archive/30d12340ece475ab0ebb51e52469ad8a9f828ae5.jpg' },
  ],
  '无间道': [
    { bvid: 'BV1Ym4y1E7Dn', aid: 700845669, title: '28000字！细读《无间道》三部曲，到底谁坠入了无间地狱？上映21年依旧是港片巅峰', author: '太和的房间', play: 1542957, duration: '123:57', pic: 'https://i2.hdslb.com/bfs/archive/9ff8261b4fd37b5fa7b64d9c07d1e7b99caa1a31.jpg' },
    { bvid: 'BV1ae411P74Q', aid: 263627513, title: '《无间道》凭什么能封神20年？20000字细节解读带你看懂经典！', author: '小片片说大片', play: 4308703, duration: '58:38', pic: 'https://i0.hdslb.com/bfs/archive/180151cd907f91b8bc1b4587921629ae3b045efe.jpg' },
  ],
  '功夫': [
    { bvid: 'BV1z3mdBuE3G', aid: 115712139991649, title: '电影《功夫》拉片解析完整版——一曲肝肠断 天涯何处觅知音', author: '博然拾影', play: 135626, duration: '125:46', pic: 'https://i0.hdslb.com/bfs/archive/66e7688fdfd2440266a05c22c64c45958cc67e2f.jpg' },
    { bvid: 'BV1syutzbErY', aid: 114861602250523, title: '还有高手！128万人打出8.9的高分！重温周星驰巅峰武侠动作喜剧《功夫》', author: '龍影Jackiemovie', play: 3167026, duration: '60:40', pic: 'https://i2.hdslb.com/bfs/archive/eff0ba290d800829c7597e65ffcbddc3205e85ba.jpg' },
  ],
  '海上钢琴师': [
    { bvid: 'BV1Ta4y1d7ko', aid: 664424166, title: '【拉片合集】一个视频真正看懂《海上钢琴师》4万字解析导演视听语言', author: '野栗树', play: 284519, duration: '128:12', pic: 'https://i2.hdslb.com/bfs/archive/49c9abb685f431da5cf0f8126b981bb25d3bdc77.jpg' },
    { bvid: 'BV1g14y1D7iN', aid: 784352248, title: '【导演视角】看到不一样的《海上钢琴师》当代年轻人需要这样的电影。视听语言拉片分享', author: '野栗树', play: 339169, duration: '21:45', pic: 'https://i0.hdslb.com/bfs/archive/1af070bb8288797ba6109deb4ea6096491f4017c.jpg' },
  ],
  '美丽人生': [
    { bvid: 'BV1Qr4y197JC', aid: 745021275, title: '当你不知如何活下去的时候 一定要打开这部电影「美丽人生」万字解读', author: '荒唐本唐-', play: 2812279, duration: '37:18', pic: 'https://i0.hdslb.com/bfs/archive/030a0b5347d22aeb2a57e1ac80a9fe7caf4c9059.jpg' },
    { bvid: 'BV1yq2LBKEBV', aid: 115666338252816, title: '“善意”的谎言《美丽人生》上译，逐帧解析。现实中的鱿鱼配的上他们的苦难', author: '我本来就不黑', play: 18790, duration: '183:21', pic: 'https://i0.hdslb.com/bfs/archive/f45ec65932b3a2115cd647540edf83e7d3ded61c.jpg' },
  ],
  '怦然心动': [
    { bvid: 'BV1Pkj2zFETz', aid: 114574544278311, title: '200万人打出9.1高分！青春懵懂的神级爱情片，万字拆解《怦然心动》', author: '迷影至下Filmlast', play: 4514113, duration: '45:26', pic: 'https://i0.hdslb.com/bfs/archive/f69841501de2a0fcf36b6e12b8aed40313d8efeb.jpg' },
    { bvid: 'BV1rzLf6yEfQ', aid: 116769322698095, title: '深度拉片《怦然心动》：勇敢还是懦弱？原生家庭早已定下人格底色', author: '野栗树', play: 34513, duration: '29:29', pic: 'https://i0.hdslb.com/bfs/archive/b9facd307aa538b857cd8f7613f8543d523d7544.jpg' },
  ],
  '活着': [
    { bvid: 'BV1a2KTejE4r', aid: 114002659121603, title: '电影《活着》拉片解析（一）——苦恨繁霜鬓 新停浊酒杯', author: '博然拾影', play: 284438, duration: '36:28', pic: 'https://i2.hdslb.com/bfs/archive/f64027b67aee044af72b441b459c71e6c5fc9c27.jpg' },
    { bvid: 'BV1aM4y1N7Su', aid: 932027446, title: 'b站最强电影视听分析--《活着》', author: '杰老师拉片', play: 31228, duration: '51:50', pic: 'https://i0.hdslb.com/bfs/archive/c7eb6e5d7db04c173cacceb940103d7f6d2f78e3.jpg' },
  ],
  '阳光灿烂的日子': [
    { bvid: 'BV1HP411h7Fk', aid: 318013142, title: '电影《阳光灿烂的日子》完整拉片（上）—往事如残酒，狂饮正青春！', author: '博然拾影', play: 152552, duration: '63:14', pic: 'https://i1.hdslb.com/bfs/archive/25ea6b6e4d543f1f7f03f7cc786199abc53588a6.jpg' },
    { bvid: 'BV1PXti6DEkz', aid: 117211486228003, title: '150分钟精细解读姜文处女作《阳光灿烂的日子》暗线、细节、幕后故事和创作背景！', author: '食影双修', play: 543835, duration: '149:58', pic: 'https://i2.hdslb.com/bfs/archive/3bc533098ce97864af407a5f622dd9e6a875386c.jpg' },
  ],
  '牯岭街少年杀人事件': [
    { bvid: 'BV1oh6TB1EFV', aid: 115964217661426, title: '两万字精讲：杨德昌《牯岭街少年杀人事件》', author: '光影食堂ABiteofLight', play: 701151, duration: '104:23', pic: 'https://i2.hdslb.com/bfs/archive/9896d8f3bfb6070f682dbee2c2ae04f532d33762.jpg' },
    { bvid: 'BV18QoLYkE7V', aid: 114335938515064, title: '细读｜牯岭街｜死于那个夏夜的青春 也死于那个时代的浪潮(完整版）', author: '黑弗勒', play: 123667, duration: '258:31', pic: 'https://i1.hdslb.com/bfs/archive/2d49dec8451c27325ecfea01bef034e0b1d0c87f.jpg' },
  ],
  '花样年华': [
    { bvid: 'BV1mF57z7EgX', aid: 114358067793772, title: '3期2.8万字！一口气看懂《花样年华》所有隐藏细节！', author: '野栗树', play: 161403, duration: '43:40', pic: 'https://i0.hdslb.com/bfs/archive/869cb4da13653cfb0ac03f0c8743cf539133d198.jpg' },
    { bvid: 'BV1d1Q3YaEXN', aid: 114159677083640, title: '看完恍然大悟！《花样年华》这些隐藏细节，你错过了多少？', author: '野栗树', play: 322560, duration: '34:47', pic: 'https://i0.hdslb.com/bfs/archive/47c539b5ac8fd784d06eb183856215adc218d400.jpg' },
  ],
  '重庆森林': [
    { bvid: 'BV17U4y1u7g5', aid: 676797109, title: '【深毒电影33】一期视频，看懂《重庆森林》的视觉美观有多出色！', author: '艺术说明书', play: 41598, duration: '39:20', pic: 'https://i2.hdslb.com/bfs/archive/9ed1b7a8f90044103e93a09e5fb401074a6e30ca.jpg' },
    { bvid: 'BV1T4411P7Jc', aid: 55359824, title: '细读经典 73：王家卫的《重庆森林》到底讲了个什么故事？', author: '电影最TOP', play: 2095863, duration: '20:41', pic: 'https://i1.hdslb.com/bfs/archive/2c58cb383a93ba94c0c153c3bba2b78ffa2cbad2.jpg' },
  ],
  '低俗小说': [
    { bvid: 'BV1nY4y187p7', aid: 640985886, title: '万字拆解《低俗小说》：扭扭舞来源《蝙蝠侠》？84个魔鬼细节全解读！', author: '迷影至下Filmlast', play: 1323725, duration: '37:43', pic: 'https://i1.hdslb.com/bfs/archive/9186326bf0e88c603619b6cc6689bd1e7a03c8ab.jpg' },
    { bvid: 'BV1VXNi63ENr', aid: 116923723417981, title: '【摸鱼】《低俗小说》，经典值得重刷，伟大必须多言！', author: '摸鱼观影记', play: 112005, duration: '80:55', pic: 'https://i2.hdslb.com/bfs/archive/63991cd5e7eb98fe70d673db4073c9d4f52ef1c6.jpg' },
  ],
  '搏击俱乐部': [
    { bvid: 'BV1GY4y1E7ZJ', aid: 643533432, title: '搏击俱乐部|全网最详细拉片解读（一）', author: '散焦Defocus', play: 63288, duration: '15:44', pic: 'https://i1.hdslb.com/bfs/archive/5822ee7b337c4fdc16cb0436932082910ef8c3ea.jpg' },
    { bvid: 'BV1sC4y1U7hr', aid: 790707063, title: '86万人打出9.0分！24年前的邪典神作！万字拆解《搏击俱乐部》', author: '迷影至下Filmlast', play: 1306791, duration: '87:21', pic: 'https://i0.hdslb.com/bfs/archive/d16e24a7f5257fecce41126ea04203dfd00ed0a5.jpg' },
  ],
  '疯狂动物城': [
    { bvid: 'BV1Ju7pz4Egp', aid: 114597025549437, title: '要像导演那样创作分镜，就要先以导演思维解析镜头、剪辑和声音 ——《疯狂动物城》视听语言真·拉片', author: '猫巴士带你飞', play: 242711, duration: '7:31', pic: 'https://i1.hdslb.com/bfs/archive/2c0a31b319418d2f41f1ff23da08fb65f78a0c44.jpg' },
    { bvid: 'BV1NHyKBBEXB', aid: 115583190302884, title: '9年之后重返动物城！2w字精解世界转向前的成人童话！', author: '王楚文儿', play: 5825017, duration: '58:12', pic: 'https://i1.hdslb.com/bfs/archive/2121093b4f5483e023e36a15bcd71b5303c3d77a.jpg' },
  ],
  '寻梦环游记': [
    { bvid: 'BV11eWvzJEkG', aid: 115382937458517, title: '【万字拉片】只有动画能做到？全方位起底《寻梦环游记》的创作必杀技！看米格如何质疑“家族神话”？P1', author: '呼呼炖汤', play: 238675, duration: '33:1', pic: 'https://i2.hdslb.com/bfs/archive/eb8797d70beaf3ef83b130e4e704c76ab83333bf.jpg' },
    { bvid: 'BV1JNJgzbEGA', aid: 114526863296204, title: '死亡与被遗忘，哪个更可怕？《寻梦环游记》细节与隐喻万字解读', author: 'M的蒙太奇笔记', play: 488059, duration: '57:32', pic: 'https://i1.hdslb.com/bfs/archive/c96cb97faf9b3792bf9cdd7bf337de43fa5e341b.jpg' },
  ],
  '机器人总动员': [
    { bvid: 'BV1XQnYzEE1r', aid: 115268147745511, title: '好于99%动画片！机器人之间的动人爱情，万字拆解皮克斯神作《机器人总动员》', author: '迷影至下Filmlast', play: 619668, duration: '68:56', pic: 'https://i2.hdslb.com/bfs/archive/0771cb67130b4b23fa361bf9c33141a5b9176bb0.jpg' },
    { bvid: 'BV18uL86kEmC', aid: 116611600090841, title: '开头就是结局！隐藏的细节才是全片的真相，万字细嗦《机器人总动员》', author: '不善言辞的秃秃', play: 994575, duration: '43:26', pic: 'https://i1.hdslb.com/bfs/archive/8c93006753008e0e04825cb90d86ed44f9ac5852.jpg' },
  ],
  '绿皮书': [
    { bvid: 'BV1G1FHzwEs9', aid: 116028491174239, title: '历时2个月制作,全网最细解读【绿皮书】4小时合集畅享版', author: '_风过大泽', play: 359412, duration: '243:0', pic: 'https://i0.hdslb.com/bfs/archive/1bc253e180d7d585219f555a6ed8127ecbd40a75.jpg' },
    { bvid: 'BV1mY411p7GB', aid: 252237086, title: '《绿皮书》镜头语言拉片分析', author: '敏Minnnz', play: 28860, duration: '16:32', pic: 'https://i2.hdslb.com/bfs/archive/d2878dac35f9cfdbb280bebbf66964b752731cf2.jpg' },
  ],
  '触不可及': [
    { bvid: 'BV1ZxXDYkEN8', aid: 114086075502764, title: '豆瓣排名22！9.3分治愈神作!感动千万人的【触不可及】万字拉片深度拆解①', author: '_风过大泽', play: 300746, duration: '26:25', pic: 'https://i2.hdslb.com/bfs/archive/843721e46dc770a79c06a0a29c8f4e4504596b3a.jpg' },
    { bvid: 'BV1pN411i7L7', aid: 490708620, title: '高位截瘫的亿万富豪，竟雇了一位刚出狱的黑人混混做护工，高分经典《触不可及》', author: '顾我电影', play: 17160095, duration: '25:0', pic: 'https://i2.hdslb.com/bfs/archive/7587f9c8eee806d78a3efb6b1345ecbb9112abe4.jpg' },
  ],
  '杀人回忆': [
    { bvid: 'BV17t4y1R7zZ', aid: 623680075, title: '【AB电影馆】《杀人回忆》完整拉片补档', author: 'AB电影馆', play: 72928, duration: '92:10', pic: 'https://i2.hdslb.com/bfs/archive/751691b46f51718895e0dcc6d0574af9cb3bcd05.jpg' },
    { bvid: 'BV19HcKzxEiH', aid: 116039245434960, title: '爆肝50000字！揭秘《杀人回忆》隐藏结局，所有的线索都是错误丨超细万字拉片', author: '菲林的解码日记', play: 84029, duration: '141:0', pic: 'https://i2.hdslb.com/bfs/archive/91da4b58d578be832ac8d5fbf8055ad854c2340c.jpg' },
  ],
  '七宗罪': [
    { bvid: 'BV1Pz4y1r7xj', aid: 585672849, title: '拉片《七宗罪》惊悚的法则①，是什么让你的感官如此颤栗！黑暗氛围感的营造。', author: '_风过大泽', play: 98935, duration: '7:55', pic: 'https://i1.hdslb.com/bfs/archive/a967a832d7f02441c6ee6660371f7d635c09888f.jpg' },
    { bvid: 'BV1nz4y1t7F9', aid: 573747239, title: '9000字，细读《七宗罪》，变态杀人案 反转结局 哲学思考，犯罪悬疑片标杆之作！', author: '太和的房间', play: 2505659, duration: '42:40', pic: 'https://i0.hdslb.com/bfs/archive/210b600aa42ceb3c9232ef1f3d2d8257c8663560.jpg' },
  ],
  '沉默的羔羊': [
    { bvid: 'BV17S411N7wD', aid: 1905721866, title: '耗时两月，7万字，犯罪惊悚神作《沉默的羔羊》，极致深度解读！', author: '酷不离开', play: 1066985, duration: '171:50', pic: 'https://i0.hdslb.com/bfs/archive/47bf1e82b8ab403aabc6b286bda02289310be9b7.jpg' },
    { bvid: 'BV1pc8gztESL', aid: 114925758383380, title: '每分钟都是经典！揭穿《沉默的羔羊》人性最暗寓言！万字细嗦《沉默的羔羊》', author: '不善言辞的秃秃', play: 1092100, duration: '78:22', pic: 'https://i1.hdslb.com/bfs/archive/044522b2aaf6fcbe76cf79cb32c2501ca8abf85e.jpg' },
  ],
  '2001太空漫游': [
    { bvid: 'BV1js411E7gw', aid: 27128077, title: '细读经典 51：史上最伟大的科幻电影《2001太空漫游》全解析', author: '电影最TOP', play: 2257892, duration: '25:10', pic: 'https://i2.hdslb.com/bfs/archive/fce936c314b5606d3a5ef504bdd51bb9c41b2430.jpg' },
    { bvid: 'BV1go4y177hF', aid: 399799415, title: '太空科幻电影的鼻祖！公认影史最伟大的科幻电影，爆肝7W字，全面深度解析《2001太空漫游》', author: 'Z阁电影a', play: 19811, duration: '66:18', pic: 'https://i1.hdslb.com/bfs/archive/738b518ba7dc96c225994e44e84f84528f8cbc0a.jpg' },
  ],
  '闪灵': [
    { bvid: 'BV1w34beVECG', aid: 113129371539659, title: '好于99%恐怖片！名场面无数！当之无愧的影史最佳恐怖电影，2万字拆解《闪灵》', author: '迷影至下Filmlast', play: 1678545, duration: '93:59', pic: 'https://i0.hdslb.com/bfs/archive/46f2d45ea1d482c5f8633d4cb58281b87cc3e976.jpg' },
    { bvid: 'BV1Qs6YB1E4t', aid: 115982169276796, title: '40年前的隐藏细节！30000字极致拉片《闪灵》视听解析，一口气看过瘾！', author: '不善言辞的秃秃', play: 1073673, duration: '112:58', pic: 'https://i0.hdslb.com/bfs/archive/0adf5fffdc3ed7a206fc7c30dc0b98b2f0ce715b.jpg' },
  ],
  '发条橙': [
    { bvid: 'BV1CKK8zpEJk', aid: 114732048719636, title: '【周周怪】未成年暴力巅峰，邪恶的15岁《发条橙》与被遗忘的21章原著', author: '周周怪与哈基米', play: 1060668, duration: '32:5', pic: 'https://i0.hdslb.com/bfs/archive/5f523a7fdde14992b26be9bcd1b76faba60d31e3.jpg' },
    { bvid: 'BV1WD1ezKETM', aid: 117710373586593, title: '为什么老实人怎么选，都是错！美剧《冰血暴》101：鳄鱼的困境', author: '电影广角镜', play: 37496, duration: '25:41', pic: 'https://i0.hdslb.com/bfs/archive/362e6915a99796f9857b6903889cc9f5d6901290.jpg' },
  ],
  '泰坦尼克号': [
    { bvid: 'BV1TJFseTEwQ', aid: 113904864727985, title: '时代记忆！10万字拉片拆解【泰坦尼克号】7小时合集畅享版！', author: '_风过大泽', play: 1153875, duration: '440:42', pic: 'https://i0.hdslb.com/bfs/archive/3ae609bfc328bca2b1ab3e65628a96cdfef795c6.jpg' },
    { bvid: 'BV1rhhJzQEda', aid: 114952316721616, title: '【合集】《泰坦尼克号》逐帧解读，5小时看懂这部神作，重温灾难之中的旷世之恋', author: 'Aria23号机', play: 137889, duration: '320:14', pic: 'https://i1.hdslb.com/bfs/archive/11cd3d17f81823fc45f7562bd755e860a0bd78eb.jpg' },
  ],
  '飞屋环游记': [
    { bvid: 'BV1mAK865Eeg', aid: 116956774601127, title: '用10分钟讲完一生爱情，再用80分钟教会你放手。9.1分治愈神作《飞屋环游记》', author: '培根悖论唠唠嗑', play: 764820, duration: '48:5', pic: 'https://i1.hdslb.com/bfs/archive/93debfa9ca851aaf34c11a10f8bdd25002336cfa.jpg' },
    { bvid: 'BV1gMDCBeEST', aid: 116385376110124, title: '最感人的爱情，其实最自私 符号盛宴 隐藏细节 《飞屋环游记》深度解析P1', author: 'M的蒙太奇笔记', play: 338379, duration: '36:34', pic: 'https://i0.hdslb.com/bfs/archive/9f81d50d221f28148d1dfa98bda62344a3623edc.jpg' },
  ],
  '一一': [
    { bvid: 'BV16a7H6kEgn', aid: 116821785184471, title: '《一一》拉片精讲，深度复盘杨德昌的创作思路（杨德昌专题第一期）', author: '周末电影客厅', play: 23517, duration: '12:38', pic: 'https://i1.hdslb.com/bfs/archive/122b773a4f02e93bf56cb8663c361e07a795581b.jpg' },
    { bvid: 'BV1XR7tzcEcJ', aid: 114616873061578, title: '1万3千字，65分钟，杨德昌戛纳获奖作品《一一》全网最深解读', author: '宜居胡同', play: 136474, duration: '64:17', pic: 'https://i2.hdslb.com/bfs/archive/fc68be5c884eb44f4590b4d84708e811a7186783.jpg' },
  ],
  '鬼子来了': [
    { bvid: 'BV1i3DrY5EuQ', aid: 113452903370131, title: '什么是讲究？姜文抗日神作《鬼子来了》全面解析第一期', author: '前进四放映室', play: 3294071, duration: '34:45', pic: 'https://i0.hdslb.com/bfs/archive/f835512501bfeadbd88ae1ec0e1823fd6b8f2376.jpg' },
    { bvid: 'BV1kGYWzME5Y', aid: 115047510641323, title: '《鬼子来了》的细节与暗线！故事发生在哪？为何有军舰？P1', author: '食影双修', play: 1018232, duration: '24:37', pic: 'https://i2.hdslb.com/bfs/archive/d8f296f0f5d780112d0f1c8a2db8bc8542ba14c8.jpg' },
  ],
  '喜剧之王': [
    { bvid: 'BV14DADeQEba', aid: 114053007545860, title: '喜剧之王》不工作你养我呀！', author: '猫咪老鼠大王', play: 400564, duration: '132:8', pic: 'https://i1.hdslb.com/bfs/archive/ea32c2a16b7493882fcd17704f9fe69ccb91b624.jpg' },
    { bvid: 'BV1wN411o7dJ', aid: 501355428, title: '努力! 奋斗！我养你啊！ 电影《喜剧之王》完整拉片解读1小时40分钟 【博然拉片解析】', author: '博然拾影', play: 541644, duration: '151:2', pic: 'https://i2.hdslb.com/bfs/archive/06c0bf5e41e7ceeeb8afd2fd64d84a4e0caff81c.jpg' },
  ],
  '小偷家族': [
    { bvid: 'BV1nN4y1S7n9', aid: 876051303, title: '是枝裕和最高杰作《小偷家族》：每一次看，我都泣不成声', author: '切片计划', play: 646574, duration: '32:39', pic: 'https://i2.hdslb.com/bfs/archive/4c751b50e6180d6154aadefd16f3ed3756ce853a.jpg' },
    { bvid: 'BV1dk4y1A7EA', aid: 745742284, title: '是什么导致了他们一家子都是小偷？【硬核拉片】是枝裕和的《小偷家族》，挖掘镜头下的亿点细节，第一期', author: '卢卡斯很方', play: 96506, duration: '18:29', pic: 'https://i0.hdslb.com/bfs/archive/de33103d22d05ac7f0fc95c0b51a22c0bab54be9.jpg' },
  ],
  '熔炉': [
    { bvid: 'BV1Lu4y1H7Dp', aid: 919667295, title: '「多年以后，你被世界改变了吗」百万人高分9.4《熔炉》改变一个国家法律的电影', author: '立羽澄', play: 347019, duration: '50:43', pic: 'https://i2.hdslb.com/bfs/archive/acbc49cd0ce74bc781949e0ba268014587734099.jpg' },
    { bvid: 'BV1TxTTzNEca', aid: 114635193845014, title: '《熔炉》超清无删减完整版', author: '小柒爱看剧丶', play: 259057, duration: '200:5', pic: 'https://i0.hdslb.com/bfs/archive/17180027d09785689c0c4eab3143e04a1fc79008.jpg' },
  ],
}

// 按片名查拉片视频（精确匹配 + 包含匹配）
export function getFilmClips(title) {
  if (!title) return []
  const t = String(title).trim()
  if (FILM_CLIPS[t]) return FILM_CLIPS[t]
  const hit = Object.keys(FILM_CLIPS).find((k) => t.indexOf(k) >= 0 || k.indexOf(t) >= 0)
  return hit ? FILM_CLIPS[hit] : []
}
