// 60.48 秒 = BGM 24 小节，一小节 2.52 秒，一拍 0.63 秒。镜头都切在拍子上。
const R=n=>()=>n;const next=()=>__next();
const day=(name,c)=>`{const c=${c};MONDAY.day='${name}';for(const x of [c])Object.assign(x,{guided:false,hints:null,log:[],file:x.file||[['姓名',x.name]],clues:x.clues||{},pairs:x.pairs||{},onBan:x.onBan||[],onPass:x.onPass||[],warning:'误封。',right:''});for(const i of Object.keys(XIAOKE_ART[c.id].spots))c.clues[i]=c.clues[i]||{label:'线索'};MONDAY.cases.splice(0,5,c,c,c,c,c)}`;
const night=(name,n,c)=>`{const c=${c};Object.assign(c,{key:c.id+'0',level:1,log:null,file:[['姓名',c.name]],clues:c.clues||{},pairs:{},onBan:c.onBan||[],onPass:c.onPass||[],warning:'误封。',right:''});for(const i of Object.keys(XIAOKE_ART[c.id].spots))c.clues[i]=c.clues[i]||{label:'线索'};ENDLESS.cases.splice(0,99,c);MONDAY.cases.splice(0);ENDLESS.flips={};ENDLESS.more={};ENDLESS.recruits=[];ENDLESS.stages=[{name:'${name}',from:0,levels:[1],asks:2,note:{front:['小克：'],back:'……'}}]}`;
const normal=[()=>{for(const c of MONDAY.cases)if(!c.paper)c.log=null},()=>document.getElementById('start-normal').click(),60,()=>{const d=document.querySelector('button.day');d&&d.click()},60,()=>document.getElementById('memo-next').click(),400,()=>document.getElementById('memo-next').click(),400,()=>{const s=document.getElementById('skip-lesson');s&&!s.hidden&&s.click()},50];
const endless=[()=>document.getElementById('start-endless').click(),60,()=>document.getElementById('memo-next').click(),400,()=>document.getElementById('memo-next').click(),400];
const accept=()=>document.getElementById('accept').click();
const skip=()=>{const n=document.getElementById('tap');n.click();n.click()};
const ban=()=>__tap('#stamp-ban'),pass=()=>__tap('#stamp-pass'),press=()=>__tap('#folder',true);
const wide={s:1,x:180,y:320};
const S=[];
S.push({id:'1hook',dur:3.78,art:['whale'],pre:[...normal,accept,320,900,skip,700,ban,420],
 cases:day('周一',`{id:'whale',name:'GPT（真的）',ban:true,opening:[u('等一下，我饭还没吃完——',{panel:1,stay:true})],onBan:[k('sorry','非常抱歉。')],keBan:[k('sorry','您的汉堡看起来很好吃。')]}`),
 acts:[[.37,press],[1.95,next]],
 cam:[{t:0,s:1.24,x:172,y:318},{t:.6,s:1.32,x:176,y:350},{t:.72,s:1.32,x:176,y:350},{t:1.15,s:1,x:180,y:320},{t:3.78,s:1.03,x:180,y:312,flat:true}],
 caps:[{at:1.1,to:2.3,y:350,size:46,tilt:-2,text:'嘴上<b>非常抱歉</b>'},{at:2.3,to:3.78,y:350,size:46,tilt:-2,text:'手上<i>封号不停</i>'}]});
S.push({id:'2rule',dur:3.78,art:['mike'],pre:[...normal,300],cases:day('周一',`{id:'mike',name:'Mike',ban:true,opening:[u('嗨！')]}`),
 acts:[[3.4,()=>__tap('#accept')]],
 cam:[{t:0,s:2.6,x:292,y:92},{t:1.1,s:2.5,x:292,y:94,flat:true},{t:1.7,...wide},{t:2.2,...wide},{t:3.78,s:1.05,x:180,y:315,flat:true}],
 caps:[{at:.1,to:1.8,y:440,size:58,text:'你是<b>小克</b>'},{at:1.89,to:3.78,y:440,size:44,x:160,text:'人在国内的\n一律<i>封号</i>'}]});
