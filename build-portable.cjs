// Собирает автономный HTML без npm-зависимостей: node build-portable.cjs
const fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'dist');
let html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const css=fs.readFileSync(path.join(dir,'style.css'),'utf8').replace(/^@import[^;]+;\s*/, '');
const js=fs.readFileSync(path.join(dir,'app.js'),'utf8').replaceAll('</script','<\\/script');
const icon='data:image/svg+xml,'+encodeURIComponent(fs.readFileSync(path.join(dir,'icon.svg'),'utf8'));
html=html.replace('<link rel="stylesheet" href="style.css">',`<style>${css}</style>`).replace('<script src="app.js" defer></script>','').replace('<link rel="icon" href="icon.svg" type="image/svg+xml">',`<link rel="icon" href="${icon}" type="image/svg+xml">`).replace(/\s*<link rel="(?:apple-touch-icon|manifest)"[^>]*>/g,'').replace('</body>',`<script>${js}</script></body>`);
fs.writeFileSync(path.join(__dirname,'Открыть-мини-банк.html'),html);
console.log('Автономная версия собрана.');
