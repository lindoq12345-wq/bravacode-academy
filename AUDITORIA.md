# Auditoria da BravaCode Academy

**Base:** commit `2a4d277437ffffa63a058019cd164cfc160461a8`, 03/12/2026. Trabalho na branch local `fix/renovacao-site`, sem push, deploy, envio de dados ao banco de produção ou uso de outros projetos.

## Stack e rotas

- HTML/CSS e módulos nativos de JavaScript, sem framework; Node.js 22+ no projeto, servidor local `dev-server.mjs`, Vercel para arquivos estáticos e funções. Supabase Auth e Postgres sincronizam o progresso quando configurados; o laboratório usa Pyodide em Worker e CodeMirror como editor opcional.
- `/` concentra `#inicio`, `#cursos`, `#modulo-N`, aulas, busca, progresso, certificados imprimíveis, `#planos` e `#apoio`. `/noticias.html`, `/vagas-tech.html`, `/ingles-entrevistas.html` e `/estudar.html` são páginas reais. `/api/noticias`, `/api/vagas-tech`, `/api/supabase-config` e `/api/pix-config` atendem o navegador na mesma origem.
- Código didático e testes: `data.js`, `courses.js`, `python-*`, `practice-*`, `tests/`. PWA: `manifest.webmanifest` e `service-worker.js`. Configuração de compilação e cabeçalhos: `vercel.json`.

## Evidências antes de editar

Medição da página inicial na cópia local fiel à revisão publicada, com Lighthouse CLI 13.7.0, Chromium 158, Node 24.22.3 e configuração padrão simulada de cada perfil. Resultados variam com o ambiente e as fontes externas. A nota não equivale a conformidade WCAG ou indexação real.

| Perfil | Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop | 96 | 100 | 100 | 100 | 0,7 s | 0,115 |
| Mobile | 71 | 100 | 100 | 100 | 3,1 s | 0,538 |

- **Playwright 1440 px:** [com JavaScript](docs/auditoria/antes-1440.png) e [sem JavaScript](docs/auditoria/antes-1440-sem-js.png).
- **Playwright 390 px:** [com JavaScript](docs/auditoria/antes-390.png) e [sem JavaScript](docs/auditoria/antes-390-sem-js.png).
- Relatórios brutos: [desktop](docs/auditoria/antes-desktop.report.json), [mobile](docs/auditoria/antes-mobile.report.json).
- A página não tinha H1 nem texto no conteúdo principal com JavaScript desabilitado. Com scripts ligados, o axe apontou no desktop que o item Perfil/Conta tinha rótulo visual incompatível com seu nome acessível; no mobile, sua execução inicial não apontou violações AA.
- `npm run lint`: passou. `npm run build`: não existe na base (falha por script ausente). `npm test`: 46 passaram. `npm run test:python`: 4 suítes, com 140 casos didáticos. Playwright/Chromium: 12 testes de navegação passaram. Os testes de base não exercitavam cópia Pix com configuração, nem execução do Worker em navegador.

## Problemas por severidade

| Severidade | Achado | Ação prevista |
| --- | --- | --- |
| Crítico | Sem JavaScript, o conteúdo principal da home fica vazio; falha de um módulo deixa a mesma tela. | Entregar HTML legível e links reais; aprimorar ao carregar JavaScript, sem apagar a base em falhas. |
| Alto | O feed move a página quando entra; performance mobile 71 e CLS 0,538. | Reservar área editorial estável e reduzir trabalho inicial; medir novamente nos dois perfis. |
| Alto | Não há build explícito, sitemap, robots, nem metadados sociais por página. As âncoras hash não equivalem a URLs indexáveis. | Criar build determinístico, metadados, páginas apropriadas e arquivos de SEO. |
| Alto | Não existe verificação pública confiável de conclusão. O recibo é gerado a partir de estado local que o aluno pode editar. | Preservar o recibo imprimível; não atribuir autenticidade ao progresso local. Uma emissão pública precisa de evidência de conclusão que o aluno não possa forjar. |
| Médio | Dois rótulos de apoio, incluindo `#planos`, sugerem oferta comercial. Imagem QR local não entra no deploy por padrão e a chave real não está configurada. | Unificar em `#apoio` com compatibilidade, manter doação opcional e condicionar QR à configuração oficial. |
| Médio | Nome acessível do controle de conta e experiência PWA sem prompt merecem ajuste; a sala depende de conteúdo educacional externo. | Corrigir relação entre texto e nome acessível, preservar teclado, admitir indisponibilidade de instalação e substituir referências concorrentes por alternativas próprias. |
| Baixo | Faltam descrição em certas páginas, aviso MEC fora da home e padrões de acabamento homogêneos. | Harmonizar avisos, capas, navegação e tokens. |

O trabalho não declara conformidade integral sem inspeção manual com leitores de tela e dispositivos reais, nem confirma titularidade Pix com dados fictícios.

## Depois da renovação local

Comparação na home com os mesmos perfis do Lighthouse, usando `npm run build` e servindo `dist/` pela mesma implementação local de rotas. As requisições externas podem variar entre as duas execuções.

| Perfil | Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop | 96 → 99 | 100 → 100 | 100 → 100 | 100 → 100 | 0,7 → 0,3 s | 0,115 → 0,049 |
| Mobile | 71 → 95 | 100 → 100 | 100 → 100 | 100 → 100 | 3,1 → 1,5 s | 0,538 → 0,120 |

- **Playwright 1440 px:** [com JavaScript](docs/auditoria/final-1440.png) e [sem JavaScript](docs/auditoria/final-1440-sem-js.png).
- **Playwright 390 px:** [com JavaScript](docs/auditoria/final-390.png) e [sem JavaScript](docs/auditoria/final-390-sem-js.png).
- Relatórios brutos: [desktop](docs/auditoria/final-desktop.report.json), [mobile](docs/auditoria/final-mobile.report.json).
- Com JavaScript desabilitado, as duas larguras passaram de conteúdo principal vazio a 911 caracteres de conteúdo principal e um H1. Links nativos continuam acessíveis. Com JavaScript ligado, o axe não apontou violações WCAG A/AA nas duas capturas da home. O critério de texto visível no nome acessível, antes sinalizado, passou no Lighthouse.
- **Validação:** lint e build sem erros; 54 testes JavaScript; 4 testes Python com 140 casos didáticos; 16 testes Playwright no artefato compilado. O teste de laboratório usou o Worker e o Pyodide 314.0.8 reais (arquivos oficiais obtidos da CDN), executando `print(6 * 7)` e conferindo a saída. O teste Pix usou chave fictícia e imagem de teste, sem transferir valores.
- **Limites:** as notas são da home local, não de todas as URLs nem de tráfego real. CLS mobile de 0,120 ainda pode melhorar. Instalação PWA verificada no fluxo simulado, não no Android físico; login e sincronização reais precisam de teste de homologação com conta de teste. A disponibilização de Pix e de certificados assinados depende de configuração autorizada no ambiente. Os recibos locais continuam sem assinatura.
- **Publicação:** nenhum push nem deploy. O próximo passo depende da aprovação da pessoa usuária.
