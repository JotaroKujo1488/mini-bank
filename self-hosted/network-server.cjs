const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {DatabaseSync,backup}=require('node:sqlite');
function createBank({directory=path.join(__dirname,'private-data'),secure=process.env.PUBLIC_HTTPS==='1'}={}){
fs.mkdirSync(directory,{recursive:true});const db=new DatabaseSync(path.join(directory,'bank.sqlite'));db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,login TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL,data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user TEXT REFERENCES users(id),expires INTEGER);
CREATE TABLE IF NOT EXISTS requests(user TEXT,request TEXT,PRIMARY KEY(user,request));`);
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),uid=()=>crypto.randomUUID();
const rates={USD:[505,500,100],EUR:[550,545,100],CNY:[70,69,100],JPY:[3.5,3.4,1]};
const money=n=>{if(!Number.isSafeInteger(n)||n<=0||n>100000000)throw Error('Введите целую сумму от 1 до 100 000 000.');return n;};
const bad=(text,status=400)=>Object.assign(new Error(text),{status});
const publicUser=u=>({id:u.id,login:u.login,...JSON.parse(u.data)});
const record=(d,type,amount,title)=>{d.tx.unshift({id:uid(),type,amount,title,date:new Date().toISOString()});d.tx=d.tx.slice(0,2000);};
const persist=(id,d)=>db.prepare('UPDATE users SET data=? WHERE id=?').run(JSON.stringify(d),id);
const limits=new Map();let authRunning=0;
async function derive(password,salt){return new Promise((resolve,reject)=>crypto.scrypt(password,salt,64,(e,b)=>e?reject(e):resolve(b.toString('hex'))));}
function quota(ip){const now=Date.now(),x=limits.get(ip);if(x&&now-x.time<600000){if(x.n>=20)throw bad('Слишком много попыток. Подождите 10 минут.',429);x.n++;}else limits.set(ip,{time:now,n:1});if(limits.size>1000)for(const [k,v]of limits)if(now-v.time>600000)limits.delete(k);}
let assistantRunning=false;
async function handler(req,res){const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
try{const url=new URL(req.url,'http://localhost');
if(!url.pathname.startsWith('/api/net/')){if(!['GET','HEAD'].includes(req.method))return reply(405,{error:'Метод не поддерживается'});let file=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname).replace(/^\/+/, '');const root=path.join(__dirname,'dist'),p=path.resolve(root,file);if(!p.startsWith(root+path.sep)||file.split(/[\\/]/).some(x=>x.startsWith('.'))||!fs.existsSync(p)||!fs.statSync(p).isFile())return reply(404,{error:'Не найдено'});const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'});return req.method==='HEAD'?res.end():fs.createReadStream(p).pipe(res);}
if(url.pathname==='/api/net/status')return reply(200,{server:true,storage:'sqlite',simulation:true});
let body={};if(req.method==='POST'){if(req.headers['x-minibank-client']!=='1'||!String(req.headers['content-type']).startsWith('application/json'))throw bad('Недопустимый запрос',403);if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)throw bad('Источник запроса не совпадает',403);let text='',size=0;for await(const chunk of req){size+=chunk.length;if(size>16000)throw bad('Запрос слишком большой',413);text+=chunk;}body=JSON.parse(text);}
if(url.pathname==='/api/net/assistant' && req.method==='POST'){
  if(assistantRunning)return reply(429,{error:'Помощник отвечает на другой вопрос. Попробуй через минуту.'});
  const history=body.messages;
  if(!Array.isArray(history)||!history.length||history.length>6||history.at(-1)?.role!=='user'||history.some(m=>!m||!['user','assistant'].includes(m.role)||typeof m.text!=='string'||!m.text.trim()||m.text.length>2000))return reply(400,{error:'Напиши вопрос длиной до 2000 символов.'});
  assistantRunning=true;
  try{
    const response=await fetch('http://127.0.0.1:11434/api/chat',{
      method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(110000),
      body:JSON.stringify({model:'qwen2.5:1.5b',stream:false,options:{num_predict:300,temperature:0.2,num_ctx:4096},messages:[
        {role:'system',content:`Ты помогаешь посетителю русскоязычного сайта «Мини-банк». Говори на ты. Учти опечатки и разговорные слова. Ответь на последний вопрос с учётом предыдущих реплик. На вопрос «можно ли» сначала ответь прямо, затем объясни куда нажать. На приветствие просто поздоровайся. Для вопросов о сайте используй эту справку. Если функция не описана, скажи об этом или задай один уточняющий вопрос. Не придумывай кнопки, курсы или данные пользователя.