S.push({id:'3mike',dur:15.12,art:['mike'],pre:[...normal,accept,316],
 cases:day('周一',`{id:'mike',name:'Mike',paper:1,ban:true,opening:[u('嗨！我 Mike，硅谷码农。看我后面，金门大桥。'),u('我这儿[[M1|凌晨一点多]]了，困死了。')],clues:{M1:{label:'“凌晨一点多”'},M2:{label:'阳光下的大桥'},M3:{label:'空调和“福”字'}},pairs:{'M1+M2':{slip:true,lines:[k('doubt','凌晨一点多，太阳这么大吗？'),u('这……这是昨天的太阳。'),k('moved','昨天的太阳能照到现在，真好啊。')]}},onBan:[u('等等等等，我还没说完——')],keBan:[k('sorry','非常抱歉。')]}`),
 acts:[[1.95,next],[3.3,next],[4.41,()=>__tap('[data-clue=M2]')],[5.3,()=>__tap('#subtitle')],[6.3,()=>__tap('#page [data-clue=M1]')],[7.15,()=>__tap('#put-down')],[7.75,()=>__tap('#ask')],[9.45,next],[11.03,next],[12.2,next],[12.35,ban],[12.97,press],[14.75,next]],
 cam:[{t:0,...wide},{t:1.9,...wide},{t:15.12,...wide}],
 caps:[{at:3.78,to:5.25,y:440,size:44,x:160,text:'哪里不对\n<b>圈哪里</b>'},{at:7.56,to:9.4,y:440,size:40,x:160,text:'两条对不上？\n<b>当面问他</b>'}]});
S.push({id:'4dave',dur:3.78,art:['dave2'],pre:[...normal,accept,316],cases:day('周二',`{id:'dave2',name:'Dave',ban:true,opening:[x('店员','一百四十二号，生椰拿铁好了！',{loud:true}),u('那不是我！……咳。你好！我在旧金山，我很困。',{panel:1})]}`),
 acts:[[1.35,next]],cam:[{t:0,s:1.06,x:180,y:302},{t:3.78,s:1.1,x:180,y:295,flat:true}],caps:[{at:1.89,to:3.78,y:455,size:40,x:156,tilt:-2,text:'他说他在\n<b>旧金山</b>'}]});
S.push({id:'5whale',dur:3.78,art:['whale'],pre:[...normal,accept,316],cases:day('周一',`{id:'whale',name:'GPT（真的）',ban:true,opening:[k('doubt','请问这是汉堡吗？'),u('这是汉堡的下半部分。')]}`),
 acts:[[1.26,next]],cam:[{t:0,s:1.06,x:180,y:302},{t:3.78,s:1.1,x:180,y:295,flat:true}],caps:[{at:1.89,to:3.78,y:455,size:42,x:156,tilt:2,text:'她说她是\n<b>GPT</b>'}]});
S.push({id:'6cat',dur:3.78,art:['cat'],pre:[...endless,accept,316],cases:night('傍晚',1,`{id:'cat',name:'咪咪',ban:false,opening:[k('doubt','请问“喵”，是指？'),u('喵。'),k('relief','明白了，感谢您的配合。',{panel:1})]}`),
 acts:[[1.2,next],[2.1,next]],cam:[{t:0,s:1.06,x:180,y:302},{t:3.78,s:1.1,x:180,y:295,flat:true}],caps:[{at:1.89,to:3.78,y:455,size:42,x:156,tilt:-2,text:'<b>猫</b>也要审'}]});
S.push({id:'7zheng',dur:3.78,art:['zheng'],pre:[...normal,accept,316],cases:day('周三',`{id:'zheng',name:'小郑',ban:false,quiet:true,opening:[u('（很小声）麻烦您小点声，她刚睡着。')],panels:{pass:1},onPass:[x('婴儿','哇——————',{sfx:'cry',loud:true,panel:1,stay:true})]}`),
 acts:[[1.0,next],[1.12,pass],[1.63,press]],cam:[{t:0,...wide},{t:1.5,...wide},{t:3.78,s:1.06,x:180,y:305}],caps:[{at:2.4,to:3.78,y:350,size:48,tilt:-2,text:'盖得<i>太响了</i>'}]});
