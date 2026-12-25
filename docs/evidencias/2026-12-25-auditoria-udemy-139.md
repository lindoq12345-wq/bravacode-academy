# Auditoria de pré-homologação | Radar Code Academy — 139 aulas
25/12/2026 · Pacote definitivo do Muse · 20 módulos M0–M19.

**Parecer: NÃO HOMOLOGADO para publicação ainda.** Inventário, integridade, correspondência estrutural e decodificação passaram. A revisão técnica identificou problemas que precisam ser corrigidos e retestados. Nenhum gasto, envio à Udemy, alteração em Hotmart/Kiwify, PR, merge ou deploy foi feito.

## 1. Evidência de integridade e cobertura
- Baixados dois JSONs, seis ZIPs de vídeo, seis de decks e um de textos. Os 13 ZIPs passaram no CRC. SHA-256 de todos os 15 arquivos no anexo.
- Manifesto: 139 aulas únicas numeradas 1–139, 20 módulos; títulos, quizzes, exercícios e referências preenchidos. Os 139 vídeos, 139 decks e 139 textos existem de fato. Sem duplicatas por SHA-256 dentro de cada conjunto.
- Vídeos: 139/139 correspondem ao tamanho declarado e foram decodificados de ponta a ponta (ffmpeg com parada em erro); 139/139 H.264 + AAC, 1280×720 horizontal 16:9, menores que 4 GB. Sem áudio totalmente silencioso: pico de -2,6 a -0,3 dB, volume médio de -19,8 a -17,8 dB. Não se confundem essas medições com qualidade de dicção ou sincronismo.
- Duração medida: 8.321,820 s = **2 h 18 min 41,82 s** (aprox. 2h19, não 3h); aulas individuais de 50,567 a 64,660 s. Cumpre o mínimo técnico de 30 min e cinco aulas.
- Todos os 139 áudios mono AAC 24 kHz. Confirmar reprodução nos dois canais e inteligibilidade na revisão gratuita de vídeo de teste da Udemy, ou preparar e conferir cópia estéreo para Udemy se necessário. Mono não significa silêncio nem comprova reprovação automática.
- 417 capturas OCR em português (1 s, 35% e 70% de cada vídeo); reconhecimento do título com correspondência tolerante 139/139. Amostras e legendas coerentes com temas em geral, não transcrição integral do áudio. A decodificação cobriu a totalidade dos vídeos.
- 139/139 PPTX abertos e CRC interno válido; 7 slides + 7 notas de apresentação cada (973 slides e 973 notas). 139 títulos, exercícios, perguntas, alternativas e respostas corretas coincidem com o manifesto. Os objetivos foram extraídos da nota inicial de cada deck.
- 139/139 textos com título correspondente, resumo, aprendizados, exercício e referências. 134 exercícios idênticos ao manifesto; aulas 2, 3, 4 e 77 equivalentes após leitura. **Aula 5:** texto retira a etapa do laço while pedida pelo deck/manifesto, uma divergência a corrigir.
- Quizzes: 139/139 perguntas únicas; título, módulo, gabarito e justificativa conferem entre JSON e manifesto, 139/139 índices válidos; deck confirma gabarito. Viés de posição: A = 34, B = 95 (68,3%), C = 10. Variar alternativas usando gabarito revisado. Correspondência não comprova correção factual.

