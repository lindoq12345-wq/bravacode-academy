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