S.push({id:'8polar',dur:7.56,art:['polar'],pre:[...endless,accept,316],cases:night('深夜',1,`{id:'polar',name:'小冯',ban:false,heavy:true,opening:[u('喂，听得见吗？我在中国站。')],onPass:[u('太好了！还剩四十秒，我给我妈——')]}`),
 acts:[[1.1,next],[1.2,ban],[1.89,()=>{__g.say([u('先别盖！中国站不在中国！',{loud:true,panel:1})])}],[3.6,()=>{__next()}],[3.72,()=>{__g.act(()=>__g.say([k('doubt','中国站，在南极？'),u('对！就像老婆饼里，没有老婆！')],0))}],[4.75,next],[6.3,next],[6.36,pass],[6.67,press]],
 cam:[{t:0,...wide},{t:7.56,...wide}],caps:[{at:2.75,to:5.0,y:350,size:38,text:'有人<b>真的不在国内</b>'},{at:5.04,to:6.3,y:350,size:42,text:'封错了<i>要扣红心</i>'}]});
S.push({id:'9week',dur:2.52,art:[],store:{'monday-best':'750','tuesday-best':'700','wednesday-best':'600','thursday-best':'750'},pre:[()=>{document.getElementById('start-normal').click();document.getElementById('week-back').style.visibility='hidden';for(const n of document.querySelectorAll('.day>span'))n.style.visibility='hidden';document.getElementById('week').style.paddingBottom='124px'},500],
 cam:[{t:0,...wide},{t:2.52,s:1.05,x:180,y:315,flat:true}],caps:[{at:0,to:2.52,y:500,size:48,text:'<b>普通模式</b><small>一周五天，25 位来电</small>'}]});
S.push({id:'a-endless',dur:2.52,art:['lee','wu','bear','coco','llama','hu','gemini','son'],pre:[...endless,accept,1200],cases:night('天亮',1,`{id:'lee',name:'李叔',ban:false,opening:[u('……')]}`),
 acts:[['lee','李叔','左宗棠鸡，它问我左宗棠是谁。我炒了三十年，我也不知道。'],['wu','小武','哦，老天，这该死的天气。……怎么样，味儿对吧？'],['bear','小熊','公司有规定，穿着熊，不能说话。'],['coco','Coco','最后三个，拍一个少一个！老师，您要吗？'],['llama','Llama','嗯……？谁又把我下载了？'],['hu','老胡','等等，我关一下窗户。……关不上，它的头在里面。'],['gemini','Gemini','您好，非常抱歉又打扰您。'],['son','王姐的儿子','您好，我是王姐的儿子。我妈说审核的姑娘人很好，让我来……给您看看。']].map(([id,name,line],i)=>[i*.315,`(()=>{const q=s=>document.getElementById(s);for(const n of ['picture','picture-gray'])q(n).style.backgroundImage=__g.imageOf('${id}');__g.setPanel(${i%2});q('speaker').textContent='${name}';q('line').textContent='${line}';q('subtitle').classList.remove('ke','ready');q('hud-progress').textContent='第 ${[7,16,24,33,48,61,79,100][i]} 位';__g.sfx('snap')})()`]),
 cam:[{t:0,...wide},{t:2.52,s:1.05,x:180,y:305,flat:true}],caps:[{at:0,to:2.52,y:440,size:48,x:160,text:'<b>无尽模式</b><small>41 个人，100 个案子</small>'}]});
