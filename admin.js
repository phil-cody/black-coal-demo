'use strict';
(() => {
  const catalog=window.BlackCoalCatalog;
  const $=(selector,root=document)=>root.querySelector(selector);
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const content=$('#admin-content'),dialog=$('#confirm-dialog');
  let products=catalog.read(),query='',category='all',status='all',confirmation=null,previousFocus=null,undo=null,toastTimer,disposeImageEditor=null;
  const trash='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>';
  function toast(message,canUndo=false) {
    $('#toast-message').textContent=message;
    $('#undo-delete').hidden=!canUndo;
    $('#admin-toast').hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{$('#admin-toast').hidden=true;},canUndo?12000:5000);
  }
  function confirmAction(title,message,label,callback) {
    previousFocus=document.activeElement;
    $('#confirm-title').textContent=title;
    $('#confirm-message').textContent=message;
    $('#confirm-accept').textContent=label;
    confirmation=callback;
    dialog.showModal();
    $('#confirm-cancel').focus();
  }
  function cancelConfirmation() { dialog.close();confirmation=null;if(previousFocus?.isConnected)previousFocus.focus(); }
  $('#confirm-cancel').onclick=cancelConfirmation;
  dialog.addEventListener('cancel',event=>{event.preventDefault();cancelConfirmation();});
  $('#confirm-accept').onclick=()=>{
    const callback=confirmation;
    dialog.close();confirmation=null;
    callback?.();
  };
  $('#dismiss-toast').onclick=()=>{$('#admin-toast').hidden=true;};
  function save(next,message,canUndo=false) {
    try { catalog.save(next);products=catalog.read();if(message)toast(message,canUndo);return true; }
    catch(error) { toast(error.message);return false; }
  }
  function filtered() {
    return products.filter(p=>(category==='all'||p.category===category)&&(status==='all'||p.visible===(status==='published'))&&`${p.name} ${p.description} ${catalog.categories[p.category]}`.toLowerCase().includes(query));
  }
  function renderRows() {
    const rows=filtered(),total=products.length,published=products.filter(p=>p.visible).length;
    $('#catalog-summary').textContent=`Всего: ${total} · опубликовано: ${published} · скрыто: ${total-published}`;
    $('#result-total').textContent=`Найдено товаров: ${rows.length}`;
    $('#clear-filters').hidden=!query&&category==='all'&&status==='all';
    $('#product-rows').innerHTML=rows.map(p=>`<tr><td><div class="product-cell"><img class="product-thumb" src="${escape(catalog.imageSource(p))}" data-photo="${escape(p.photo||'')}" alt="" width="66" height="66"><div><a class="product-name" href="#edit=${encodeURIComponent(p.id)}">${escape(p.name)}</a><div class="product-type">${escape(p.type)}</div></div></div></td><td>${catalog.categories[p.category]}</td><td><span class="status ${p.visible?'published':''}">${p.visible?'Опубликован':'Скрыт'}</span></td><td><div class="row-actions"><button data-edit="${escape(p.id)}" aria-label="Изменить ${escape(p.name)}">Изменить</button><button data-toggle="${escape(p.id)}" aria-label="${p.visible?'Скрыть':'Показать'} ${escape(p.name)}">${p.visible?'Скрыть':'Показать'}</button><button class="delete-product" data-delete="${escape(p.id)}" aria-label="Удалить ${escape(p.name)}" title="Удалить">${trash}</button></div></td></tr>`).join('');
    catalog.hydrateImages($('#product-rows'));
    $('#table-panel').hidden=rows.length===0;
    $('#empty-state').hidden=rows.length!==0;
    $('#empty-title').textContent=total?'Ничего не нашлось':'Добавьте первый товар';
    $('#empty-description').textContent=total?'Измените запрос или сбросьте фильтры.':'Заполните название и описание, выберите категорию и опубликуйте товар.';
    $('#empty-reset').hidden=total===0;
    $('#empty-add').hidden=total!==0;
  }
  function list() {
    document.title='Товары — BLACK COAL';
    content.innerHTML=`<div class="page-header"><div><div class="eyebrow">BLACK COAL / ТОВАРЫ</div><h1>Каталог товаров</h1><p id="catalog-summary"></p></div><a class="button primary" href="#new"><span class="plus" aria-hidden="true">+</span>Добавить товар</a></div><div class="toolbar"><label class="control">Поиск<input id="admin-search" type="search" placeholder="Название или описание" value="${escape(query)}" autocomplete="off"></label><label class="control">Категория<select id="category-filter"><option value="all">Все категории</option>${Object.entries(catalog.categories).map(([key,value])=>`<option value="${key}" ${category===key?'selected':''}>${value}</option>`).join('')}</select></label><label class="control">Публикация<select id="status-filter"><option value="all">Все товары</option><option value="published" ${status==='published'?'selected':''}>Опубликованные</option><option value="hidden" ${status==='hidden'?'selected':''}>Скрытые</option></select></label></div><div class="results-bar"><span id="result-total" aria-live="polite"></span><button id="clear-filters" class="reset-search">Сбросить фильтры</button></div><div class="table-panel" id="table-panel"><table class="product-table"><thead><tr><th scope="col">Товар</th><th scope="col">Категория</th><th scope="col">Публикация</th><th scope="col"><span class="actions-title">Действия</span></th></tr></thead><tbody id="product-rows"></tbody></table></div><div class="table-panel empty" id="empty-state" hidden><h2 id="empty-title"></h2><p id="empty-description"></p><button class="button secondary" id="empty-reset">Показать все товары</button><a href="#new" class="button primary" id="empty-add">Добавить товар</a></div>`;
    renderRows();
    $('#admin-search').oninput=event=>{query=event.target.value.trim().toLowerCase();renderRows();};
    $('#category-filter').onchange=event=>{category=event.target.value;renderRows();};
    $('#status-filter').onchange=event=>{status=event.target.value;renderRows();};
    const reset=()=>{query='';category='all';status='all';list();};
    $('#clear-filters').onclick=reset;$('#empty-reset').onclick=reset;
  }
  async function prepareImage(file) {
    if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Выберите изображение JPG, PNG или WebP');
    if(file.size>10*1024*1024)throw new Error('Размер файла должен быть не больше 10 МБ');
    const bitmap=await createImageBitmap(file).catch(()=>{throw new Error('Не удалось открыть изображение. Попробуйте другой файл.');});
    try {
      if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40000000)throw new Error('Изображение слишком большое. Используйте файл до 40 мегапикселей.');
      const scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const context=canvas.getContext('2d');
      if(!context)throw new Error('Не удалось обработать изображение');
      context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.86));
      if(!blob)throw new Error('Не удалось подготовить изображение');
      return blob;
    } finally { bitmap.close(); }
  }
  function edit(id) {
    const existing=id?products.find(p=>p.id===id):null;
    if(id&&!existing){location.hash='products';toast('Товар не найден');return;}
    const p=existing||{name:'',description:'',category:'drill',type:'Аккумуляторный',image:'drill',visible:true};
    let customPhoto=p.photo||'',photoName=p.photoName||'',pendingBlob=null,pendingUrl='',imageBusy=false,imageVersion=0;
    disposeImageEditor=()=>{imageVersion++;if(pendingUrl)URL.revokeObjectURL(pendingUrl);};
    document.title=(id?'Редактирование товара':'Новый товар')+' — BLACK COAL';
    content.innerHTML=`<a class="back-link" href="#products">К списку товаров</a><div class="edit-header"><div class="eyebrow">BLACK COAL / ТОВАРЫ</div><h1>${id?'Редактирование товара':'Новый товар'}</h1></div><div class="edit-layout"><form id="product-form" class="editor-panel"><p id="form-error" class="form-error" role="alert" hidden></p><div class="fields"><label class="field full"><span>Название <span class="required" aria-hidden="true">*</span></span><input name="name" id="product-name" required maxlength="90" value="${escape(p.name)}" placeholder="Например, аккумуляторный шуруповёрт"></label><label class="field">Категория<select name="category" id="product-category">${Object.entries(catalog.categories).map(([key,value])=>`<option value="${key}" ${p.category===key?'selected':''}>${value}</option>`).join('')}</select></label><label class="field">Питание<select name="type"><option ${p.type==='Аккумуляторный'?'selected':''}>Аккумуляторный</option><option ${p.type==='Сетевой'?'selected':''}>Сетевой</option></select></label><label class="field full"><span>Описание <span class="required" aria-hidden="true">*</span></span><textarea name="description" id="product-description" required maxlength="500" placeholder="Кратко опишите назначение инструмента">${escape(p.description)}</textarea><small>До 500 символов. Текст появится в карточке товара.</small></label><div class="field full image-field"><span>Изображение товара</span><div class="image-editor"><div class="upload-preview"><img id="upload-preview" src="${escape(catalog.imageSource(p))}" data-photo="${escape(p.photo||'')}" alt="Изображение товара" width="130" height="130"></div><div class="upload-controls"><p id="photo-name"></p><div class="image-actions"><button type="button" class="button secondary" id="choose-photo">Загрузить изображение</button><button type="button" class="remove-photo" id="remove-photo" hidden>Удалить изображение</button></div><input type="file" id="product-photo" accept="image/jpeg,image/png,image/webp" hidden><small id="image-help">JPG, PNG или WebP, до 10 МБ. Если фото не загружено, показывается иллюстрация категории.</small><p id="image-error" class="image-error" role="alert" hidden></p></div></div></div></div><label class="check"><input type="checkbox" name="visible" id="product-visible" ${p.visible?'checked':''}><span>Опубликовать товар в каталоге</span></label><div class="form-actions"><button type="submit" id="save-product" class="button black">Сохранить товар</button><a class="button secondary" href="#products">Отмена</a></div></form><aside class="preview" aria-label="Предпросмотр товара"><p class="preview-label">Предпросмотр</p><div class="preview-image"><img id="preview-image" src="${escape(catalog.imageSource(p))}" data-photo="${escape(p.photo||'')}" alt="Иллюстрация инструмента" width="210" height="210"></div><h2 id="preview-name">${escape(p.name||'Название товара')}</h2><span id="preview-status" class="status ${p.visible?'published':''}">${p.visible?'Опубликован':'Скрыт'}</span><p>Загруженное фото используется в каталоге. При его отсутствии показывается иллюстрация выбранной категории.</p></aside></div>`;
    const updatePreview=()=>{
      $('#preview-name').textContent=$('#product-name').value.trim()||'Название товара';
      const item={category:$('#product-category').value,photo:customPhoto};
      for(const image of [$('#preview-image'),$('#upload-preview')]){
        image.src=pendingUrl||catalog.imageSource(item);
        const nextId=pendingUrl?'':customPhoto;
        if(image.dataset.photo!==nextId){image.dataset.photo=nextId;delete image.dataset.photoLoaded;delete image.dataset.photoError;}
      }
      $('#photo-name').textContent=(pendingBlob||customPhoto)?(photoName||'Изображение загружено'):'Фото не загружено';
      $('#choose-photo').textContent=(pendingBlob||customPhoto)?'Заменить изображение':'Загрузить изображение';
      $('#remove-photo').hidden=!(pendingBlob||customPhoto);
      catalog.hydrateImages(content);
      const visible=$('#product-visible').checked;
      $('#preview-status').textContent=visible?'Опубликован':'Скрыт';
      $('#preview-status').classList.toggle('published',visible);
    };
    $('#product-form').addEventListener('input',event=>{if(event.target.matches('input,textarea'))event.target.setCustomValidity('');updatePreview();});
    $('#product-form').addEventListener('change',updatePreview);
    const imageForm=$('#product-form');
    const setImageBusy=busy=>{
      imageBusy=busy;
      $('#save-product').disabled=busy;$('#choose-photo').disabled=busy;$('#remove-photo').disabled=busy;
      $('#choose-photo').textContent=busy?'Подготовка изображения…':((pendingBlob||customPhoto)?'Заменить изображение':'Загрузить изображение');
    };
    $('#choose-photo').onclick=()=>$('#product-photo').click();
    $('#product-photo').onchange=async event=>{
      const file=event.target.files[0];event.target.value='';if(!file)return;
      const version=++imageVersion;
      $('#image-error').hidden=true;setImageBusy(true);
      try {
        const blob=await prepareImage(file);
        if(version!==imageVersion||!imageForm.isConnected)return;
        if(pendingUrl)URL.revokeObjectURL(pendingUrl);
        pendingBlob=blob;pendingUrl=URL.createObjectURL(blob);customPhoto='';photoName=file.name.slice(0,200);
        updatePreview();
      } catch(error){if(version===imageVersion&&imageForm.isConnected){$('#image-error').textContent=error.message;$('#image-error').hidden=false;}}
      finally {if(version===imageVersion&&imageForm.isConnected)setImageBusy(false);}
    };
    $('#remove-photo').onclick=()=>{
      imageVersion++;if(pendingUrl)URL.revokeObjectURL(pendingUrl);
      pendingBlob=null;pendingUrl='';customPhoto='';photoName='';$('#product-photo').value='';$('#image-error').hidden=true;
      updatePreview();
    };
    updatePreview();
    $('#product-form').onsubmit=async event=>{
      event.preventDefault();const form=event.currentTarget;if(imageBusy)return;
      const name=$('#product-name'),description=$('#product-description');
      name.setCustomValidity(name.value.trim()?'':'Введите название товара');
      description.setCustomValidity(description.value.trim()?'':'Введите описание товара');
      if(!form.reportValidity())return;
      const data=new FormData(form),current=catalog.read();
      if(id&&!current.some(p=>p.id===id)){toast('Товар был удалён. Обновите список.');return;}
      const next={id:id||`item-${crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2,7)}`,name:String(data.get('name')).trim(),description:String(data.get('description')).trim(),category:data.get('category'),type:data.get('type'),image:data.get('category'),visible:data.has('visible')};
      let newPhoto='';
      const saveButton=$('#save-product');saveButton.disabled=true;saveButton.textContent='Сохранение…';
      $('#choose-photo').disabled=true;$('#remove-photo').disabled=true;$('#form-error').hidden=true;
      try {
        if(pendingBlob)newPhoto=await catalog.savePhoto(pendingBlob);
        const photo=newPhoto||customPhoto;
        if(photo){next.photo=photo;next.photoName=photoName;}
        const updated=id?current.map(p=>p.id===id?next:p):[next,...current];
        catalog.save(updated);products=catalog.read();
        if(p.photo&&p.photo!==photo&&!updated.some(item=>item.photo===p.photo))catalog.removePhoto(p.photo).catch(()=>{});
        query='';category='all';status='all';location.hash='products';toast(id?'Изменения сохранены':'Товар добавлен');
      } catch(error){
        if(newPhoto)catalog.removePhoto(newPhoto).catch(()=>{});
        if(imageForm.isConnected){$('#form-error').textContent=error.message;$('#form-error').hidden=false;saveButton.disabled=false;saveButton.textContent='Сохранить товар';$('#choose-photo').disabled=false;$('#remove-photo').disabled=false;}
      }
    };
  }
  function route() {
    if(disposeImageEditor){disposeImageEditor();disposeImageEditor=null;}
    products=catalog.read();
    const hash=location.hash.slice(1);
    if(hash==='new')edit();
    else if(hash.startsWith('edit=')){try{edit(decodeURIComponent(hash.slice(5)));}catch{list();}}
    else list();
    window.scrollTo({top:0,behavior:'instant'});
    $('#admin-main').focus({preventScroll:true});
  }
  content.addEventListener('click',event=>{
    const editButton=event.target.closest('[data-edit]');
    if(editButton){location.hash=`edit=${encodeURIComponent(editButton.dataset.edit)}`;return;}
    const toggle=event.target.closest('[data-toggle]');
    if(toggle){
      const current=catalog.read(),item=current.find(p=>p.id===toggle.dataset.toggle);if(!item)return;
      if(save(current.map(p=>p.id===item.id?{...p,visible:!p.visible}:p),item.visible?'Товар скрыт с сайта':'Товар опубликован'))renderRows();
      return;
    }
    const remove=event.target.closest('[data-delete]');
    if(remove){
      const product=products.find(p=>p.id===remove.dataset.delete);if(!product)return;
      confirmAction('Удалить товар?',`«${product.name}» будет удалён из каталога. Сразу после удаления действие можно отменить.`,'Удалить',()=>{
        const current=catalog.read(),index=current.findIndex(p=>p.id===product.id);if(index<0)return;
        if(save(current.filter(p=>p.id!==product.id),'Товар удалён',true)){undo={product:current[index],index};renderRows();$('#admin-main').focus({preventScroll:true});}
      });
    }
  });
  $('#undo-delete').onclick=()=>{
    if(!undo)return;const current=catalog.read();
    if(current.some(p=>p.id===undo.product.id)){toast('Товар уже восстановлен');return;}
    current.splice(Math.min(undo.index,current.length),0,undo.product);
    if(save(current,'Товар восстановлен')){undo=null;if($('#product-rows'))renderRows();}
  };
  $('#reset-catalog').onclick=()=>confirmAction('Восстановить примеры?','Текущий каталог в этом браузере будет заменён восемью исходными товарами.','Восстановить',()=>{
    if(save(catalog.defaults(),'Примеры восстановлены')){undo=null;query='';category='all';status='all';if(location.hash==='#products'||!location.hash)route();else location.hash='products';}
  });
  window.addEventListener('hashchange',route);
  window.addEventListener('storage',event=>{if(event.key===catalog.key||event.key===null){products=catalog.read();if($('#product-rows'))renderRows();}});
  route();
})();
