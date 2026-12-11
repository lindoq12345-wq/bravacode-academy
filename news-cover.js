import { ImageResponse } from '@vercel/og';
import { createElement as h } from 'react';
import { shortSummary } from './news-links.js';

const sections = { politica: 'Política', economia: 'Economia', esportes: 'Esportes', tech: 'Tecnologia', ia: 'Inteligência artificial', filosofia: 'Filosofia' };
const date = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' });

export async function renderCover(article) {
  const box = (style, ...children) => h('div', { style: { display: 'flex', ...style } }, ...children);
  const ring = size => box({ position: 'absolute', width: size, height: size, right: 42 - size / 2, top: 30 - size / 2, borderRadius: '50%', border: '2px solid #26465d' });
  const image = box({
    width: '100%', height: '100%', flexDirection: 'column', backgroundColor: '#091d32', color: '#f6faff',
    padding: '48px 68px', overflow: 'hidden', borderLeft: '12px solid #59dbc5',
  },
  ring(260), ring(410), ring(560),
  box({ alignItems: 'center', fontSize: 29, color: '#78e6cf' }, 'LINDOQ NO RADAR'),
  box({ flexGrow: 1, flexDirection: 'column', justifyContent: 'center', width: '100%' },
    box({ fontSize: article.title.length > 100 ? 49 : 57, lineHeight: 1.08, letterSpacing: '-1px', lineClamp: 3 }, article.title),
    box({ marginTop: 22, fontSize: 31, color: '#c5d8e9', lineHeight: 1.23, lineClamp: 3 }, shortSummary(article))),
  box({ justifyContent: 'space-between', borderTop: '2px solid #37576e', paddingTop: 18, fontSize: 25, color: '#9fc4d4' },
    box({}, sections[article.category]), box({}, date.format(new Date(article.publishedAt)))));
  return Buffer.from(await new ImageResponse(image, { width: 1200, height: 630 }).arrayBuffer());
}
