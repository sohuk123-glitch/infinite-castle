// src/ 를 한 장짜리 html 로 묶는다: index.html(12초 장면), ninja.html(게임)
import { buildSync } from 'esbuild';
import fs from 'node:fs';
fs.mkdirSync('dist', { recursive: true });
for (const [src, out, title] of [['src/main.js', 'index.html', '끝없는 성'], ['src/game/main.js', 'ninja.html', '끝없는 성: 그림자 닌자']]) {
  const mod = out !== 'index.html', r = buildSync({ entryPoints: [src], bundle: true, minify: true, write: false, format: mod ? 'esm' : 'iife', target: 'es2022', legalComments: 'eof' });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const html = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}canvas{display:block}</style></head><body><script' + (mod ? ' type="module"' : '') + '>' + js + '</script></body></html>';
  fs.writeFileSync('dist/' + out, html);
  console.log('dist/' + out, (html.length / 1024).toFixed(0) + ' KB');
}
