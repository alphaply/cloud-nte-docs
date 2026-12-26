<script setup>
// Fixed geometry keeps SSR, hydration and the reduced-motion poster identical.
const particles = Array.from({ length: 26 }, (_, i) => ({
  left: `${(23 + 43 * i) % 100}%`, top: `${(17 + 13 * i) % 87}%`,
  animationDelay: `${-i * .71}s`, animationDuration: `${6 + i % 5}s`
}))
</script>

<template>
  <div class="ambient" aria-hidden="true">
    <svg class="city" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice" fill="none">
      <defs>
        <linearGradient id="horizon" x2="0" y2="1"><stop stop-color="#7484eb"/><stop offset="1" stop-color="#243894"/></linearGradient>
        <pattern id="windows" width="11" height="16" patternUnits="userSpaceOnUse"><path d="M1 4h4m-4 5h2" stroke="#ffecca" stroke-width="1.5"/></pattern>
        <path id="roofs" d="M0 400V330h123v-30h43v31h234v-18h140v-55h35v32h20v-66h39v-24h13v-22h5v22h12v96h25v-49h52v-42h30v39h28v-82l18-16v-36h3v35l20 9v122h54v-71h29v44h24v-32h41v-66h27v37h30v-80h13V90h3v31h19v173h25v-53h42v-48h53v207Z"/>
      </defs>
      <use href="#roofs" transform="translate(110 54) scale(.84)" fill="#bdc4fc" opacity=".5"/>
      <use href="#roofs" fill="url(#horizon)" opacity=".58"/>
      <use href="#roofs" fill="url(#windows)" opacity=".6"/>
      <path d="M0 400V355l563-42 245 45 392-115v157" fill="#263985" opacity=".46"/>
      <path d="M488 402Q821 286 1205 329M555 399Q881 289 1205 337" stroke="#ffddb0" stroke-width="2"/>
      <path d="M540 404Q832 291 1205 333" stroke="#fff" stroke-dasharray="18 40" opacity=".9"/>
    </svg>
    <svg class="orbit" viewBox="0 0 480 420" fill="none" stroke="currentColor">
      <g transform="translate(240 195)">
        <circle r="164" opacity=".4" stroke-dasharray="1 7" stroke-width="6"/>
        <circle r="143" opacity=".45"/><circle r="106" opacity=".45"/>
        <g class="spin"><circle r="133" stroke-width="2" stroke-dasharray="200 25 31 56"/>
          <circle cy="-133" r="6" fill="#ffe2ac"/><circle cy="133" r="4" fill="currentColor"/>
        </g>
        <g transform="rotate(-28)">
          <ellipse rx="226" ry="63" stroke-width="2.6"/>
          <ellipse rx="209" ry="85" opacity=".6"/>
          <circle cx="-209" r="6" fill="#b3fff8"/><circle cx="226" r="8" fill="#ffc484"/>
        </g>
        <g class="inner"><circle r="83" stroke-dasharray="3 12 41 9" stroke-width="3"/>
          <path v-for="n in 6" :key="n" :transform="`rotate(${n*60})`" d="M-4 -114L0 -124 4 -114 0 -104Z" fill="currentColor"/>
        </g>
        <path d="M0-56Q4-4 48 0Q4 4 0 56Q-4 4-48 0Q-4-4 0-56Z" fill="currentColor"/>
      </g>
    </svg>
    <i v-for="(p,i) of particles" :key="i" :style="p"/>
  </div>
</template>

<style scoped>
.ambient,.ambient::after,.city{position:absolute;inset:0;width:100%;height:100%}
.ambient{pointer-events:none;z-index:-1;color:#fff;background:radial-gradient(ellipse at 80% 80%,#ffc5ab 0%,transparent 36%),radial-gradient(ellipse at 71% 21%,#7ce3fa 0%,transparent 37%),linear-gradient(125deg,#23357e,#555ed9 52%,#8973d8)}
.dark .ambient{background:radial-gradient(ellipse at 80% 74%,#9f6391,transparent 36%),radial-gradient(ellipse at 71% 20%,#296aa3,transparent 38%),linear-gradient(120deg,#101632,#1d2257 52%,#503d84)}
.ambient::after{content:'';background:linear-gradient(100deg,#141b52d9,#1e286590 39%,transparent 68%)}
.orbit{position:absolute;width:46%;top:48%;right:1%;transform:translateY(-50%);filter:drop-shadow(0 0 6px #c7f8ff)}
.spin,.inner{animation:revolve 40s linear infinite}.inner{animation-direction:reverse;animation-duration:28s}
i{position:absolute;width:4px;height:4px;border-radius:50%;background:white;box-shadow:0 0 10px 2px #ffe7c2;animation:drift linear infinite}
i:nth-child(3n){width:2px;height:2px}
@keyframes revolve{to{transform:rotate(360deg)}}
@keyframes drift{0%,100%{opacity:.1;transform:translate(0,0)}50%{opacity:.85;transform:translate(8px,-25px)}}
@media(max-width:680px){.orbit{top:16%;width:min(72%,270px);right:-4%}.ambient::after{background:linear-gradient(0deg,#141d54f5,#151f57ad 55%,transparent 89%)}.city{width:154%;left:-52%;bottom:14%;top:auto}}
</style>
