// 出封面 1200×900 和图标 500×500，存到 design/release/。环境变量同 join.sh。
const {chromium}=require(process.env.PLAYWRIGHT||'playwright'),path=require('path');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME});
for(const [n,to,w,h] of [['cover','cover.jpg',1200,900],['icon','icon.png',500,500]]){const p=await b.newPage({viewport:{width:w,height:h}});p.on('requestfailed',r=>console.log('没读到',r.url()));
await p.goto('file://'+path.join(__dirname,n+'.html'));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:path.join(__dirname,'../release',to),...(to.endsWith('jpg')?{type:'jpeg',quality:94}:{})})}
await b.close()})();
