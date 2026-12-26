<template>
  <!-- Decorative, deterministic SVG. The plan remains ordinary selectable text. -->
  <div class="ambient" aria-hidden="true">
    <svg class="city" viewBox="0 0 1160 360" fill="none">
      <defs>
        <linearGradient id="dusk" x2="0" y2="1">
          <stop stop-color="white" offset=".28"/><stop stop-color="white" stop-opacity="0" offset="1"/>
        </linearGradient>
        <linearGradient id="mist">
          <stop stop-color="white" stop-opacity="0"/><stop stop-color="white" offset=".26"/>
          <stop stop-color="white" offset=".86"/><stop stop-color="white" stop-opacity="0" offset="1"/>
        </linearGradient>
        <mask id="sky-fade"><rect width="1160" height="360" fill="url(#dusk)"/></mask>
        <mask id="sky-edges"><rect width="1160" height="360" fill="url(#mist)"/></mask>
        <pattern id="windows" width="12" height="16" patternUnits="userSpaceOnUse">
          <path d="M2 4h2m-2 6h2" stroke="#e2ecff" stroke-width="1.6"/>
        </pattern>
        <path id="blocks" d="M0 360V268h79v-55h33v22h32V117l21-10 5-27 4 26 22 10v95h21v-36h21v-46l34 12v74h52v-89h21v-22h19v136h100v-40h131v-17h64v-57h22v92h34v-21h28v-79l41-19v77h14v-30h21V74l20-7 4-41 4 39 19 8v91h35v35h24v-77h24v-18h17v91h21v-40h20v-28h29v97h37v-35h29v94h91v77Z"/>
      </defs>
      <g mask="url(#sky-fade)"><g mask="url(#sky-edges)">
        <use href="#blocks" fill="currentColor" transform="translate(101,40) scale(.83)" opacity=".42"/>
        <use href="#blocks" fill="currentColor"/>
        <use href="#blocks" class="windows" fill="url(#windows)"/>
        <path d="M0 346v-65h122v-67h44v83h96v-33h51v-21h104v67h263v-72h79v-29h48v64h70v-60h85v25h53v-54h39v64h106v128Z" fill="currentColor" opacity=".72"/>
      </g></g>
    </svg>
    <svg class="tracks" viewBox="0 0 660 470" fill="none" stroke="currentColor">
      <circle cx="330" cy="235" r="220" stroke-dasharray="2 4" opacity=".46"/>
      <g transform="rotate(-23 330 235)">
        <ellipse cx="330" cy="235" rx="326" ry="119"/>
        <ellipse cx="330" cy="235" rx="339" ry="93" opacity=".54"/>
        <circle cx="4" cy="235" r="11" fill="#ffbf67" opacity=".15" stroke="none"/>
        <circle cx="4" cy="235" r="5" fill="#ffcb84" stroke="none"/>
        <circle cx="636" cy="194" r="3" fill="currentColor" stroke="none"/>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.ambient {
  position: absolute;
  inset: 0;
  z-index: -1;
  color: #8da5ea;
  pointer-events: none;
  --sky: #91bff270;
  --haze: #c0b3f548;
}
.dark .ambient {color: #8eaff7; --sky: #4c76cb92; --haze: #663a9b44}
.ambient::before {
  content: "";
  position: absolute;
  inset: -255px -530px -180px;
  background: radial-gradient(ellipse 52% 68% at 61% 45%, var(--sky), transparent 86%),
              radial-gradient(ellipse 41% 48% at 37% 66%, var(--haze), transparent 90%);
}
.city,.tracks { position: absolute; max-width: none; height: auto; left: 50% }
.city { width: clamp(1100px,81vw,1620px); bottom: -22%; transform: translateX(-44%); color: #adbde0; opacity: .47 }
.dark .city { color: #0d1938; opacity: .64 }
.windows { opacity: .24 }
.tracks { width: 145%; top: 50%; transform: translate(-50%,-50%); opacity: .88 }
@media(min-width:960px) and (max-width:1080px) {
  .tracks { width:130% }
}
@media(max-width: 959px) {
  .city { width: 840px; bottom: -15% }
  .tracks { width: 132% }
}
@media(max-width: 680px) {
  .ambient::before { inset: -450px -160px -32px; opacity: .67 }
  .city { width: 755px; bottom: 50%; transform: translateX(-49%); opacity: .25 }
  .dark .city { opacity: .42 }
  .tracks { display: none }
}
@media(forced-colors: active) { .ambient { display:none } }
</style>
