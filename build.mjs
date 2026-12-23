// src/ 를 한 장짜리 dist/index.html 로 묶는다
import { buildSync } from 'esbuild';
import fs from 'node:fs';
const r = buildSync({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', legalComments: 'eof' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>끝없는 성</title><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}canvas{display:block}</style></head><body><script>' + js + '</script></body></html>';
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