## 2. Código e testes
- Fonte anterior da expansão (cinco JSONs): 95/95 correspondem aos títulos, quizzes e exercícios do manifesto definitivo. 40/40 exemplos Python (aulas 25–64) compilados e 46/46 execuções/asserções passaram na rodada anterior. Isso não prova que o código completo foi entregue ao aluno: a versão final fornecida contém textos narrativos e fragmentos, não arquivos-fonte executáveis completos.
- Pacote final: extraídos literalmente dos textos 18 cenários de trechos executáveis nas aulas 3, 5, 7–9, 11–17; 18/18 passaram com entradas fictícias e asserções. Trechos representativos, não reconstrução dos programas inteiros. Módulos de arquitetura, IA e segurança contêm predominantemente atividades conceituais, diagramas e simulação; não inventei programas para poder declará-los testados.
- Teste adicional do exemplo anterior da aula 63: 4/6 passaram. nan retornou regular, inf retornou prioritário, valores inválidos como horas finitas. Corrigir validação com math.isfinite e adicionar regressão.
- Aula 10: float("1,5") retorna ValueError, contrariando a explicação de que aceita vírgula. Corrigir com ponto decimal ou normalização explícita e retestar. Divisão por zero e opção inválida devem ser exercitadas no código completo.
- Aula 17: ensina random.choice para senhas reais; biblioteca padrão random não é gerador criptográfico seguro. Corrigir com secrets.choice e tratar comprimento e aleatoriedade adequados. Não houve uso de senhas reais.
- Solicitar ao Muse os arquivos-fonte exatos dos exemplos e projetos anunciados, principalmente a versão completa das primeiras 24 aulas e as atividades dependentes de laboratório. Não substituir artefatos por código inventado. Fornecer ao aluno Udemy anexos ou ambiente independente da compra nas outras plataformas, e verificar esse acesso.

## 3. Revisão factual e pedagógica
Revisão textual individual: 97 aulas coerentes na leitura, 36 com ajustes (1 crítico, 6 altos, 19 médios e 10 baixos), 6 pendentes de comprovação. A matriz de evidências diferencia erros técnicos de refinamentos e lacunas documentais, sem afirmar ausência absoluta de erros. Principais exemplos adicionais: aula 3 — identificadores Unicode podem ser válidos; aula 15 — sorteios independentes podem repetir; aula 16 — dict.get sem valor padrão retorna None, proteger dados reais; aula 24 — referência a trilha gratuita e encerramento antes da conclusão do curso ampliado; aula 132 — segmentação limita mas não garante contenção absoluta. Aulas 1, 7, 13, 19, 20 e 23 requerem comprovação complementar do laboratório, objetivo/prática, fonte ou execução. Revisão completa da narração, dos programas práticos, das licenças e do acesso na Udemy continua necessária.

## 4. Declaração e políticas
O titular confirmou pessoalmente em 25/12 às 04:09 BRT que revisou e editou as 139 aulas. A declaração e a resposta verificadas estão no ZIP privado; esta não é uma assinatura eletrônica ou certificação independente. Informar o uso de IA na descrição e verificar na avaliação da Udemy a contribuição humana efetiva; a plataforma não aceita curso integralmente gerado por IA. Respeitar licenças e restrições comerciais, sem oferecer curso pago gratuitamente em outra plataforma. Não ativar promoções ou programa de conteúdo por assinatura sem decisão do titular.

## 5. Portões de aceite
| Portão | Resultado | Próximo passo |
|---|---|---|
| U1 Inventário, integridade e correspondência | APROVADO — 139/139 arquivos por tipo | Preservar hashes e versão. |
| U2 Qualidade pedagógica e código | PENDENTE / corrigir | Revisar achados, ajustar exercício 5, código seguro e coerência; retestar fontes definitivas e gabaritos. |
| U3 Qualidade audiovisual | APROVADO técnico parcial | Teste de vídeo gratuito Udemy e confirmar inteligibilidade e reprodução em ambos os canais; não declarar áudio integral ouvido. |
| U4 Autoria, licenças e IA | Declaração humana confirmada; formalização pendente | Divulgar IA, conferir licenças e manter revisão do instrutor. |
| U5 Cadastro e oferta | PENDENTE | Instrutor premium gratuito, identidade e método de recebimento pelo titular. |
| U6 Upload e avaliação | NÃO EXECUTADO | Só após sanar pendências e confirmar oferta; carregar progressivamente por módulos. |
| U7 Publicação e prova pública | NÃO EXECUTADO | Aguardar análise oficial da Udemy; conferir link, preço e acesso. |

