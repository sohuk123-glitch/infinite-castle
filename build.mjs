// src/ 를 한 장짜리 html 로 묶는다: index.html(12초 장면), ninja.html(게임)
import { buildSync } from 'esbuild';
import fs from 'node:fs';
fs.mkdirSync('dist', { recursive: true });
for (const [src, out, title] of [['src/main.js', 'index.html', '끝없는 성'], ['src/game/main.js', 'ninja.html', '끝없는 성: 그림자 닌자']]) {
  const mod = out !== 'index.html', r = buildSync({ entryPoints: [src], bundle: true, minify: true, write: false, format: mod ? 'esm' : 'iife', target: 'es2022', legalComments: 'eof' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const html = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%276%27 fill=%27%23180d08%27/%3E%3Cpath d=%27M4 14 16 5l12 9zM8 16h16v11H8z%27 fill=%27%23ffb04a%27/%3E%3C/svg%3E"><title>' + title + '</title><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}canvas{display:block}</style></head><body><script' + (mod ? ' type="module"' : '') + '>' + js + '</script></body></html>';
  fs.writeFileSync('dist/' + out, html);
  console.log('dist/' + out, (html.length / 1024).toFixed(0) + ' KB');
}
