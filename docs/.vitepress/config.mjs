import { defineConfig } from 'vitepress'
import { readFileSync } from 'node:fs'
import { siteBase } from '../../lib/base.mjs'
const read = name => JSON.parse(readFileSync(new URL('../../data/' + name + '.json',import.meta.url)))
const release = read('release'), characters = read('characters'), codes = read('codes')
const { mirrors } = JSON.parse(readFileSync(new URL('../public/downloads/updater/mirrors.json', import.meta.url)))
// The desktop preview failed TLS checks on ghfast.top. Leave the script updater feed intact.
const desktopMirrors = mirrors.filter(prefix => prefix !== 'https://ghfast.top/')
const base = siteBase()
const link = (text,link) => ({text,link})
const guides = [
  { text:'开始使用', items:[
    link('选择安装方式','/guide/'), link('桌面应用下载与安装','/guide/desktop'),
    link('Docker 与 NAS','/guide/docker'), link('首次登录与运行','/guide/login')
  ]},
  { text:'设置助手', items:[
    link('安排每周计划','/guide/week'),link('日常模块怎么选','/guide/modules'),
    link('清体力与周本','/guide/stamina'),link('运行结果与诊断台','/guide/logs'),
    link('常见问题','/guide/faq')
  ]},
  { text:'队伍与档案',items:[link('角色策略库','/strategies/'),link('四人配队模拟器','/strategies/builder'),link('在线同步与备份','/strategies/settings'),link('兑换码','/codes/')] }
]
const strategies = [
  {text:'角色策略',items:[link('角色策略库','/strategies/'),link('四人配队模拟器','/strategies/builder'),link('在线同步与备份','/strategies/settings')]},
  ...read('synergies').element_ring.map(element => ({text:element+'属性',collapsed:true,
    items:characters.filter(c => c.element===element).map(c=>link(c.name,'/strategies/'+c.slug))})),
  {text:'相关指南',items:[link('安排每周计划','/guide/week'),link('清体力与周本','/guide/stamina')]}
]
export default defineConfig({
  base,
  vite:{define:{__PACKAGED_AT__:String(Date.now()), __DESKTOP_MIRRORS__:JSON.stringify(desktopMirrors)}},
  lang:'zh-CN',
  title:'Cloud NTE',
  description:'云异环助手安装与使用指南。个人电脑用桌面应用，NAS 用 Docker。扫码登录，套用日常预设，定时收菜、清体力和打周本。',
  head:[
    ['link',{rel:'icon',href:base + 'mark.svg',type:'image/svg+xml'}],
    ['meta',{name:'theme-color',content:'#344ccf'}],
    ['meta',{name:'referrer',content:'no-referrer'}]
  ],
  cleanUrls:false,
  outDir:'../dist/' + (base === '/' ? 'nas' : 'pages'),
  markdown:{ image:{lazyLoading:true} },
  themeConfig:{
    logo:'/mark.svg',
    nav:[link('首页','/'),link('下载与指南','/guide/'),link('配队与策略','/strategies/'),link('常见问题','/guide/faq'),link('兑换码','/codes/')],
    sidebar:{'/guide/':guides,'/strategies/':strategies},
    socialLinks:[{icon:'github',link:release.repo,ariaLabel:'助手源码'}],
    outline:{level:[2,3],label:'本页目录'}, docFooter:{prev:'上一篇',next:'下一篇'},
    darkModeSwitchLabel:'外观',lightModeSwitchTitle:'切换至浅色',darkModeSwitchTitle:'切换至深色',
    sidebarMenuLabel:'目录',returnToTopLabel:'返回顶部',skipToContentLabel:'跳到正文',
    notFound:{title:'没有找到这一页',quote:'请检查地址，或使用顶部搜索查找文档。',linkText:'返回首页',linkLabel:'返回首页'},
    footer:{message:'Cloud NTE · 社区维护的非官方使用指南',copyright:'资料更新于 ' + release.date + '　·　桌面版以发布页附件为准'},
    search:{
      provider:'local',
      options:{
        disableQueryPersistence:true,
        translations:{
          button:{buttonText:'搜索文档',buttonAriaLabel:'搜索文档'},
          modal:{displayDetails:'显示详情',resetButtonTitle:'清空搜索',backButtonTitle:'关闭',noResultsText:'未找到相关内容',
            footer:{selectText:'选择',navigateText:'切换',closeText:'关闭'}}
        },
        miniSearch:{
          options:{tokenize: text => text.match(/[a-z0-9]+|[\u3400-\u9fff]/gi) || []},
          searchOptions:{combineWith:'AND',fuzzy:false,prefix:true},
          _splitIntoSections(file){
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
