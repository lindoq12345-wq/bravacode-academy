import { bindTheme } from './theme.js';
const button=document.querySelector('#gamer-theme');
const toggle=bindTheme(theme=>{
  button.textContent=theme==='dark'?'☀ Claro':'☾ Escuro';
  button.setAttribute('aria-label',theme==='dark'?'Ativar tema claro':'Ativar tema escuro');
});
button.addEventListener('click',toggle);
button.hidden=false;
const search=document.querySelector('#gamer-search');
const category=document.querySelector('#gamer-category');
const cards=[...document.querySelectorAll('#gamer-cards .product-card')];
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function render(){
  let count=0;
  for(const card of cards){
    card.hidden=!(category.value==='Tudo'||card.dataset.category===category.value)||!normalize(card.textContent).includes(normalize(search.value.trim()));
    if(!card.hidden)count++;
  }
  document.querySelector('#gamer-count').textContent=count+' produtos encontrados';
}
search.addEventListener('input',render);
category.addEventListener('change',render);
document.querySelector('#gamer-filters').hidden=false;

const pcForm=document.querySelector('#pc-builder-form');
const pcSummary=document.querySelector('#pc-summary');
const pcWhatsapp=document.querySelector('#pc-whatsapp');
function updatePC(){
  const choices=[...pcForm.querySelectorAll('select[data-label]')].map(el=>[el.dataset.label,el.value]);
  const details=pcForm.querySelector('#pc-details').value.trim();
  if(details)choices.push(['Jogos ou programas',details]);
  pcSummary.replaceChildren(...choices.map(([label,value])=>{
    const row=document.createElement('div');
    const title=document.createElement('dt');
    const description=document.createElement('dd');
    title.textContent=label;
    description.textContent=value;
    row.append(title,description);
    return row;
  }));
  const message=['Olá, Loja Gamer! Quero montar um PC personalizado e receber um orçamento.',...choices.map(([label,value])=>label+': '+value),'Por favor, confirme a compatibilidade, disponibilidade, prazo, frete e valor final.'].join('\n');
  pcWhatsapp.href='https://wa.me/5562981036811?text='+encodeURIComponent(message);
}
pcForm.addEventListener('input',updatePC);
pcForm.addEventListener('change',updatePC);
pcForm.addEventListener('reset',()=>queueMicrotask(updatePC));
pcForm.addEventListener('submit',event=>event.preventDefault());
updatePC();
pcForm.hidden=false;
pcSummary.hidden=false;
