import { readFileSync, writeFileSync } from 'node:fs'
const read = (file) => readFileSync(file, 'utf8')
const license = read('node_modules/three/LICENSE')
writeFileSync('dist/THREE-LICENSE.txt', license)
const html = read('dist/index.html').replace(
  /<script [^>]*src="([^"]+)"><\/script>/,
  (_, file) =>
    '<script type="module">' +
    read('dist/' + file).replaceAll('</script', '<\\/script') +
    '</script>',
)
writeFileSync(
  '../Last Patient.html',
  html + '\n<!-- Three.js\n' + license + '-->',
)