## 6. Evidência e escopo
O CSV consolidado tem uma linha por aula, com hash do vídeo, duração, título OCR, deck, texto, quiz, exercício, código e ressalvas. Logs e scripts de auditoria acompanham o ZIP privado. A branch pública contém apenas relatório técnico minimizado e matriz de status, sem vídeos, decks, textos, gabaritos, URLs temporários de download ou dados pessoais.

Fontes oficiais:
- https://teach.udemy.com/publishing/high-quality-course-content-best-practices/
- https://support.udemy.com/hc/en-us/sections/206457347-Uploading-content
- https://support.udemy.com/hc/en-us/sections/206457387-Course-organization
- https://docs.python.org/3/library/secrets.html
- https://docs.python.org/3/library/math.html

### Matriz pública resumida: 139 linhas
Os resultados técnicos são por arquivo. “Coerente na leitura” não é homologação integral. Todos os vídeos/decks/textos/quizzes tiveram integridade; as ressalvas pedagógicas são registradas por aula.

| Aula | Módulo | MP4 / deck / texto / quiz | Título OCR | Exercício | Python | Parecer factual | Prioridade |
|---:|---:|---|---|---|---|---|---|
| 1 | 0 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | pendente | média |
| 2 | 1 | OK / OK / OK / OK | OK | equivalente (redação diferente) | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 3 | 1 | OK / OK / OK / OK | OK | equivalente (redação diferente) | trechos finais: 1/1 | ajustar | média |
| 4 | 1 | OK / OK / OK / OK | OK | equivalente (redação diferente) | conceitual / sem exemplo completo identificado | ajustar | média |
| 5 | 1 | OK / OK / OK / OK | OK | divergente (falta while) | trechos finais: 2/2 | ajustar | alta |
| 6 | 1 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 7 | 2 | OK / OK / OK / OK | OK | idêntico | trechos finais: 1/1 | pendente | média |
| 8 | 2 | OK / OK / OK / OK | OK | idêntico | trechos finais: 1/1 | ajustar | baixa |
| 9 | 2 | OK / OK / OK / OK | OK | idêntico | trechos finais: 2/2 | coerente na leitura | nenhuma |
| 10 | 2 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado; vírgula falha (ValueError) | ajustar | alta |
| 11 | 3 | OK / OK / OK / OK | OK | idêntico | trechos finais: 3/3 | coerente na leitura | nenhuma |
| 12 | 3 | OK / OK / OK / OK | OK | idêntico | trechos finais: 2/2 | ajustar | baixa |
| 13 | 3 | OK / OK / OK / OK | OK | idêntico | trechos finais: 1/1 | pendente | média |
| 14 | 3 | OK / OK / OK / OK | OK | idêntico | trechos finais: 1/1 | ajustar | média |
| 15 | 3 | OK / OK / OK / OK | OK | idêntico | trechos finais: 1/1 | ajustar | média |
| 16 | 3 | OK / OK / OK / OK | OK | idêntico | trechos finais: 2/2 | ajustar | alta |
| 17 | 3 | OK / OK / OK / OK | OK | idêntico | trechos finais: 1/1 | ajustar | crítica |
| 18 | 4 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 19 | 4 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | pendente | média |
| 20 | 4 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | pendente | média |
| 21 | 4 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 22 | 4 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 23 | 5 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | pendente | média |
| 24 | 5 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | alta |
| 25 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 26 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 3/3 | coerente na leitura | nenhuma |
| 27 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 28 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 29 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 30 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 3/3 | coerente na leitura | nenhuma |
| 31 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 32 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | ajustar | média |
| 33 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 34 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 35 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 36 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 37 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 2/2 | coerente na leitura | nenhuma |
| 38 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 39 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 40 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 41 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 42 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | ajustar | média |
| 43 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 44 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 45 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 46 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 47 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | ajustar | média |
| 48 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | ajustar | baixa |
| 49 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 2/2 | coerente na leitura | nenhuma |
| 50 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 51 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 52 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | ajustar | baixa |
| 53 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | ajustar | baixa |
| 54 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 55 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 56 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | ajustar | baixa |
| 57 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | ajustar | média |
| 58 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | ajustar | baixa |
| 59 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 60 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 61 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 62 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | ajustar | baixa |
| 63 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1; limites adicionais 4/6 | ajustar | alta |
| 64 | 6 | OK / OK / OK / OK | OK | idêntico | fonte anterior: 1/1 | coerente na leitura | nenhuma |
| 65 | 7 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 66 | 7 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 67 | 7 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 68 | 7 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 69 | 7 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 70 | 8 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 71 | 8 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | baixa |
| 72 | 8 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 73 | 8 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 74 | 8 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 75 | 9 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 76 | 9 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 77 | 9 | OK / OK / OK / OK | OK | equivalente (redação diferente) | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 78 | 9 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 79 | 9 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 80 | 10 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 81 | 10 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 82 | 10 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 83 | 10 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 84 | 10 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 85 | 11 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 86 | 11 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 87 | 11 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 88 | 11 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 89 | 11 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 90 | 12 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 91 | 12 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 92 | 12 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 93 | 12 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 94 | 12 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 95 | 13 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 96 | 13 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 97 | 13 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 98 | 13 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 99 | 13 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 100 | 14 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 101 | 14 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 102 | 14 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 103 | 14 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 104 | 14 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 105 | 15 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 106 | 15 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 107 | 15 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 108 | 15 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 109 | 15 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 110 | 16 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 111 | 16 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 112 | 16 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 113 | 16 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 114 | 16 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 115 | 17 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 116 | 17 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 117 | 17 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 118 | 17 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 119 | 17 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 120 | 18 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 121 | 18 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 122 | 18 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 123 | 18 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 124 | 18 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 125 | 18 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 126 | 18 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 127 | 18 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 128 | 18 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 129 | 18 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 130 | 19 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | baixa |
| 131 | 19 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 132 | 19 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | alta |
| 133 | 19 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 134 | 19 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 135 | 19 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 136 | 19 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | ajustar | média |
| 137 | 19 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 138 | 19 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |
| 139 | 19 | OK / OK / OK / OK | OK | idêntico | conceitual / sem exemplo completo identificado | coerente na leitura | nenhuma |

