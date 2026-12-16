import {readFileSync,writeFileSync} from 'node:fs'
let html=readFileSync('dist/index.html','utf8')
html=html.replace(/<link rel="stylesheet"[^>]+href="([^"]+)">/,(_,path)=>'<style>'+readFileSync('dist/'+path,'utf8')+'</style>')
html=html.replace(/<script type="module"[^>]+src="([^"]+)"><\/script>/,(_,path)=>'<script type="module">'+readFileSync('dist/'+path,'utf8').replace(/<\/script/gi,'<\\/script')+'</script>')
writeFileSync('dist/Huasheng-AI.html',html)
