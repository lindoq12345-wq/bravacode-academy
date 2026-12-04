const gateway = 'https://hqxdelxwcpqavvreyxst.supabase.co/functions/v1/radar-push';
const tokenKey = 'bravacode:radar-push-token';
const tokenFormat = /^[a-f0-9]{64}$/;
const controls = document.querySelectorAll('[data-radar-push]');
function token() {
  const previous = localStorage.getItem(tokenKey);
  if (tokenFormat.test(previous ?? '')) return previous;
  const created = Array.from(crypto.getRandomValues(new Uint8Array(32)), value => value.toString(16).padStart(2,'0')).join('');
  localStorage.setItem(tokenKey,created);
  return created;
}
async function api(action, body) {
  const response = await fetch(gateway+'?action='+action,{
    ...(body ? { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) } : {}),
    signal:AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Avisos indisponíveis');
  return response.json();
}
function keyBytes(value) {
  if (!/^B[A-Za-z0-9_-]{86}$/.test(value ?? '')) throw new TypeError('Chave de avisos indisponível');
  return Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')+'='), char=>char.charCodeAt(0));
}

for (const control of controls) {
  const button = control.querySelector('button');
  const status = control.querySelector('[role="status"]');
  const enabled = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  control.hidden = false;
  if (!enabled) {
    button.hidden = true;
    status.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent)
      ? 'No iPhone e iPad, adicione o site à Tela de Início para ativar avisos.'
      : 'Os avisos não estão disponíveis neste navegador.';
    continue;
  }

  let active = false, registration, serverKey;
  button.disabled = true;
  const paint = () => {
    button.textContent = active ? 'Desativar avisos' : 'Ativar avisos';
    button.setAttribute('aria-pressed',String(active));
    button.disabled = false;
  };
  async function prepare() {
    // Reuse the main service worker and scope used by the installed app.
    await navigator.serviceWorker.register('/service-worker.js?v=radar-push1');
    registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_,reject)=>setTimeout(()=>reject(new Error('worker indisponível')),8000)),
    ]);
    const current = await registration.pushManager.getSubscription();
    active = Boolean(current && tokenFormat.test(localStorage.getItem(tokenKey) ?? '') && Notification.permission==='granted');
    if (!active) serverKey = keyBytes((await api('config')).publicKey);
  }
  prepare().then(paint).catch(() => {
    status.textContent = 'Avisos indisponíveis no momento. Recarregue a página para tentar novamente.';
  });

  button.addEventListener('click', async () => {
    button.disabled = true;
    let created = false, subscription;
    try {
      if (active) {
        const saved = localStorage.getItem(tokenKey);
        const current = await registration.pushManager.getSubscription();
        const results = await Promise.allSettled([
          current ? current.unsubscribe() : Promise.resolve(true),
          saved ? api('unsubscribe',{ token:saved }) : Promise.resolve(),
        ]);
        if (!(results[0].status==='fulfilled' && results[0].value) && results[1].status!=='fulfilled') {
          throw new Error('não foi possível desativar');
        }
        localStorage.removeItem(tokenKey);
        active = false;
        status.textContent = 'Avisos desativados neste aparelho.';
        if (!serverKey) serverKey = keyBytes((await api('config')).publicKey);
        return;
      }
      // Keep the permission request in the user's click, before any network request.
      const permission = await Notification.requestPermission();
      if (permission!=='granted') {
        status.textContent = permission==='denied'
          ? 'Os avisos estão bloqueados. Libere as notificações nas permissões deste site.'
          : 'Avisos não ativados.';
        return;
      }
      serverKey ??= keyBytes((await api('config')).publicKey);
      const saved = localStorage.getItem(tokenKey);
      subscription = await registration.pushManager.getSubscription();
      if (subscription && !tokenFormat.test(saved ?? '')) {
        await subscription.unsubscribe();
        subscription = null;
      }
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:serverKey});
        created = true;
      }
      await api('subscribe',{token:token(),subscription:subscription.toJSON()});
      active = true;
      status.textContent = 'Avisos ativados para as próximas notícias.';
    } catch {
      if (created) {
        await subscription?.unsubscribe().catch(()=>{});
        localStorage.removeItem(tokenKey);
      }
      status.textContent = 'Não foi possível atualizar os avisos agora. Tente novamente.';
    } finally { paint(); }
  });
}
