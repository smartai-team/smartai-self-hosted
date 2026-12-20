import {build} from 'esbuild'
import postcss from 'postcss'
import tailwind from 'tailwindcss'
import config from './tailwind.config.js'
import {readFile,writeFile,mkdir,copyFile,cp} from 'node:fs/promises'
const out='dist/web'
await mkdir(out,{recursive:true})
for(const font of ["Inter","PlusJakartaSans","PlayfairDisplay"]){
 await copyFile("clients/apple/Smart AI Teams/Fonts/"+font+"-Variable.ttf",out+"/"+font+".ttf")
}
await copyFile('packages/ui/logo.png',out+'/logo.png')
await cp("packages/ui/brand",out+"/brand",{recursive:true})
await build({entryPoints:['packages/ui/workspace.tsx'],outfile:out+'/workspace.js',minify:true,bundle:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}})
const css = (await readFile("node_modules/reactflow/dist/style.css","utf8"))+"\n"+(await Promise.all(['globals','factory','empty','workspace','agents/styles','artifacts/styles','automations/styles','factories/styles','skills/styles','chat/motion','chat/styles','tasks/styles','chrome','dashboard','factories/dialogs','imagine/styles'].map(name=>readFile('packages/ui/'+name+'.css','utf8')))).join('\n')
const result=await postcss([tailwind({...config,content:['./packages/ui/**/*.{ts,tsx}']})]).process(css,{from:undefined})
await writeFile(out+'/workspace.css',result.css)