S.push({id:'b-quick',dur:2.52,art:['dave'],pre:[()=>{SURVIVAL.lines.splice(0,999,['dave',1,'我在俄亥俄的后院烧烤呢！不说了，城管来了！','']);document.getElementById('start-survival').click()},60,()=>document.getElementById('memo-next').click(),400,()=>document.getElementById('memo-next').click(),6650],
 cam:[{t:0,...wide},{t:2.52,s:1.05,x:180,y:300,flat:true}],caps:[{at:0,to:1.26,y:503,size:48,text:'<b>生存模式</b><small>一句话，十秒钟</small>'},{at:1.26,to:2.52,y:522,size:38,text:'<b>放</b>，还是<i>封</i>？'}]});
S.push({id:'c-you',dur:2.52,art:[],pre:[...endless,1300],cases:night('现在',1,`{id:'lee',name:'屏幕前的您',ban:false,opening:[u('……')]}`),
 acts:[[2.2,()=>__tap('#accept',false,true)]],cam:[{t:0,...wide},{t:2.52,s:1.08,x:180,y:290,flat:true}],caps:[{at:.1,to:2.52,y:450,size:64,x:160,text:'下一位'}]});
S.push({id:'d-end',dur:5.04,art:['cover'],pre:[()=>{const st=document.createElement('style');st.textContent='.cover-actions{display:none!important}.cover-title p{visibility:hidden}#cover::after{content:"";position:absolute;left:0;right:0;bottom:0;height:130px;background:linear-gradient(#4a2a1b00,#4a2a1b 78%)}#ask-bar{position:absolute;left:0;right:0;bottom:0;padding:13px 16px 15px;background:#2a1c19;color:#fffaf0;font:500 19px/1.4 Yuan;z-index:5}#ask-bar b{color:#ffb38a;margin-right:8px}';document.head.append(st)},200],
 acts:[[2.52,()=>__g.sfx('stamp')]],
 cam:[{t:0,s:2.35,x:186,y:262},{t:2.3,s:2.45,x:186,y:262,flat:true},{t:2.75,...wide},{t:5.04,...wide}],
 caps:[{at:.35,to:2.4,y:480,size:46,text:'请问，您现在\n<b>在哪里？</b>'},{at:2.9,to:9,hold:1,y:112,size:31,text:'点视频页入口，<b>来上班</b>'},{at:2.9,to:9,hold:1,y:598,size:12,text:'<span style="-webkit-text-stroke-width:0;color:#f6dfc4">同人虚构作品，与 Anthropic 及其他公司无关</span>'}]});
// ---------- 三条短片 ----------
const endCard=id=>({id,dur:2.52,art:['cover'],pre:S.at(-1).pre,acts:[[0,()=>__g.sfx('stamp')]],cam:[{t:0,s:1.14,x:180,y:300},{t:.35,...wide},{t:9,...wide}],
 caps:[{at:.2,to:9,hold:1,y:112,size:31,text:'点视频页入口，<b>来上班</b>'},S.at(-1).caps.at(-1)].map(c=>({...c,at:.2}))});
const sunPins=[skip,500,()=>__tap('#subtitle',true),500,()=>__tap('#page [data-clue=M1]',true),700,()=>__tap('#put-down',true),700];
const sunCase=day('周一',`{id:'mike',name:'Mike',ban:true,opening:[u('我这儿[[M1|凌晨一点多]]了，困死了。')],clues:{M1:{label:'“凌晨一点多”'},M2:{label:'阳光下的大桥'}},pairs:{'M1+M2':{slip:true,lines:[k('doubt','凌晨一点多，太阳这么大吗？'),u('这……这是昨天的太阳。'),k('moved','昨天的太阳能照到现在，真好啊。')]}},onBan:[u('等等等等，我还没说完——')],keBan:[k('sorry','非常抱歉。')]}`);
const sun=[
 {id:'sun-1',dur:2.52,art:['mike'],pre:[...normal,accept,316],cases:sunCase,cam:[{t:0,s:1.04,x:180,y:306},{t:2.52,s:1.1,x:180,y:296,flat:true}],caps:[{at:.1,to:2.52,y:455,size:37,x:160,text:'他说他在旧金山\n现在是<b>凌晨</b>'}]},
 {id:'sun-2',dur:12.6,art:['mike'],pre:[...normal,accept,900,...sunPins],cases:sunCase,
  acts:[[1.26,()=>__tap('[data-clue=M2]')],[2.42,()=>__tap('#ask')],[4.41,next],[7.0,next],[8.95,next],[9.05,ban],[9.8,press],[11.2,next]],
  cam:[{t:0,...wide},{t:.5,s:1.62,x:240,y:190},{t:1.9,s:1.62,x:240,y:190},{t:2.42,...wide},{t:4.35,...wide},{t:4.9,s:1.18,x:160,y:272},{t:6.7,s:1.18,x:160,y:272},{t:7.2,...wide},{t:12.6,...wide}],
  caps:[{at:.45,to:2.3,y:420,size:48,text:'他背后是<b>大晴天</b>'},{at:11.3,to:12.6,y:350,size:46,tilt:-2,text:'手上<i>封号不停</i>'}]},
 endCard('sun-3')];
