import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {bundle,html,css} from '../backend/build.mjs'
const js=bundle.replace(/\r\n/g,'\n').replace(/<\/script/gi,'<\\/script')
const style=css.replace(/\r\n/g,'\n')
const hash=s=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'"
const policy="default-src 'none'; base-uri 'none'; form-action 'none'; style-src "+hash(style)+"; script-src "+hash(js)
const page=html.replace('<link rel="stylesheet" href="/app.css">',()=>'<meta http-equiv="Content-Security-Policy" content="'+policy+'"><style>'+style+'</style>').replace('<script defer src="/app.js"></script>','').replace('</body>',()=>'<script>'+js+'</script></body>')
writeFileSync(new URL('../Open-Dastavez.html',import.meta.url),page)
