// Exporte l'animation en MP4. Usage : node outils/video.js sortie.mp4 [ips]
//         ou quelques images :       node outils/video.js --images dossier 1 5 12.5
const { chromium } = require('playwright'), { spawn, execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const dossier = path.join(__dirname, '..'), page0 = 'file://' + path.join(dossier, 'index.html');
async function ouvrir(nav) { const p = await nav.newPage(); p.on('pageerror', e => { console.error('ERREUR PAGE', e.message); process.exitCode = 1; }); await p.goto(page0); await p.evaluate(() => window.pret); return p; }
const image = (p, t, type = 'image/jpeg') => p.evaluate(([t, type]) => { const k = document.getElementById('toile'); dessiner(k.getContext('2d'), t); return k.toDataURL(type, .95).split(',')[1]; }, [t, type]).then(b => Buffer.from(b, 'base64'));
(async () => {
  const nav = await chromium.launch(), a = process.argv.slice(2);
  if (a[0] === '--images') { const p = await ouvrir(nav); fs.mkdirSync(a[1], { recursive: true }); for (const t of a.slice(2)) fs.writeFileSync(path.join(a[1], t.padStart(5, '0') + '.jpg'), await image(p, +t)); return nav.close(); }
  const ips = +a[1] || 60, total = 60 * ips, W = 4, bouts = [];
  await Promise.all([...Array(W)].map(async (_, w) => {             // 4 morceaux en parallèle
    const p = await ouvrir(nav), f = `${a[0]}.${w}.mp4`; bouts[w] = f;
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', ips, '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-threads', '1', f], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = total / W * w; i < total / W * (w + 1); i++) if (!ff.stdin.write(await image(p, i / ips))) await new Promise(r => ff.stdin.once('drain', r));
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }));
  await nav.close(); fs.writeFileSync(a[0] + '.txt', bouts.map(b => `file '${path.resolve(b)}'`).join('\n'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', a[0] + '.txt', '-i', path.join(dossier, 'musique.mp3'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', '60', '-movflags', '+faststart', a[0]]);
  [...bouts, a[0] + '.txt'].forEach(f => fs.unlinkSync(f));
})();
