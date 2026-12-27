export const projects = [
  { name:'BigChang', repo:'lcblog2', text:'用 Vue 和 Spring Boot 搭建的个人博客，支持 Markdown 写作和 OSS 图片上传。', tech:'Java · Vue', icon:'book' },
  { name:'道友，借个雷', repo:'jiegelei', text:'一款三分钟的网页小游戏。组合六种法诀，引雷斩妖。', tech:'Web 游戏', icon:'bolt' }
]

const play = repo => 'https://hust-changge.github.io/' + repo + '/'
export const gameCollection = play('game-collection')
export const games = [
  { name:'道友，借个雷', play:play('jiegelei'), text:'三分钟引雷斩妖，六种法诀自由合招。', tech:'网页版' },
  { name:'雾林余火', play:play('wulin-yuhuo'), text:'四季轮转的荒野生存，守住篝火熬过寒冬。', tech:'微信小游戏 · 网页版' },
  { name:'浣熊突围', play:play('raccoon-breakout'), text:'西部风生存射击，八波闯关外加无尽夜战。', tech:'微信小游戏 · 竖屏网页版' },
  { name:'这也能抓？！无尽星海', play:play('star-claw-endless'), text:'抓取玩法的肉鸽小游戏，附带无尽模式。', tech:'微信小游戏 · 网页版' },
  { name:'汽水飞车', play:play('soda-rush'), text:'单指操作的海岸竞速，三条赛道、六辆赛车和每日特调。', tech:'微信小游戏 · 网页版' },
  { name:'喵王别眨眼', play:play('miao-watch'), text:'单指调度三只猫，召唤锦鲤守住海港。', tech:'微信小游戏 · 网页版' },
  { name:'夜市牌局', play:play('night-market-cards'), text:'扑克构筑小游戏，16 件灵物、120 种组合、5 道首领关。', tech:'微信小游戏 · 网页版' }
]
