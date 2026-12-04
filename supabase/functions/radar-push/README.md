# Avisos do Radar

Funciona no site e na PWA com Web Push, após autorização do navegador. Não afeta o APK offline experimental. O aviso agrupa matérias novas da mesma rodada e abre o artigo mais recente. O serviço não consulta fontes de terceiros: só lê a edição autoral da Academy já publicada.

1. Aplique a migração `radar_push`. As tabelas são inacessíveis para visitantes; a Edge Function usa o papel de serviço incluído no ambiente.
2. Implante `radar-push` com `index.js` como ponto de entrada e verificação de JWT desabilitada no gateway. A função valida a origem nas rotas de navegador e um token privado de execução no disparo. Não exponha o token ou a chave VAPID privada.
3. Verifique a rota `?action=config` com a origem de produção. A chave pública retorna ao navegador; a chave privada permanece no banco.
4. No Supabase, habilite Cron (`pg_cron`) e `pg_net`. Agende uma chamada a cada 5 minutos para `/functions/v1/radar-push?action=dispatch`, usando o token de `public.radar_push_config` como cabeçalho `x-radar-dispatch`; leia o token no SQL no horário da execução, sem copiar seu valor para o comando. Para pausar o envio, desative o job `brava-radar-push` no Supabase Cron. Não regenere as chaves sem planejar a renovação das inscrições.

O worker usa o mesmo escopo da PWA. Teste em um Android físico no Chrome: abra o site, ative os avisos, feche o navegador, publique uma matéria nova, toque no aviso e confirme o link. Desative e confirme que não recebe o próximo aviso.
