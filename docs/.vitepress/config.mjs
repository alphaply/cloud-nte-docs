import { defineConfig } from 'vitepress'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { desktopDownloads } from '../../lib/desktop.mjs'
import { siteBase } from '../../lib/base.mjs'
import { city, plans } from '../../lib/preset-planner.mjs'
const read = name => JSON.parse(readFileSync(new URL('../../data/' + name + '.json',import.meta.url)))
const release = read('release'), characters = read('characters'), codes = read('codes')
// Only the display order goes to the picker. Keep source URLs out of the
// client bundle and the original strategy order in the updater catalog.
const debuts = read('character-releases').sort((a,b) => b.date.localeCompare(a.date))
const byVersion = Map.groupBy(debuts, batch => batch.version)
const bySlug = new Map(characters.map(c => [c.slug, c]))
const { mirrors } = JSON.parse(readFileSync(new URL('../public/downloads/updater/mirrors.json', import.meta.url)))
const composePath = fileURLToPath(new URL('../public/downloads/compose.yaml', import.meta.url))

// Shiki trims the file ending. Keep the snippet's exact whitespace for VitePress's copy button.
function preserveComposeEnding(md) {
  const fence = md.renderer.rules.fence
  md.renderer.rules.fence = (tokens, index, ...args) => {
    const html = fence(tokens, index, ...args)
    const token = tokens[index]
    if (token.src?.[0] !== composePath) return html
    const ending = token.content.slice(token.content.trimEnd().length)
    return html.replace('</code>', ending + '</code>')
  }
}
const base = siteBase()
const mainSite = 'https://cloudnte.netlify.app/'
const pagesSite = 'https://alphaply.github.io/cloud-nte-docs/'
const onPages = base === new URL(pagesSite).pathname
const link = (text,link) => ({text,link})

