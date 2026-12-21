import {build} from 'esbuild'
import postcss from 'postcss'
import tailwind from 'tailwindcss'
import config from './tailwind.config.js'
import {readFile,writeFile,mkdir,copyFile,cp,readdir} from 'node:fs/promises'
const out='dist/web'
await mkdir(out,{recursive:true})
for(const font of ["Inter","PlusJakartaSans","PlayfairDisplay"]){
 await copyFile("clients/apple/Smart AI Teams/Fonts/"+font+"-Variable.ttf",out+"/"+font+".ttf")
}
await copyFile('packages/ui/logo.png',out+'/logo.png')
await cp("packages/ui/brand",out+"/brand",{recursive:true})
// Keep the upstream licenses in distributed browser assets, including Docker builds.
async function licenses(...paths) {
  const notices = await Promise.all(paths.map(path=>readFile('node_modules/'+path,'utf8')))
  return {js:notices.join('\n').split('\n').map(line=>'// '+line).join('\n')}
}
const pdfNotices=(await readdir('node_modules/unpdf/dist/licenses')).sort().map(f=>'unpdf/dist/licenses/'+f)
await build({
  entryPoints:['packages/ui/chat/pdf.worker.ts'],outfile:out+'/pdf.worker.mjs',
  format:'esm',minify:true,bundle:true,banner:await licenses('unpdf/LICENSE',...pdfNotices),
})
await build({entryPoints:['packages/ui/workspace.tsx'],outfile:out+'/workspace.js',banner:await licenses('fflate/LICENSE'),minify:true,bundle:true,jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}})
const css = (await readFile("node_modules/reactflow/dist/style.css","utf8"))+"\n"+(await Promise.all(['globals','factory','empty','workspace','agents/styles','artifacts/styles','automations/styles','factories/styles','skills/styles','chat/motion','chat/chatCompanionPanels','chat/styles','chat/attachments','tasks/styles','chrome','dashboard','factories/dialogs','imagine/styles'].map(name=>readFile('packages/ui/'+name+'.css','utf8')))).join('\n')
const result=await postcss([tailwind({...config,content:['./packages/ui/**/*.{ts,tsx}']})]).process(css,{from:undefined})
await writeFile(out+'/workspace.css',result.css)
