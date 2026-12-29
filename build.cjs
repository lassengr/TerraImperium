const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
const towns=require('./data/towns.json')
let js=['data/packed','data/cloud','src/icons','src/game','src/systems','src/arsenal','src/world','src/strategic','src/time','data/routes','src/navigation','src/operations','src/plans','src/logistics','src/programs','src/industry','src/air','src/treasury','src/navy','src/taskforces','src/map','src/ui','src/actions','src/contracts','src/tactical','src/command','src/planner','src/interface','src/workshop','src/workspace','src/airview','src/admiralty','src/forceview','src/play'].map(p=>read(p+'.js')).join('\n;\n')
js='const towns='+JSON.stringify(towns)+';\n'+js
js=js.replaceAll('je Runde','je Monat').replaceAll('pro Runde','pro Monat').replaceAll(' Runden',' Monate').replaceAll(' Rd.',' Mon.')
new Function(js)
let html=read('src/index.html').replace('@CSS@',()=>read('src/style.css')+'\n'+read('src/strategy.css')+'\n'+read('src/time.css')+'\n'+read('src/tactical.css')+'\n'+read('src/command.css')+'\n'+read('src/interface.css')+'\n'+read('src/industry.css')+'\n'+read('src/workspace.css')+'\n'+read('src/air.css')+'\n'+read('src/treasury.css')+'\n'+read('src/admiralty.css')+'\n'+read('src/forceview.css')).replace('@JS@',()=>js)
fs.writeFileSync('desktop/terra.game',html+'\n<!--\nFlag Icons\n'+read('data/package/LICENSE')+'\n-->')

