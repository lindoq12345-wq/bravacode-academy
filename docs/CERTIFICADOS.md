# Certificados assinados

O comprovante local imprimível não é uma credencial assinada. A assinatura é opcional, confere autenticidade à emissão pela BravaCode Academy e não equivale a diploma reconhecido pelo MEC nem comprova quem apresenta o link. Doar não é requisito.

## Ativação pela equipe

1. Em um terminal seguro, **fora do repositório**, gere uma chave privada e restrinja o acesso:
   ```sh
   umask 077
   openssl genpkey -algorithm Ed25519 -out "$HOME/bravacode-certificados.pem"
   ```
2. Na pasta do projeto, execute `node scripts/emitir-certificado.mjs chave-publica "$HOME/bravacode-certificados.pem"`. Configure **somente a chave pública** resultante como `BRAVA_CERTIFICATE_PUBLIC_KEY` no ambiente da Vercel. A chave privada nunca deve entrar na Vercel, no Git, no Supabase nem no chat. Guarde uma cópia segura; substituir a chave pública invalida os links anteriores.
3. Emita primeiro um certificado fictício e verifique na página HTTPS, sem usar dados reais no teste.

## Emissão offline

Revise a conclusão das unidades obrigatórias e as evidências originais solicitadas para aquele curso. Não trate marcações locais, capturas de tela isoladas ou o comprovante imprimível como comprovação suficiente. Obtenha o consentimento explícito para incluir o nome no link, explique o compartilhamento e confira nome e curso. O arquivo de entrada e o link contêm dados pessoais: manipule fora do repositório em local com acesso restrito.

```json
{"consentConfirmed":true,"completionReviewed":true,"recipient":"Pessoa Exemplo","course":"Nome do curso","issuedAt":"2026-12-03"}
```

```sh
node scripts/emitir-certificado.mjs emitir "$HOME/bravacode-certificados.pem" https://bravacode-academy.vercel.app < /caminho/privado/dados.json
```

Entregue o link completo à pessoa. O campo de data é opcional e, se omitido, usa o dia em UTC. O verificador lê o token depois de `#`, em HTTPS, e busca apenas a chave pública na Vercel. A assinatura não cifra o nome: qualquer pessoa com o link, incluindo serviços nos quais ele for colado e o histórico do navegador, pode ler ou copiar os dados. A aplicação não lista certificados nem testa o progresso real do aluno. Não há revogação individual automática; interrompa a emissão e troque a chave se houver suspeita de comprometimento. Não use dados pessoais em exemplos, issues ou logs.