Главная страница — симулятор. Основная валюта — тенге (₸). Деньги условные. На компьютере разделы в боковом меню, на телефоне дополнительные разделы открываются через «Ещё».
Профили: нажми аватар справа сверху, чтобы создать или сменить локальный аккаунт. Профили главной страницы хранятся в этом браузере. Новый профиль начинает с нуля. В «Карты» нажми «Создать карту». В «Обзоре» карту можно пополнить.
Денежный перевод другу возможен между двумя профилями в одном браузере. Из профиля отправителя: «Обзор» → «Перевести» → выбери аккаунт в поле «Получатель», введи сумму в тенге → «Проверить перевод» → сверь имя и нажми «Перевести». Сообщение необязательно, комиссия 0 ₸. Операция появится у обоих. Если получателей нет, нажми «Открыть аккаунты», создай второй профиль и выпусти ему карту. Вернись в профиль отправителя. Если получатель серый, у него ещё нет карты. Проверь также баланс, заморозку и дневной лимит отправителя. Вопросы про «скинуть денег», «переводить человеку», «как отправить другу» относятся к этой операции.
Если друг на другом устройстве: отдельный сетевой кабинет находится по пути /online.html того же сервера. Оба участника регистрируются в кабинете на одном сервере, создают карты, получателя выбирают по логину. Балансы главной страницы и кабинета раздельные.
«Карты»: нажми на карту, чтобы перевернуть. «Настроить мою карту» меняет оформление. В настройках карты можно менять дневной лимит, разрешать покупки в интернете, замораживать и размораживать карту.
«История» показывает операции. В «Аналитике» можно посмотреть расходы за период и изменить месячный бюджет категории. Бюджет категории и дневной лимит карты — разные настройки.
«Мои цели» → «Новая цель»: укажи название и нужную сумму. Открой цель и нажми «Пополнить», чтобы отложить деньги с карты, или «На карту», чтобы вернуть накопления.
«Валюты»: доллары США (USD), евро (EUR), юани (CNY) и иены (JPY) можно купить за тенге и продать обратно. Курсы заданы в симуляторе. «Акции» — отдельный раздел с вымышленными компаниями, покупкой и продажей. «Следующий день» меняет котировки.
«Академия» содержит уроки и задания разной сложности, за решение можно получить XP. «Калькуляторы» помогают считать проценты и накопления.
«Настройки» управляют темой, скрытием сумм, видом панелей, дождём и снегом. Там же можно скачать резервную копию. Новый адрес сайта или другой браузер может открыть пустой профиль.
Ты видишь только сообщения этого чата. Не называй личный баланс, не обещай выполнить операцию. В справочном режиме доступны готовые подсказки, в режиме ИИ отвечает локальная модель через Ollama.`},
        ...history.map(m=>({role:m.role,content:m.text}))]})
    });
    if(!response.ok)throw Error();
    const answer=(await response.json()).message?.content;
    if(!answer?.trim())throw Error();
    return reply(200,{answer});
  }catch{return reply(503,{error:'Проверь на компьютере сервера, запущена ли Ollama и скачана ли модель через Setup-AI.cmd. Пока можно выбрать справочник.'});}
  finally{assistantRunning=false;}
}
if(['/api/net/register','/api/net/login'].includes(url.pathname)&&req.method==='POST'){
quota(req.socket.remoteAddress);if(authRunning>=4)throw bad('Сервер занят. Повторите позже.',429);const login=String(body.login||'').trim().toLowerCase(),password=String(body.password||'');if(!/^[a-z0-9_]{3,24}$/.test(login)||password.length<10||password.length>128)throw bad('Логин: 3–24 латинских символа, цифры или _. Пароль: 10–128 символов.');authRunning++;
let user;try{user=db.prepare('SELECT * FROM users WHERE login=?').get(login);if(url.pathname.endsWith('register')){if(user)throw bad('Логин занят',409);const salt=crypto.randomBytes(16).toString('hex'),digest=await derive(password,salt);const id=uid();const data={name:String(body.name||login).trim().slice(0,30)||login,balance:0,card:null,goals:[],tx:[],fx:{},revision:0};db.prepare('INSERT INTO users VALUES(?,?,?,?,?)').run(id,login,salt,digest,JSON.stringify(data));user=db.prepare('SELECT * FROM users WHERE id=?').get(id);}else{const digest=await derive(password,user?.salt||'unknown-user-fixed-salt');if(!user||!crypto.timingSafeEqual(Buffer.from(digest,'hex'),Buffer.from(user.hash,'hex')))throw bad('Неверный логин или пароль',401);}}finally{authRunning--;}
const token=crypto.randomBytes(32).toString('hex');db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),user.id,Date.now()+604800000);res.setHeader('Set-Cookie',`mb_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${secure?'; Secure':''}`);return reply(200,publicUser(user));}
const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('mb_session='))?.slice(11)||'';const user=db.prepare('SELECT users.* FROM users JOIN sessions ON sessions.user=users.id WHERE sessions.token=? AND expires>?').get(hash(token),Date.now());if(!user)throw bad('Войдите в аккаунт',401);
if(url.pathname==='/api/net/me'&&req.method==='GET')return reply(200,publicUser(user));
if(url.pathname==='/api/net/logout'&&req.method==='POST'){db.prepare('DELETE FROM sessions WHERE token=?').run(hash(token));res.setHeader('Set-Cookie','mb_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return reply(200,{ok:true});}
if(url.pathname!=='/api/net/action'||req.method!=='POST')throw bad('Не найдено',404);
if(!/^[a-zA-Z0-9-]{10,80}$/.test(body.request||''))throw bad('Отсутствует идентификатор операции');
db.exec('BEGIN IMMEDIATE');try{const fresh=db.prepare('SELECT * FROM users WHERE id=?').get(user.id),d=JSON.parse(fresh.data);if(db.prepare('SELECT 1 FROM requests WHERE user=? AND request=?').get(user.id,body.request)){db.exec('COMMIT');return reply(200,publicUser(fresh));}if(body.revision!==d.revision)throw bad('Данные изменились на другом устройстве. Обновите страницу и повторите действие.',409);
const debit=n=>{money(n);if(!d.card||d.card.frozen)throw bad('Создайте или разморозьте карту');if(d.balance<n)throw bad('Недостаточно средств');const today=new Date().toISOString().slice(0,10),spent=d.tx.filter(t=>t.date.startsWith(today)&&['expense','transfer','fx-buy'].includes(t.type)).reduce((a,t)=>a+t.amount,0);if(spent+n>d.card.limit)throw bad('Превышен дневной лимит');d.balance-=n;};
switch(body.action){
case 'card':if(d.card)throw bad('Карта уже создана');d.card={name:String(body.name||'Моя карта').slice(0,30),frozen:false,limit:15000};break;
case 'freeze':if(!d.card)throw bad('Нет карты');d.card.frozen=!d.card.frozen;break;
case 'limit':if(!d.card)throw bad('Нет карты');d.card.limit=money(body.amount);break;
case 'topup':if(!d.card)throw bad('Сначала создайте карту');money(body.amount);if(d.balance+body.amount>1e9)throw bad('Достигнут предел баланса');d.balance+=body.amount;record(d,'income',body.amount,'Пополнение условными средствами');break;
case 'expense':debit(body.amount);record(d,'expense',body.amount,String(body.title||'Покупка').slice(0,100));break;
case 'transfer':{const login=String(body.recipient||'').toLowerCase().trim();const target=db.prepare('SELECT * FROM users WHERE login=?').get(login);if(!target||target.id===user.id)throw bad('Получатель не найден или совпадает с отправителем');const other=JSON.parse(target.data);if(!other.card)throw bad('Получатель ещё не создал карту');if(other.balance+body.amount>1e9)throw bad('Баланс получателя достиг предела');debit(body.amount);other.balance+=body.amount;record(d,'transfer',body.amount,'Перевод @'+login);record(other,'income',body.amount,'Перевод от @'+user.login);other.revision++;persist(target.id,other);break;}
case 'goal':if(d.goals.length>=30)throw bad('Не больше 30 целей');d.goals.push({id:uid(),name:String(body.name||'Моя цель').slice(0,60),target:money(body.amount),saved:0});break;
case 'save-goal':{const g=d.goals.find(x=>x.id===body.goal);if(!g)throw bad('Цель не найдена');money(body.amount);if(g.saved+body.amount>g.target)throw bad('Сумма превышает цель');debit(body.amount);g.saved+=body.amount;record(d,'saving',body.amount,'В цель '+g.name);break;}
case 'withdraw-goal':{const g=d.goals.find(x=>x.id===body.goal);money(body.amount);if(!g||g.saved<body.amount)throw bad('Недостаточно в цели');g.saved-=body.amount;d.balance+=body.amount;record(d,'withdraw',body.amount,'Из цели '+g.name);break;}
case 'fx-buy':case 'fx-sell':{const r=rates[body.code];if(!r)throw bad('Неизвестная валюта');money(body.units);if(body.action==='fx-buy'){const cost=Math.ceil(body.units/r[2]*r[0]);debit(cost);d.fx[body.code]=(d.fx[body.code]||0)+body.units;record(d,'fx-buy',cost,'Покупка '+body.code);}else{if((d.fx[body.code]||0)<body.units)throw bad('Недостаточно валюты');const value=Math.floor(body.units/r[2]*r[1]);if(value<1)throw bad('Слишком малая сумма');d.fx[body.code]-=body.units;d.balance+=value;record(d,'fx-sell',value,'Продажа '+body.code);}break;}
default:throw bad('Неизвестное действие');}
d.revision++;persist(user.id,d);db.prepare('INSERT INTO requests VALUES(?,?)').run(user.id,body.request);db.exec('COMMIT');reply(200,{id:user.id,login:user.login,...d});}catch(e){db.exec('ROLLBACK');throw e;}
}catch(e){reply(e.status||400,{error:e.message||'Ошибка запроса'});}}
return {handler,db,backup:destination=>backup(db,destination),close:()=>db.close()};}
if(require.main===module){const app=createBank();const server=http.createServer(app.handler);server.listen(Number(process.env.PORT)||4180,'127.0.0.1',()=>console.log('Mini-bank server: http://127.0.0.1:'+(process.env.PORT||4180)));setInterval(()=>{const dest=path.join(__dirname,'private-data','backup.sqlite');app.backup(dest).catch(()=>{});},3600000).unref();}
module.exports={createBank};
