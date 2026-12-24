// node rendu.cjs <dossier images> <part> <parts> [début fin] (EP=2 pour l'épisode 2) : dessine les images de la vidéo (serveur `npm run dev` lancé).
const { chromium } = require('playwright'), fs = require('fs'), [D, k, n] = [process.argv[2], +process.argv[3], +process.argv[4]];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', (e) => { console.error(e); process.exit(1); });
  await p.goto('http://localhost:5173/tools/village-video/film.html?ep=' + (process.env.EP || 1)); await p.waitForFunction('window.ready', null, { timeout: 120000 });
  const T = await p.evaluate('total'), [A, Z] = [+(process.argv[5] ?? 0), +(process.argv[6] ?? T)], a = A + Math.floor((Z - A) * k / n), z = A + Math.floor((Z - A) * (k + 1) / n);
  for (let i = a; i < z; i++) fs.writeFileSync(`${D}/${String(i).padStart(5, '0')}.jpg`, Buffer.from(await p.evaluate((i) => shoot(i), i), 'base64'));
  await b.close(); console.log('partie', k, a, z);
})();
