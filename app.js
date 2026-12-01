'use strict';
(() => {
  const $ = (q, root = document) => root.querySelector(q);
  const $$ = (q, root = document) => [...root.querySelectorAll(q)];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const categories = {drill:'Шуруповёрты',grinder:'Болгарки',hammer:'Перфораторы',saw:'Пилы'};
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
  const storage = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { toast('Сохранение в браузере недоступно. Изменения останутся до закрытия страницы.'); return false; } }
  };
  const stored = storage.get('black-coal-products-v1', null);
  let products = Array.isArray(stored) && stored.every(p => p && typeof p.id==='string' && typeof p.name==='string' && p.category in categories && ['drill','grinder','hammer','saw'].includes(p.image)) ? stored : structuredClone(initial);
  let filter = 'all', query = '', expanded = false, buyMode = 'retail', lastFocus = null;
  let requests = storage.get('black-coal-requests-v1', []);
  if (!Array.isArray(requests)) requests = [];
  const modal = $('#modal'), body = $('#modal-body');
  let toastTimer;
  function toast(message) { $('#toast').textContent = message; $('#toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 3800); }
  function render() {
    const all = products.filter(p => p.visible && (filter==='all'||p.category===filter) && `${p.name} ${p.description} ${categories[p.category]}`.toLowerCase().includes(query));
    const displayed = expanded || filter!=='all' || query ? all : all.slice(0,4);
    $('#result-count').textContent = `Показано ${displayed.length} из ${all.length}`;
    $('#products').innerHTML = displayed.map(p => `<article class="product-card"><button class="product-image" data-product="${escape(p.id)}" aria-label="Подробнее: ${escape(p.name)}"><img src="assets/${p.image}.svg" alt="${escape(p.name)}" loading="lazy"></button><div class="product-content"><div class="product-category">${categories[p.category]}</div><h3>${escape(p.name)}</h3><p>${escape(p.description)}</p><div class="product-footer"><span>Цена по запросу</span><button class="product-detail" data-product="${escape(p.id)}" aria-label="Подробнее: ${escape(p.name)}">Подробнее</button></div></div></article>`).join('');
    $('#empty').hidden = all.length > 0;
    $('#show-more').hidden = expanded || filter!=='all' || !!query || all.length<=4;
    $('#more-count').textContent = `(${all.length})`;
    $('#reset-search').hidden = !query && filter==='all';
    $$('.filter').forEach(button => { const active=button.dataset.filter===filter; button.classList.toggle('active',active); button.setAttribute('aria-pressed',String(active)); });
  }
  function resetSearch() { filter='all'; query=''; expanded=false; $('#search').value=''; render(); }
  function open(html, label='BLACK COAL') { if(!modal.open) lastFocus=document.activeElement; $('#modal-label').textContent=label; body.innerHTML=html; if(!modal.open)modal.showModal(); modal.scrollTop=0; const heading=$('h2,h3',body); if(heading){heading.tabIndex=-1; heading.focus({preventScroll:true});} }
  function close() { modal.close(); if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true}); }
  $('#close-modal').addEventListener('click',close);
  modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
  modal.addEventListener('cancel',e=>{e.preventDefault();close();});
  function productDetail(id) {
    const p=products.find(p=>p.id===id); if(!p)return;
    open(`<div class="detail-grid"><img src="assets/${p.image}.svg" alt="${escape(p.name)}"><div><div class="eyebrow dark">${categories[p.category]}</div><h3>${escape(p.name)}</h3><p>${escape(p.description)}</p><dl><div><dt>Тип питания</dt><dd>${escape(p.type)}</dd></div><div><dt>Стоимость</dt><dd>По запросу</dd></div></dl><button class="button yellow wide" id="detail-buy">Узнать, где купить</button></div></div>`,'КАТАЛОГ BLACK COAL');
    $('#detail-buy').onclick=()=>requestForm('purchase',p.name);
  }
  const formTitles={purchase:'Уточнить наличие',service:'Обратиться в сервис',partner:'Стать партнёром',contact:'Связаться с нами',wholesale:'Запрос для оптового отдела'};
  const formDescriptions={purchase:'Укажите инструмент и ваш город. Менеджер сможет подобрать вариант покупки.',service:'Укажите название инструмента и опишите ваш вопрос.',partner:'Расскажите о компании и интересующем ассортименте.',contact:'Оставьте ваши контакты и вопрос.',wholesale:'Опишите интересующий ассортимент и ориентировочный объём.'};
  function requestForm(kind='contact',product='') {
    open(`<h2 class="modal-title">${formTitles[kind]}</h2><p class="modal-desc">${formDescriptions[kind]}</p><form id="request-form"><div class="form-grid"><label class="field">Ваше имя<input name="name" autocomplete="name" required maxlength="80" placeholder="Как к вам обращаться"></label><label class="field">Электронная почта<input type="email" name="email" autocomplete="email" required maxlength="150" placeholder="name@company.ru"></label><label class="field">${kind==='partner'||kind==='wholesale'?'Компания':'Город'}<input name="company" maxlength="120" value="${kind==='purchase'?escape($('#city').value):''}" placeholder="${kind==='partner'||kind==='wholesale'?'Название организации':'Ваш город'}"></label><label class="field">Инструмент<input name="product" maxlength="160" value="${escape(product)}" placeholder="Название или категория"></label><label class="field full">Ваш вопрос<textarea name="message" required maxlength="2000" placeholder="Расскажите подробнее"></textarea></label></div><label class="check"><input type="checkbox" name="consent" required><span>Согласен на обработку указанных данных для ответа на обращение.</span></label><p class="form-note">Форма сохраняет обращение только в этом браузере. Письмо менеджеру не отправляется. Используйте тестовые контакты.</p><button class="button black" type="submit">Сохранить обращение</button></form>`, 'ОБРАЩЕНИЕ В BLACK COAL');
    $('#request-form').onsubmit=e=>{
      e.preventDefault(); const f=e.currentTarget; if(!f.reportValidity())return; const data=Object.fromEntries(new FormData(f));
      const record={id:`BC-${Date.now().toString(36).toUpperCase()}`,kind,name:data.name,email:data.email,company:data.company,product:data.product,message:data.message,date:new Date().toISOString()};
      requests.unshift(record);requests=requests.slice(0,50); const saved=storage.set('black-coal-requests-v1',requests);
      open(`<div class="success-mark" aria-hidden="true">✓</div><h2 class="modal-title">${saved?'Обращение сохранено':'Обращение подготовлено'}</h2><p class="modal-desc">Номер ${escape(record.id)}. ${saved?'Данные сохранены в этом браузере.':'Постоянное сохранение недоступно; данные доступны до закрытия страницы.'} Отправка менеджеру не выполнялась. Обращение доступно в разделе «Мои запросы» оптового кабинета.</p><div class="success-actions"><button class="button black" id="view-requests">Мои запросы</button><button class="button outline" id="done">Продолжить просмотр</button></div>`,'BLACK COAL');
      $('#view-requests').onclick=()=>portal('requests');$('#done').onclick=close;
    };
  }
  function download(filename,text,type='text/plain;charset=utf-8') { const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000); }
  function portal(tab='materials') {
    open(`<div class="portal-head"><div><div class="small-label">BLACK COAL · ПАРТНЁРАМ</div><h2 class="modal-title" style="margin-top:12px">Кабинет партнёра</h2></div><button class="button yellow" id="new-wholesale">Новый запрос</button></div><div class="portal-tabs"><button data-tab="materials" class="${tab==='materials'?'active':''}">Материалы</button><button data-tab="requests" class="${tab==='requests'?'active':''}">Мои запросы (${requests.length})</button></div><div id="portal-content"></div>`,'ОПТОВЫЙ КАБИНЕТ');
    $('#new-wholesale').onclick=()=>requestForm('wholesale');$$('[data-tab]',body).forEach(b=>b.onclick=()=>portal(b.dataset.tab));
    if(tab==='materials'){
      $('#portal-content').innerHTML='<div class="document-row"><div><h4>Ассортимент каталога</h4><p>Названия, категории и тип питания · CSV</p></div><button class="button outline" id="download-catalog">Скачать</button></div><div class="document-row"><div><h4>Условия сотрудничества</h4><p>Запросите информацию для вашей компании.</p></div><button class="button outline" id="request-terms">Запросить</button></div><p class="form-note">Экран показывает структуру кабинета. Авторизация и закрытые оптовые цены в прототипе отсутствуют.</p>';
      $('#download-catalog').onclick=()=>{ const csvCell=v=>{const raw=String(v),safe=/^[\s]*[=+\-@]/.test(raw)?"'"+raw:raw;return '"'+safe.replace(/"/g,'""')+'"';};download('black-coal-assortment-example.csv','\uFEFF'+[['Название','Категория','Питание'],...products.filter(p=>p.visible).map(p=>[p.name,categories[p.category],p.type])].map(row=>row.map(csvCell).join(';')).join('\r\n'),'text/csv;charset=utf-8'); };
      $('#request-terms').onclick=()=>requestForm('partner');
    }else{
      $('#portal-content').innerHTML=requests.length?requests.map(r=>`<article class="request-row"><div><strong>${escape(r.id)} · ${escape(formTitles[r.kind]||'Обращение')}</strong><span class="request-state">Сохранено локально</span></div><p>${escape(r.product||r.company||'Общий вопрос')}<br>${escape(r.message)}</p><div class="small-label">${escape(new Date(r.date).toLocaleDateString('ru-RU'))}</div></article>`).join('')+'<button class="text-button" id="clear-requests" style="margin-top:20px">Удалить локальные обращения</button>':'<h3>Пока нет запросов</h3><p class="muted">Создайте запрос с помощью кнопки «Новый запрос».</p>';
      if($('#clear-requests'))$('#clear-requests').onclick=()=>{requests=[];storage.set('black-coal-requests-v1',requests);portal('requests');};
    }
  }
  const articles={
    choose:{title:'С чего начать выбор шуруповёрта',content:'<p>Начните с задач: сборка мебели, монтаж крепежа или сверление требуют разного подхода к выбору инструмента. Запишите, с какими материалами и как часто вы планируете работать.</p><h3>Сравните удобство и комплектацию</h3><p>Обратите внимание на хват, массу, способ питания и комплект поставки. Уточните, входят ли аккумулятор и зарядное устройство, если выбираете аккумуляторную модель.</p><h3>Проверьте характеристики модели</h3><p>Опирайтесь на документацию конкретного изделия. Назначение, допустимая оснастка и условия эксплуатации должны подходить вашим задачам.</p>'},
    start:{title:'Подготовьте инструмент к работе',content:'<p>Перед использованием прочитайте руководство именно вашей модели. Инструкции производителя определяют допустимые режимы, оснастку и меры безопасности.</p><h3>Осмотрите инструмент</h3><p>Проверьте целостность корпуса, кабеля или аккумулятора. При повреждениях не используйте инструмент и обратитесь в сервис.</p><h3>Подготовьте рабочее место</h3><p>Используйте предусмотренные производителем средства защиты, закрепите заготовку и убедитесь, что условия работы соответствуют руководству. Заменяйте оснастку только при безопасно отключённом питании.</p>'},
    care:{title:'Уход начинается с инструкции',content:'<p>Порядок очистки, хранения и обслуживания зависит от модели. Начните с руководства производителя и соблюдайте указанные ограничения.</p><h3>Храните в подходящих условиях</h3><p>Берегите инструмент от влаги и повреждений. Температурные условия хранения аккумуляторов и зарядки уточняйте в документации.</p><h3>Не откладывайте диагностику</h3><p>Если появились необычные звуки, перегрев или повреждения, прекратите работу и обратитесь в сервис. Самостоятельная разборка может быть небезопасной.</p>'}
  };
  function admin() {
    open(`<h2 class="modal-title">Управление каталогом</h2><p class="modal-desc">Добавляйте, редактируйте и скрывайте товары. Изменения видны в каталоге и сохраняются в текущем браузере.</p><div class="admin-toolbar"><button class="button black" id="add-product">Добавить товар</button><button class="button outline" id="reset-products">Восстановить примеры</button></div><div class="admin-list">${products.map(p=>`<div class="admin-row"><div><p>${escape(p.name)}</p><small>${categories[p.category]} · ${p.visible?'Показан':'Скрыт'}</small></div><div class="admin-buttons"><button data-edit="${escape(p.id)}">Изменить</button><button data-toggle="${escape(p.id)}">${p.visible?'Скрыть':'Показать'}</button><button data-delete="${escape(p.id)}" aria-label="Удалить ${escape(p.name)}">Удалить</button></div></div>`).join('')}</div><p class="form-note">Это локальная демонстрация редактирования. Серверная CMS и разграничение доступа реализуются в рабочей версии.</p>`,'РЕДАКТОР КАТАЛОГА');
    $('#add-product').onclick=()=>editProduct();$('#reset-products').onclick=()=>{products=structuredClone(initial);saveProducts();admin();toast('Примеры восстановлены');};
    $$('[data-edit]',body).forEach(b=>b.onclick=()=>editProduct(b.dataset.edit));
    $$('[data-toggle]',body).forEach(b=>b.onclick=()=>{const p=products.find(p=>p.id===b.dataset.toggle);p.visible=!p.visible;saveProducts();admin();});
    $$('[data-delete]',body).forEach(b=>b.onclick=()=>{products=products.filter(p=>p.id!==b.dataset.delete);saveProducts();admin();toast('Товар удалён. Примеры можно восстановить.');});
  }
  function saveProducts(){storage.set('black-coal-products-v1',products);render();}
  function editProduct(id) {
    const p=products.find(p=>p.id===id)||{name:'',category:'drill',description:'',type:'Аккумуляторный',visible:true};
    open(`<h2 class="modal-title">${id?'Редактировать товар':'Новый товар'}</h2><form id="edit-form"><div class="form-grid"><label class="field full">Название<input name="name" required maxlength="90" value="${escape(p.name)}"></label><label class="field">Категория<select name="category">${Object.entries(categories).map(([k,v])=>`<option value="${k}" ${p.category===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="field">Питание<select name="type"><option ${p.type==='Аккумуляторный'?'selected':''}>Аккумуляторный</option><option ${p.type==='Сетевой'?'selected':''}>Сетевой</option></select></label><label class="field full">Описание<textarea name="description" required maxlength="500">${escape(p.description)}</textarea></label></div><label class="check"><input type="checkbox" name="visible" ${p.visible?'checked':''}><span>Показывать в каталоге</span></label><p class="form-note">Иллюстрация выбирается автоматически по категории.</p><div class="success-actions"><button class="button black" type="submit">Сохранить товар</button><button class="button outline" id="cancel-edit" type="button">Назад</button></div></form>`,'РЕДАКТОР КАТАЛОГА');
    $('#cancel-edit').onclick=admin;$('#edit-form').onsubmit=e=>{e.preventDefault();if(!e.currentTarget.reportValidity())return;const f=new FormData(e.currentTarget),name=String(f.get('name')).trim(),description=String(f.get('description')).trim();if(!name||!description){toast('Заполните название и описание');return;}const next={id:id||`item-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,name,description,category:f.get('category'),type:f.get('type'),image:f.get('category'),visible:f.has('visible')};if(id)products=products.map(q=>q.id===id?next:q);else products.unshift(next);saveProducts();admin();toast('Товар сохранён');};
  }
  document.addEventListener('click',e=>{
    const product=e.target.closest('[data-product]');if(product){productDetail(product.dataset.product);return;}
    const action=e.target.closest('[data-action]');if(action){const kind=action.dataset.action;kind==='portal'?portal():requestForm(kind);return;}
    const article=e.target.closest('[data-article]');if(article){const a=articles[article.dataset.article];open(`<article class="article-body"><div class="eyebrow dark">ПОЛЕЗНО ЗНАТЬ</div><h2 class="modal-title" style="margin-top:18px">${a.title}</h2>${a.content}</article>`,'ЖУРНАЛ BLACK COAL');}
  });
  $$('.filter').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render();});
  $('#search').oninput=e=>{query=e.target.value.trim().toLowerCase();render();};$('#reset-search').onclick=resetSearch;$('#reset-empty').onclick=resetSearch;$('#show-more').onclick=()=>{expanded=true;render();};
  $$('[data-buy]').forEach(b=>b.onclick=()=>{buyMode=b.dataset.buy;$$('[data-buy]').forEach(q=>{const a=q.dataset.buy===buyMode;q.classList.toggle('active',a);q.setAttribute('aria-pressed',String(a));});$('#buy-copy').innerHTML=buyMode==='retail'?'<h3>Подберём магазин</h3><p>Уточните модель и удобный способ связи. Получите информацию о покупке у партнёров.</p>':'<h3>Обсудим поставку</h3><p>Расскажите о компании и нужном ассортименте. Запросите условия для партнёров.</p>';$('#buy-request').textContent=buyMode==='retail'?'Запросить наличие':'Запросить оптовые условия';});
  $('#buy-request').onclick=()=>requestForm(buyMode==='retail'?'purchase':'wholesale');$('#open-admin').onclick=admin;
  $('#menu-toggle').onclick=()=>{const b=$('#menu-toggle'),isOpen=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',String(!isOpen));b.setAttribute('aria-label',isOpen?'Открыть меню':'Закрыть меню');$('#main-nav').classList.toggle('is-open',!isOpen);};
  $$('#main-nav a').forEach(a=>a.onclick=()=>{$('#menu-toggle').setAttribute('aria-expanded','false');$('#menu-toggle').setAttribute('aria-label','Открыть меню');$('#main-nav').classList.remove('is-open');});
  $('#privacy').onclick=()=>open('<h2 class="modal-title">Обработка данных</h2><p class="modal-desc">В этом прототипе введённые обращения и изменения каталога сохраняются в localStorage вашего браузера. Данные не передаются менеджерам или на сервер сайта.</p><p class="modal-desc">Обращения можно удалить в разделе «Мои запросы». Каталог можно восстановить в редакторе. Полную политику обработки данных для рабочего сайта необходимо подготовить с реквизитами оператора и выбранными каналами отправки.</p><button class="button black" id="clear-all">Очистить локальные данные</button>','ДАННЫЕ В БРАУЗЕРЕ');
  body.addEventListener('click',e=>{if(e.target.id==='clear-all'){requests=[];products=structuredClone(initial);try{localStorage.removeItem('black-coal-products-v1');localStorage.removeItem('black-coal-requests-v1');}catch{}render();close();toast('Локальные данные очищены');}});
  render();
})();
