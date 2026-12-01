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
  const validPhoto = value => value === undefined || value === null || value === '' || (typeof value === 'string' && /^photo-[a-z0-9-]+$/i.test(value));
  function valid(items) {
    return Array.isArray(items) && items.every(p => p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.description === 'string' && Object.hasOwn(categories,p.category) && Object.hasOwn(categories,p.image) && typeof p.visible === 'boolean' && validPhoto(p.photo) && (p.photoName === undefined || typeof p.photoName === 'string')) && new Set(items.map(p=>p.id)).size === items.length;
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
  const photoUrls=new Map(),photoLoads=new Map();
  const blankImage='data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
  let photoDatabase;
  function openPhotos() {
    if(!photoDatabase)photoDatabase=new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(new Error('Хранилище изображений недоступно в этом браузере'));return;}
      const request=window.indexedDB.open('black-coal-media',1);
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('photos'))request.result.createObjectStore('photos');};
      request.onsuccess=()=>{
        const database=request.result;
        database.onversionchange=()=>{database.close();photoDatabase=null;};
        resolve(database);
      };
      request.onerror=()=>{photoDatabase=null;reject(new Error('Не удалось открыть хранилище изображений'));};
      request.onblocked=()=>{photoDatabase=null;reject(new Error('Закройте другие вкладки прототипа и повторите сохранение'));};
    });
    return photoDatabase;
  }
  async function photoRequest(mode,operation) {
    const database=await openPhotos();
    return new Promise((resolve,reject)=>{
      const transaction=database.transaction('photos',mode),request=operation(transaction.objectStore('photos'));
      transaction.oncomplete=()=>resolve(request.result);
      transaction.onerror=transaction.onabort=()=>reject(new Error('Не удалось сохранить или прочитать изображение. Проверьте доступное место в браузере.'));
    });
  }
  async function savePhoto(blob) {
    const id=`photo-${crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2)}`;
    await photoRequest('readwrite',store=>store.put(blob,id));
    return id;
  }
  async function photoUrl(id) {
    if(photoUrls.has(id))return photoUrls.get(id);
    if(!photoLoads.has(id)){
      const load=photoRequest('readonly',store=>store.get(id)).then(blob=>{
        if(!(blob instanceof Blob))throw new Error('Изображение не найдено в этом браузере');
        const url=URL.createObjectURL(blob);photoUrls.set(id,url);return url;
      }).finally(()=>photoLoads.delete(id));
      photoLoads.set(id,load);
    }
    return photoLoads.get(id);
  }
  async function removePhoto(id) {
    if(!id)return;
    await photoRequest('readwrite',store=>store.delete(id));
    if(photoUrls.has(id)){URL.revokeObjectURL(photoUrls.get(id));photoUrls.delete(id);}
  }
  function imageSource(product) {
    return product.photo ? (photoUrls.get(product.photo)||blankImage) : `assets/${product.category}.svg`;
  }
  function hydrateImages(root=document) {
    root.querySelectorAll('img[data-photo]').forEach(image=>{
      const id=image.dataset.photo;
      if(!id||image.dataset.photoLoaded===id)return;
      photoUrl(id).then(url=>{
        if(image.isConnected&&image.dataset.photo===id){image.src=url;image.dataset.photoLoaded=id;delete image.dataset.photoError;}
      }).catch(()=>{
        if(image.isConnected&&image.dataset.photo===id){image.alt='Изображение недоступно';image.dataset.photoError='true';}
      });
    });
  }
  window.addEventListener('pagehide',event=>{if(!event.persisted){photoUrls.forEach(url=>URL.revokeObjectURL(url));photoUrls.clear();}});
  window.BlackCoalCatalog = Object.freeze({key,categories,defaults,read,save,subscribe,imageSource,hydrateImages,savePhoto,removePhoto});
})();
