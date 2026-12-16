// Explicit allowlist keeps backend, developer files and credentials off the shared site.
const fs=require('node:fs')
const dir='.crux-public/'
fs.mkdirSync(dir,{recursive:true})
for(const file of ['app.mjs','engine.mjs','style.css','app.webmanifest','ridge.svg','icon-192.png','icon-512.png']){
 fs.copyFileSync(file,dir+file)
}
fs.copyFileSync('backend/login.mjs',dir+'login.mjs')
fs.writeFileSync(dir+'index.html',fs.readFileSync('index.html','utf8').replace('src="app.mjs"','src="login.mjs"'))
