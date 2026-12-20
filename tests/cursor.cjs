const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
for(const path of ['App.vue','main.js','assets/css/style.css','views/Home.vue']) {
  const source=readFileSync(resolve(__dirname,'../B1gchangBlog-Frontend/src',path),'utf8')
  assert.doesNotMatch(source,/FairyDustCursor|LoadingSpinner|cursor:\s*none|initSmoothScroll|cyber-flow-overlay/)
}
console.log('PASS: native scrolling and cursor, no loading overlay.')