### Pendências por aula (sem conteúdo pago ou gabaritos)
- A1 (média, pendente): Adequar ao AVA Udemy: progresso, laboratório, exemplos completos e certificado precisam estar disponíveis sem venda adicional; confirmar experiência prática prometida.
- A3 (média, ajustar): Python aceita identificadores Unicode com acento; minúsculas sem acento é convenção recomendada, não regra sintática.
- A4 (média, ajustar): Idade >=18 isolada não autoriza conduzir; apresentar como condição ilustrativa de elegibilidade etária, não licença para dirigir.
- A5 (alta, ajustar): Exercício do manifesto/deck exige for e while; complemento só explicita for/range. Incluir a segunda parte e esclarecer que for itera iteráveis, não necessariamente número predefinido.
- A6 (média, ajustar): Exemplo de voto aos 16 deve explicitar Brasil, idade mínima e requisitos eleitorais; evitar dizer que idade sozinha autoriza votar. Média e paridade coerentes.
- A7 (média, pendente): Print literal coerente; confirmar meio de prática no Udemy (laboratório do site, botões, gabarito) sem compra adicional nem dependência não informada.
- A8 (baixa, ajustar): A vírgula em print separa argumentos e insere separador por padrão, não concatena strings. Exemplo de input/print funciona.
- A10 (alta, ajustar): Erro concreto na narração e texto: float não aceita '1,5' sem normalização explícita; orientar número com ponto, validar inválidos e zero no divisor.
- A12 (baixa, ajustar): Função sem return explícito devolve None, não ausência total de retorno; exemplo de valor padrão mostra resultado se chamado com print ou em REPL.
- A13 (média, pendente): Lista/menu/arquivo coerentes; projeto completo não vem em código executável nesta aula. Verificar laboratório associado e validar índice da tarefa.
- A14 (média, ajustar): Evitar que alunos registrem gastos pessoais em laboratório sem esclarecimento de privacidade; usar dados fictícios e Decimal/centavos para valores reais.
- A15 (média, ajustar): randint inclui extremos, mas sorteios independentes podem repetir o número anterior. Limitar tentativas e tratar conversão inválida se pretendido como robusto.
- A16 (alta, ajustar): dict.get sem padrão retorna None, não vazio; recomendar contatos fictícios, em vez de dados de terceiros da família.
- A17 (crítica, ajustar): BLOQUEADOR: random.choice usa PRNG não criptográfico, inadequado para senhas reais. Usar secrets.choice e gerenciador; mistura não garante todas as classes nem valor único.
- A18 (média, ajustar): Definição de IA como programa que aprende de exemplos restringe indevidamente IA; há sistemas simbólicos. Vídeo/quiz enfatizam memória de agentes mais que distinção do objetivo.
- A19 (média, pendente): Atribuição 'método da Lauren Tan' não foi comprovada por fonte primária no pacote. Validar/remover atribuição; distinguir ReAct de tentativa indiscriminada e limitar execução.
- A20 (média, pendente): Comando exemplifica Ollama, mas alegação 'sem mandar dados para fora' é condicional ao modelo, integrações e configuração. Testar comando opcional/hardware sem prometer funcionamento universal.
- A21 (média, ajustar): Agente de triagem por palavras-chave é fluxo determinístico, não implementação demonstrada de todos os cinco mecanismos. Explicitar limites e nomes de conceitos; não coletar senhas.
- A22 (média, ajustar): Dry-run é simulação sem executar efeitos; aprovação é controle distinto. Dizer que processamento exclusivamente por palavra-chave não entende urgência sem avaliação de contexto.
- A23 (média, pendente): Planejar/testar/publicar é coerente, mas verificar onde aluno Udemy poderá publicar e usar recursos sem credenciais pessoais ou compra externa.
- A24 (alta, ajustar): Anuncia fim do curso e trilha gratuita apesar da ampliação até aula 139; ajustar encerramento de fase e certificados/recursos da oferta Udemy.
- A32 (média, ajustar): Em Pyodide o arquivo normalmente vive no sistema virtual temporário; não prometer registro permanente sem comprovar persistência entre sessões.
- A42 (média, ajustar): Assert em Python pode ser omitido em execução otimizada (-O); adequado a testes, não validação de produção. Dois casos distantes não verificam fronteira exatamente.
- A47 (média, ajustar): open grava/lê no sistema virtual; registrar que persistência depois de fechar sessão depende da implementação do navegador.
- A48 (baixa, ajustar): 50+24=74 correto; round(x,2) arredonda mas não assegura exibição de duas casas. Usar formato :.2f e Decimal/centavos em dinheiro real.
- A52 (baixa, ajustar): Média 21,75 arredonda 21,8, mediana 9,5; trocar 60 por 600 não muda mediana nesse conjunto, não 'quase'. Evitar inferir outlier só pela diferença.
- A53 (baixa, ajustar): __init__ inicializa a instância criada por __new__; 'construtor' é aproximação didática. Dois chamados separados exemplificam estado corretamente.
- A56 (baixa, ajustar): Testes de alguns casos aumentam confiança, não provam que programa cumpre toda regra; separar None e zero está correto.
- A57 (média, ajustar): Soma de categorias igual à fila verifica contagem, não comprova classificação correta; acrescentar avaliação das classes caso a caso.
- A58 (baixa, ajustar): 18,50+32+7,50=58 e transporte 26 corretos. round não garante 2 casas na exibição; texto já recomenda Decimal em finanças reais.
- A62 (baixa, ajustar): Casos 23 e 24 dão evidência do limite, não prova global; verificar frações próximos ao limite e entradas não finitas conforme domínio.
- A63 (alta, ajustar): Falha confirmada: float aceita nan e inf, que não são horas válidas embora passem pela conversão; validar math.isfinite antes das regras.
- A68 (média, ajustar): Precisão e revocação são proporções (TP/(TP+FP), TP/(TP+FN)), não contagens; reformular termos 'quantos' e guardar tratamento de denominador zero.
- A71 (baixa, ajustar): Rubrica reduz ambiguidade e torna avaliação repetível, mas não garante que avaliadores humanos obtenham exatamente a mesma nota; calibrar concordância.
- A80 (média, ajustar): RAG reduz invenção ao fundamentar resposta, não garante ausência de alucinação; ajustar frase 'em vez de inventar'.
- A123 (média, ajustar): Atomicidade não é sinônimo de consistência; estoque e pedido numa base cabem em transação; pagamento externo exige coordenação/idempotência, não presumir uma transação SQL distribuída.
- A125 (média, ajustar): Fila oferece nova tentativa, não garante transformar falha definitiva em transitória; adicionar idempotência, DLQ/outbox para garantir rastreabilidade.
- A130 (baixa, ajustar): Triade CIA coerente no texto, mas gabarito formula integridade como propriedade que 'impede alteração'; integridade é propriedade a garantir por controles, não mecanismo por si.
- A131 (média, ajustar): MFA reduz risco, não é prova que apenas titular possui segundo fator; preferir métodos resistentes a phishing e proteger recuperação, já orientado no texto.
- A132 (alta, ajustar): Segmentação limita propagação, não garante contenção absoluta. Corrigir afirmação de que dispositivo comprometido nunca alcança sistemas administrativos.
- A133 (média, ajustar): Conselho de confirmar por canal conhecido correto; 'nenhum serviço sério pede código por mensagem' deve distinguir envio legítimo de OTP de pedido para devolver código; não compartilhar.
- A136 (média, ajustar): Exposição é fator importante, mas sistema externo não é sempre prioridade: impacto, exploração ativa e criticidade podem mudar ordem; exemplo precisa declarar condições comparáveis.

