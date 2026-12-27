<script setup>
import { withBase } from 'vitepress'
import { compose, profiles, roleName } from '../../../lib/roster.mjs'
import { actionText, kitFor } from '../../../lib/kits.mjs'
import characters from '../../../data/characters.json'
import debuts from '../../../data/character-releases.json'
import CharacterAvatar from './components/CharacterAvatar.vue'

const props = defineProps({ slug:{type:String,required:true} })
const info = characters.find(c => c.slug === props.slug)
const p = profiles.find(p => p.id === props.slug)
const kit = kitFor(p.character)
const debut = debuts.find(batch => batch.ids.includes(p.id))
const ids = [p.id,...info.partners]
const team = compose(ids.map(id => profiles.find(row => row.id === id)))
const href = withBase('/strategies/builder.html?team=' + ids.join(','))

function axis(moves) {
  let q = 0
  const many = moves.some(m => m.action === 'follow_q')
  return moves.map((move,index) => {
    const key = many && ['q','follow_q'].includes(move.action) ? 'Q' + ++q : actionText(move)
    const timing = []
    if (move.minimum && move.timeout) {
      timing.push((move.from_e ? '距首次 E ' : '距上一步 ') + move.minimum + '–' + move.timeout + ' 秒')
    } else if (move.minimum) {
      timing.push((move.action === 'a' ? '持续至少 ' : '间隔至少 ') + move.minimum + ' 秒')
    } else if (move.timeout) timing.push('最多等 ' + move.timeout + ' 秒')
    if (move.q_max) timing.push('首段 Q 后 ' + (move.q_min ? move.q_min + '–' : '') + move.q_max + ' 秒' + (move.q_min ? '' : '内'))
    if (move.protect) timing.push('保护 ' + move.protect + ' 秒')
    if (move.stance) timing.push('保留形态 ' + move.stance + ' 秒')
    const priority = move.from_e || move.action === 'follow_q' ? 3
      : move.minimum && move.action !== 'a' ? 2 : move.protect || move.stance ? 1 : 0
    return { key, index, priority, required:move.required, label:move.label, timing:timing.join(' · ') }
  })
}
const moves = axis(kit.moves)
const subMoves = kit.sub_moves ? axis(kit.sub_moves) : []
const summary = moves.filter((m,i) => m.priority && moves.findIndex(step => step.timing === m.timing) === i)
  .sort((a,b) => b.priority-a.priority).slice(0,3).sort((a,b) => a.index-b.index)
</script>

<template>
  <section class="profile-header surface" :data-element="p.element">
    <CharacterAvatar :profile="p"/>
    <div>
      <strong>{{ roleName[p.role] }} · {{ p.element }}属性 · {{ p.rarity }} 级</strong>
      <small>国服 {{ debut.version }} · {{ debut.date }} 首发</small>
    </div>
    <a :href="withBase('/strategies/builder.html#'+p.id)">加入模拟器 →</a>
  </section>
  <section class="axis">
    <h2>0+1 自动连招</h2>
    <p>{{ info.detail }}</p>
    <div v-for="(steps,i) of [moves,subMoves].filter(a => a.length)" :key="i" class="combo">
      <strong v-if="subMoves.length">{{ i ? '副输出' : '主输出' }}</strong>
      <span v-for="(step,index) of steps" :key="index">
        <i v-if="index" aria-hidden="true">→</i><kbd>{{ step.key }}</kbd>
      </span>
    </div>
    <small>A 普攻　Z 长按普攻　E 变轨　Q 终结　·　冷却中不发技能</small>
    <div v-if="summary.length" class="windows">
      <div v-for="step of summary" :key="step.index"><b>{{ step.key }} · 第 {{ step.index+1 }} 步</b>{{ step.timing }}</div>
    </div>
    <p class="note">{{ info.check }}</p>
    <details>
      <summary>逐步查看按键与间隔</summary>
      <ol>
        <li v-for="(step,i) of moves" :key="i"><b>{{ step.key }}</b>　{{ step.label }}
          <small v-if="step.timing">{{ step.timing }}{{ step.required ? ' · 超时中止本轮' : '' }}</small>
        </li>
      </ol>
      <small>0+1 指零觉醒、一张专武。窗口从发键开始计时，允许穿插普攻。保护期会暂缓换人，紧急闪避和救援仍优先。连招需要支持分段出招的助手，旧版沿用基础策略。</small>
    </details>
  </section>
  <section class="partners">
    <h2>配队与环合</h2>
    <p class="party">
      <span v-for="(member,i) in team.timeline" :key="member.id">
        <i v-if="i" aria-hidden="true">→</i>
        <b v-if="member.id === p.id">{{ member.character }}</b>
        <a v-else :href="withBase('/' + member.guide_path)">{{ member.character }}</a>
      </span>
    </p>
    <small>可触发 {{ team.reactions.map(r => r.name).join('、') }}。按实际在队角色排轴，缺位自动跳过。</small>
    <a :href="href">在模拟器查看这支队伍 →</a>
  </section>
</template>

<style scoped>
.profile-header{--avatar-size:66px;display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:16px 20px;margin-top:20px}
small{display:block;color:var(--vp-c-text-2);font-size:13px;line-height:1.8}
.profile-header a{margin-left:auto;font-size:14px}
.axis h2,.partners h2{font-size:21px;line-height:1.5;padding:0;border:0;margin:26px 0 10px}
.axis p,.partners p{margin:10px 0;line-height:1.8}
.combo,.party,.combo span,.party span{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.combo{padding:14px 16px;background:var(--tint);border-radius:12px;margin-bottom:8px}
.combo strong,.windows,details,.partners{font-size:14px}
.combo strong{min-width:3em;margin-right:4px}
i{font-style:normal;color:var(--vp-c-text-3)}
.combo kbd{display:inline-block;font:650 14px/1.5 var(--vp-font-family-mono);color:var(--vp-c-brand-1);background:var(--paper);border:1px solid var(--vp-c-divider);padding:3px 9px;border-radius:7px;box-shadow:0 1px var(--vp-c-divider)}
.windows{display:grid;gap:4px;color:var(--vp-c-text-2);margin-top:16px}
.windows b{margin-right:12px;font-weight:600;color:var(--vp-c-text-1)}
.note{font-size:14px}summary{cursor:pointer;color:var(--vp-c-brand-1);font-weight:550}
details{border-bottom:1px solid var(--vp-c-divider);padding:4px 0 16px}
details li{padding-left:4px}details li b{color:var(--vp-c-brand-1)}
.partners>a{display:inline-block;margin-top:10px}
@media(max-width:560px){
  .profile-header{--avatar-size:58px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 14px;padding:14px;font-size:14px}
  .profile-header .character-avatar{grid-row:span 2}
  .profile-header a{margin:0;justify-self:start}
  .profile-header small,.axis>small{font-size:12px}
  .combo,.combo span,.party,.party span{gap:5px}
  .combo{padding:12px}.combo kbd{padding:3px 7px;font-size:13px}
  .windows{gap:8px;font-size:13px}
}
</style>