// VitePress 1.6.4 leaves a queued animation frame and trailing scroll callback
// after VPDocAsideOutline unmounts. Recheck this guard when upgrading VitePress.
const outlineGuard = {
  name:'cloud-nte:detached-outline',
  enforce:'pre',
  transform(code, id) {
    if (!id.endsWith('/vitepress/dist/client/theme-default/composables/outline.js')) return
    const guard = 'if (!isAsideEnabled.value)'
    if (!code.includes(guard)) return this.warn('Recheck VitePress outline cleanup after upgrade')
    return code.replace(guard, 'if (!container.value || !marker.value || !isAsideEnabled.value)')
  }
}
const guides = [
  { text:'开始使用', items:[
    link('快速上手','/guide/'), link('桌面版下载与安装','/guide/desktop'),
    link('Docker 与 NAS','/guide/docker'), link('首次登录与运行','/guide/login')
  ]},
  { text:'设置助手', items:[
    link('日常方案与时长规划','/presets/'),link('安排每周计划','/guide/week'),link('日常模块怎么选','/guide/modules'),
    link('清体力与周本','/guide/stamina'),link('运行结果与诊断台','/guide/logs'),
    link('常见问题','/guide/faq'),link('问题反馈','/feedback/')
  ]},
  { text:'队伍与档案',items:[link('角色策略库','/strategies/'),link('配队模拟器','/strategies/builder'),link('在线同步与备份','/strategies/settings'),link('活动日历','/calendar/'),link('兑换码','/codes/')] }
]
const strategies = [
  {text:'角色策略',items:[link('角色策略库','/strategies/'),link('配队模拟器','/strategies/builder'),link('在线同步与备份','/strategies/settings'),link('0+1 建档规范','/strategies/authoring')]},
  ...[...byVersion].map(([version, batches], index) => ({
    text:'版本 ' + version, collapsed:index > 1,
    items:batches.flatMap(batch => batch.ids).map(id => link(bySlug.get(id).name, '/strategies/' + id))
  })),
  {text:'相关指南',items:[link('安排每周计划','/guide/week'),link('清体力与周本','/guide/stamina')]}
]
export default defineConfig({
  base,
  vite:{plugins:[outlineGuard],define:{
    __PACKAGED_AT__:String(Date.now()),
    __CHARACTER_ORDER__:JSON.stringify(debuts.flatMap(batch => batch.ids)),
    __DESKTOP_DOWNLOADS__:JSON.stringify(desktopDownloads(release.version, read('desktop'))),
    __DESKTOP_MIRRORS__:JSON.stringify(mirrors),
    __DESKTOP_PAGE__:JSON.stringify((onPages ? pagesSite : mainSite) + 'guide/desktop.html')
  }},
  lang:'zh-CN',
  title:'Cloud NTE',
  description:'用云异环助手在电脑或 NAS 上定时收菜、清体力、打周本。',
  head:[
    ['link',{rel:'icon',href:base + 'mark.svg',type:'image/svg+xml'}],
    ['meta',{name:'theme-color',content:'#344ccf'}],
    ['meta',{name:'referrer',content:'no-referrer'}]
  ],
  cleanUrls:false,
  outDir:'../dist/' + (base === '/' ? 'nas' : 'pages'),
  markdown:{ image:{lazyLoading:true}, codeCopyButtonTitle:'复制代码', config:preserveComposeEnding },
  themeConfig:{
    logo:'/mark.svg',
    siteTitle:'云异环助手',
    nav:[link('下载','/#download'),link('使用指南','/guide/'),link('日常方案','/presets/'),link('配队与策略','/strategies/'),link('活动日历','/calendar/'),link('兑换码','/codes/'),link('常见问题','/guide/faq')],
    sidebar:{'/guide/':guides,'/strategies/':strategies},
    socialLinks:[{icon:'github',link:release.repo,ariaLabel:'助手源码'}],
    outline:{level:[2,3],label:'本页目录'}, docFooter:{prev:'上一篇',next:'下一篇'},
    darkModeSwitchLabel:'外观',lightModeSwitchTitle:'切换至浅色',darkModeSwitchTitle:'切换至深色',
    sidebarMenuLabel:'目录',returnToTopLabel:'返回顶部',skipToContentLabel:'跳到正文',
    notFound:{title:'没有找到这一页',quote:'请检查地址，或使用顶部搜索查找文档。',linkText:'返回首页',linkLabel:'返回首页'},
    footer:{
      message:'非官方工具 · 进游戏会消耗国服云时长 · <a href="' + base + 'feedback/">问题反馈</a> · <a href="' + (onPages ? mainSite : pagesSite) + '">' + (onPages ? '主站' : '备用站') + '</a>'
    },
    search:{
      provider:'local',
      options:{
        disableQueryPersistence:true,
        translations:{
          button:{buttonText:'搜索文档',buttonAriaLabel:'搜索文档 ⌘ K 或 Ctrl K'},
          modal:{displayDetails:'显示详情',resetButtonTitle:'清空搜索',backButtonTitle:'关闭',noResultsText:'未找到相关内容',
            footer:{selectText:'选择',navigateText:'切换',closeText:'关闭'}}
        },
        miniSearch:{
          options:{tokenize: text => text.match(/[a-z0-9]+|[\u3400-\u9fff]/gi) || []},
          searchOptions:{combineWith:'AND',fuzzy:false,prefix:true},
          _splitIntoSections(file){
            if (file.replaceAll('\\','/').endsWith('/presets/index.md')) {
              const title = '日常方案与时长规划'
              return [
                { titles:[title], text:'免费时长 底仓 600 分钟 上限 720 每天 15 每周 105 零氪 PC NAS 7 天畅玩卡回血 98 元 28 天', anchor:'' },
                { titles:[title,'每日 100 活跃'], text:'登录游戏 一咖舍 方斯 累计消耗 180 点体力 预算 240 环石', anchor:'activity' },
                { titles:[title,'模块用时估算'], text:'周本 展柜 物流派遣 一咖舍 1-1 兜底 都市活力 呗果日常', anchor:'timings' },
                { titles:[title,'自动领取'], text:'畅玩卡 自动兑换 临期礼包', anchor:'cloud' },
                ...plans.map(p => ({ titles:[title,p.name], anchor:'plan-' + p.id,
                  text:'整周计划 每日兑换码 邮件 登录奖励 清体力 周常联赛 周日都市活力 一咖舍 1-1 兜底 ' + p.summary })),
                { titles:[title,city.name], text:'店长特供 自动配置挂机队并营业 轮数 时长上限', anchor:city.id }
              ]
            }
            if (file.replaceAll('\\','/').endsWith('/codes/index.md')) {
              return [{titles:['兑换码速查'],text:'兑换码 礼包码 兑换入口 领取奖励',
                anchor:''}, ...codes.map(c=>({titles:['兑换码', c.region+' · '+c.code],
                  text:[c.event,c.rewards,c.code,c.region].join(' '),anchor:c.region==='国服'?'cn-'+c.code:'global-'+c.code}))]
            }
          }
        }
      }
    }
  }
})
