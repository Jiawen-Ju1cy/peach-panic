// node bundle.js [output.html] — no dependencies or build step required to play.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const result = read('index.html')
  .replace('<link rel="stylesheet" href="style.css?v=aegisfall1">', () => '<style>\n'+read('style.css')+'\n</style>')
  .replace(/<script src="([a-z]+\.js)\?v=aegisfall1"><\/script>/g, (_,src) => '<script>\n'+read(src)+'\n</script>');
if (/<script src=|<link rel="stylesheet"/.test(result))throw Error('Unbundled assets');
fs.writeFileSync(process.argv[2] || 'PeachPanic.html', result, {flag:'wx'});