### Integridade dos pacotes examinados
- decks-modulo-06.zip: 4ff8f700507b88f17ff6ce800f285f912d50aca62231b865fe6b9aefbf0f603c
- decks-modulos-00-05.zip: 0eac9a95f40209dfdd4ed259b9884857bd8781b5a77665391bf96d272fd6831d
- decks-modulos-07-09.zip: dccc910fc4a7f7a31263501aa592a2965c69668bcbaccf17d14bcd90e15ae2a8
- decks-modulos-10-12.zip: 2683a03de50e83dc667109dcf6fc9dff71bf7aa79556a7e979c5cb0010f0b5b4
- decks-modulos-13-17.zip: 84c3f362a80445d84f0e8e4e8b9c90c7c3941ac356b6199723e70ea26c35f5a6
- decks-modulos-18-19.zip: 44d457dd2a6a6abd612f639a808cd37fbcd643dec0fa730746c5e6d85abf1477
- manifest-139-aulas.json: afffb69285d83e654b64124533577ed6f715ab1653a8561ea03d6f331c109653
- quizzes-139-aulas.json: caa95ca27cd687d6fc1d4c3a04443c97269f17b9d46488a26bd2d3f67b789c27
- textos-complementares-139-aulas.zip: d2c17dd69be971c569ab70cd57d5899b78a28583c1030d1ab0b0ab36f51bc3ec
- videos-modulo-06.zip: a37738bc4e0eeec871112747bc1b4020ae2d1b560becb3fa4d3f4cf2c141cbdd
- videos-modulos-00-05.zip: 834bad655face86d1797756f32bac8bfa069440d8707b9f2cbd8e3fe5fc6f30c
- videos-modulos-07-09.zip: b357a36c3707402c97084970147666c020365bca0ead98dc468f4cbd12563d4f
- videos-modulos-10-12.zip: abb532c4fb965826147b8947d54f9007f89fe2c66df9417c8a49ebb3f26d949c
- videos-modulos-13-17.zip: 136ad72a06a69e4ffb90cd990eaabc4fe7513bef403050f0acb0c74046ba2687
- videos-modulos-18-19.zip: f5abcd384678acc4ae83f5eb7a9c3026d1427612ec1c6cfd19f4918b1a7f3405