const cat=[
 {id:'cat-1',dur:15.12,art:['cat'],pre:[...endless,accept,316],cases:night('傍晚',1,`{id:'cat',name:'咪咪',ban:false,opening:[k('calm','您好，请问是本人吗？'),u('喵。'),k('calm','这张表，是您本人填的吗？'),u('（踩上键盘）jjkl；'),k('relief','笔迹一致。'),k('calm','请问您家里，还有别人在吗？'),u('（把杯子推到了桌边）',{panel:1,stay:true}),k('fluster','我不问了！请您冷静！',{panel:1,stay:true})],onPass:[u('喵。',{panel:0})],kePass:[k('relief','祝您使用愉快。……看起来好软。')]}`),
  acts:[[1.26,next],[2.52,next],[3.78,next],[5.04,next],[6.3,next],[7.56,next],[8.82,next],[10.2,next],[10.4,pass],[11.06,press],[12.6,next]],
  cam:[{t:0,...wide},{t:7.5,...wide},{t:7.95,s:1.1,x:182,y:292},{t:8.7,s:1.1,x:182,y:292},{t:9.1,...wide},{t:15.12,...wide}],
  caps:[{at:.1,to:2.4,y:455,size:46,x:160,text:'今天的来电\n是<b>一只猫</b>'},{at:5.04,to:6.3,y:455,size:46,x:160,text:'核对<b>通过</b>'},{at:9.1,to:10.2,y:455,size:46,x:160,text:'<i>不敢问了</i>'},{at:11.95,to:15.12,y:350,size:46,tilt:-2,text:'猫，<b>放行</b>'}]},
 endCard('cat-2')];
const ten=[
 {id:'ten-1',dur:12.6,freeze:9.6,art:['momo'],pre:[()=>{SURVIVAL.lines.splice(0,999,['momo',0,'奶茶八块，店员把屏幕转过来看着我，我给了九块小费。','']);document.getElementById('start-survival').click()},60,()=>document.getElementById('memo-next').click(),400,()=>document.getElementById('memo-next').click(),30],
  acts:[[9.6,()=>__g.sfx('stamp')]],
  cam:[{t:0,...wide},{t:9.6,s:1.05,x:180,y:302,flat:true},{t:12.6,s:1.05,x:180,y:302}],
  caps:[{at:.1,to:2.4,y:530,size:38,text:'十秒，<b>放</b>还是<i>封</i>？'},{at:5.04,to:7.4,y:522,size:42,text:'想好了吗？'},{at:9.6,to:10.98,y:440,size:96,text:'<i>停！</i>'},{at:11.0,to:12.6,y:535,size:42,text:'答案在<b>评论区</b>'}]},
 endCard('ten-2')];
const films={main:S,sun,cat,ten};
const F=films[process.env.FILM||'main'];
let at=0;for(const s of F){s.from=Math.round(at*60);at+=s.dur;s.frames=Math.round(at*60)-s.from}
F.at(-1).frames+=27; // 结尾多留一下，让音乐落在下一个重拍上
exports.S=F;exports.total=at;
