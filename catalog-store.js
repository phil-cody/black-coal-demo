'use strict';
(() => {
  const key = 'black-coal-products-v1';
  const categories = Object.freeze({drill:'Шуруповёрты',grinder:'Болгарки',hammer:'Перфораторы',saw:'Пилы'});
  const initial = [
    {id:'drill-cordless',name:'Аккумуляторный шуруповёрт',category:'drill',description:'Для сборки, монтажа и работы с крепежом.',type:'Аккумуляторный',image:'drill',visible:true},
    {id:'grinder',name:'Углошлифовальная машина',category:'grinder',description:'Для задач по резке и обработке материалов.',type:'Сетевой',image:'grinder',visible:true},
    {id:'hammer',name:'Сетевой перфоратор',category:'hammer',description:'Для сверления с ударом в ремонтных работах.',type:'Сетевой',image:'hammer',visible:true},
    {id:'saw-circular',name:'Дисковая пила',category:'saw',description:'Для прямого распила заготовок в мастерской.',type:'Сетевой',image:'saw',visible:true},
    {id:'drill-driver',name:'Дрель-шуруповёрт',category:'drill',description:'Для сверления и повседневных монтажных задач.',type:'Аккумуляторный',image:'drill',visible:true},
    {id:'grinder-cordless',name:'Аккумуляторная болгарка',category:'grinder',description:'Для работы там, где важна свобода перемещения.',type:'Аккумуляторный',image:'grinder',visible:true},
    {id:'hammer-compact',name:'Компактный перфоратор',category:'hammer',description:'Для монтажных и ремонтных задач.',type:'Сетевой',image:'hammer',visible:true},
    {id:'saw-workshop',name:'Пила для мастерской',category:'saw',description:'Для подготовки деталей и работы с заготовками.',type:'Сетевой',image:'saw',visible:true}
  ];
  const defaults = () => structuredClone(initial);
  function valid(items) {
    return Array.isArray(items) && items.every(p => p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.description === 'string' && Object.hasOwn(categories,p.category) && Object.hasOwn(categories,p.image) && typeof p.visible === 'boolean') && new Set(items.map(p=>p.id)).size === items.length;
  }
  function read() {
    try { const value=JSON.parse(localStorage.getItem(key)); return valid(value)?value:defaults(); }
    catch { return defaults(); }
  }
  function save(items) {
    if(!valid(items)) throw new Error('Проверьте данные товаров');
    try { localStorage.setItem(key,JSON.stringify(items)); }
    catch { throw new Error('Браузер не разрешил сохранение. Изменения не записаны.'); }
    window.dispatchEvent(new Event('black-coal:catalog'));
  }
  function subscribe(callback) {
    window.addEventListener('storage',e=>{if(e.key===key||e.key===null)callback(read());});
    window.addEventListener('black-coal:catalog',()=>callback(read()));
  }
  window.BlackCoalCatalog = Object.freeze({key,categories,defaults,read,save,subscribe});
})();
