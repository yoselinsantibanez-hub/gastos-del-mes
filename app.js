const STORAGE_KEY = 'mi-balance-data-v1';
const DEFAULTS = {
  accounts: [
    { id: 'universidad', name: 'Ahorro universidad 1', icon: '🎓', color: '#52796f', bg: '#e3eeea' },
    { id: 'universidad-2', name: 'Ahorro universidad 2', icon: '🎓', color: '#477a70', bg: '#dfebe7' },
    { id: 'personal', name: 'Ahorro personal', icon: '🌱', color: '#75945b', bg: '#ebf0e5' },
    { id: 'telefono', name: 'Teléfono', icon: '▣', color: '#596c8d', bg: '#e8ebf2' },
    { id: 'sueldo', name: 'Sueldo', icon: '◈', color: '#b17845', bg: '#f4eade' }
  ],
  categories: ['Compras', 'Comida', 'Transporte', 'Universidad', 'Teléfono', 'Salud', 'Servicios', 'Entretención', 'Otros'],
  movements: []
};

let data = loadData();
let visibleCount = 8;
let pendingConfirm = null;
const $ = (id) => document.getElementById(id);
const today = () => new Date().toLocaleDateString('en-CA');
const currentMonth = () => today().slice(0, 7);
const money = (n) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(Math.round(n || 0));
const escapeHtml = (s) => String(s ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return structuredClone(DEFAULTS);
    const accounts = saved.accounts?.length ? saved.accounts : structuredClone(DEFAULTS.accounts);
    const firstUniversity = accounts.find(a => a.id === 'universidad' || a.name === 'Ahorro universidad');
    if (firstUniversity && firstUniversity.name === 'Ahorro universidad') firstUniversity.name = 'Ahorro universidad 1';
    if (!accounts.some(a => a.id === 'universidad-2' || a.name === 'Ahorro universidad 2')) {
      accounts.splice(firstUniversity ? accounts.indexOf(firstUniversity) + 1 : 0, 0, structuredClone(DEFAULTS.accounts[1]));
    }
    return { accounts, categories: saved.categories?.length ? saved.categories : [...DEFAULTS.categories], movements: Array.isArray(saved.movements) ? saved.movements : [] };
  } catch { return structuredClone(DEFAULTS); }
}
function saveData() { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
function accountName(id) { return data.accounts.find(a => a.id === id)?.name || 'Cuenta eliminada'; }
function accountBalance(id) {
  const initialBalance = Number(data.accounts.find(a => a.id === id)?.initialBalance) || 0;
  return data.movements.reduce((sum, m) => {
    if (m.type === 'income' && m.account === id) return sum + m.amount;
    if (m.type === 'expense' && m.account === id) return sum - m.amount;
    if (m.type === 'transfer' && m.fromAccount === id) return sum - m.amount;
    if (m.type === 'transfer' && m.toAccount === id) return sum + m.amount;
    return sum;
  }, initialBalance);
}
function isInAccount(m, id) { return m.account === id || m.fromAccount === id || m.toAccount === id; }
function formatDate(date) { return new Date(`${date}T12:00:00`).toLocaleDateString('es-CL', { day: '2-digit', month: 'short' }).replace('.', ''); }
function longDate(date) { return new Date(`${date}T12:00:00`).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' }); }

function render() {
  renderSummary(); renderAccounts(); renderDaily(); fillSelects(); renderMovements(); renderSettings();
}
function renderSummary() {
  const month = $('monthFilter').value || currentMonth();
  const monthItems = data.movements.filter(m => m.date.startsWith(month));
  const income = monthItems.filter(m => m.type === 'income').reduce((s,m) => s+m.amount,0);
  const expense = monthItems.filter(m => m.type === 'expense').reduce((s,m) => s+m.amount,0);
  const total = data.accounts.reduce((s,a) => s + accountBalance(a.id), 0);
  $('totalBalance').textContent = money(total);
  $('monthIncome').textContent = money(income);
  $('monthExpense').textContent = money(expense);
  $('monthResult').textContent = money(income-expense);
  $('monthResult').style.color = income-expense < 0 ? '#ffab8a' : '#fff';
}
function renderAccounts() {
  $('accountsHint').textContent = `${data.accounts.length} ${data.accounts.length === 1 ? 'cuenta' : 'cuentas'}`;
  $('accountGrid').innerHTML = data.accounts.map((a, i) => `<article class="account-card" style="--card-color:${a.color};--card-bg:${a.bg}"><span class="account-icon">${escapeHtml(a.icon || ['●','◆','■','▲'][i%4])}</span><p>${escapeHtml(a.name)}</p><strong>${money(accountBalance(a.id))}</strong></article>`).join('');
}
function renderDaily() {
  const date = $('dailyDate').value || today();
  const items = data.movements.filter(m => m.date === date);
  const income = items.filter(m=>m.type==='income').reduce((s,m)=>s+m.amount,0);
  const expense = items.filter(m=>m.type==='expense').reduce((s,m)=>s+m.amount,0);
  $('dailyDateLabel').textContent = longDate(date);
  $('dailyIncome').textContent = `+${money(income)}`;
  $('dailyExpense').textContent = `−${money(expense)}`;
  $('dailyNet').textContent = money(income-expense);
  $('dailyNet').className = income-expense < 0 ? 'negative' : 'positive';
}
function fillSelects() {
  const accountOptions = data.accounts.map(a=>`<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}</option>`).join('');
  ['account','fromAccount','toAccount'].forEach(id => { const old=$(id).value; $(id).innerHTML=accountOptions; if ([...$(id).options].some(o=>o.value===old)) $(id).value=old; });
  const af = $('accountFilter').value; $('accountFilter').innerHTML='<option value="all">Todas las cuentas</option>'+accountOptions; $('accountFilter').value=[...$('accountFilter').options].some(o=>o.value===af)?af:'all';
  const cats = data.categories.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  const oldCat=$('category').value; $('category').innerHTML=cats; if([...$('category').options].some(o=>o.value===oldCat)) $('category').value=oldCat;
  const cf=$('categoryFilter').value; $('categoryFilter').innerHTML='<option value="all">Todas las categorías</option>'+cats; $('categoryFilter').value=[...$('categoryFilter').options].some(o=>o.value===cf)?cf:'all';
}
function filteredMovements() {
  const month=$('monthFilter').value, type=$('typeFilter').value, cat=$('categoryFilter').value, acc=$('accountFilter').value, search=$('searchFilter').value.trim().toLowerCase();
  return data.movements.filter(m => (!month || m.date.startsWith(month)) && (type==='all'||m.type===type) && (cat==='all'||m.category===cat) && (acc==='all'||isInAccount(m,acc)) && (!search||m.description.toLowerCase().includes(search))).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt));
}
function renderMovements() {
  const items=filteredMovements();
  if(!items.length){$('movementList').innerHTML='<div class="empty-state"><span>◎</span><h3>Aún no hay movimientos</h3><p>Agrega tu primer ingreso, gasto o traspaso.</p></div>';$('showMoreBtn').hidden=true;return;}
  $('movementList').innerHTML=items.slice(0,visibleCount).map(m=>{
    const typeLabel=m.type==='income'?'Ingreso':m.type==='expense'?'Gasto':'Traspaso';
    const detail=m.type==='transfer'?`${accountName(m.fromAccount)} → ${accountName(m.toAccount)}`:`${m.category} · ${accountName(m.account)}`;
    const sign=m.type==='income'?'+':m.type==='expense'?'−':'';
    const icon=m.type==='income'?'↗':m.type==='expense'?'↙':'⇄';
    return `<article class="movement-item" data-id="${m.id}" title="Toca para editar"><span class="movement-icon ${m.type}">${icon}</span><div class="movement-info"><h3>${escapeHtml(m.description)}</h3><p>${escapeHtml(detail)}</p></div><div class="movement-amount"><strong class="${m.type==='income'?'positive':m.type==='expense'?'negative':''}">${sign}${money(m.amount)}</strong><span>${formatDate(m.date)} · ${typeLabel}</span></div></article>`;
  }).join('');
  $('showMoreBtn').hidden=items.length<=visibleCount;
}
function renderSettings() {
  $('settingsAccounts').innerHTML=data.accounts.map(a=>`<span class="tag">${escapeHtml(a.name)}${data.accounts.length>1?`<button data-delete-account="${a.id}" aria-label="Eliminar ${escapeHtml(a.name)}">×</button>`:''}</span>`).join('');
  $('initialBalanceList').innerHTML=data.accounts.map(a=>`<label class="initial-balance-row"><span>${escapeHtml(a.name)}</span><div><b>$</b><input type="text" inputmode="numeric" data-initial-account="${escapeHtml(a.id)}" value="${new Intl.NumberFormat('es-CL').format(Number(a.initialBalance)||0)}" aria-label="Saldo inicial de ${escapeHtml(a.name)}"></div></label>`).join('');
  $('settingsCategories').innerHTML=data.categories.map(c=>`<span class="tag">${escapeHtml(c)}${data.categories.length>1?`<button data-delete-category="${escapeHtml(c)}" aria-label="Eliminar ${escapeHtml(c)}">×</button>`:''}</span>`).join('');
}
function setMovementType(type) {
  $('movementType').value=type;
  document.querySelectorAll('.type-tab').forEach(b=>b.classList.toggle('active',b.dataset.type===type));
  $('categoryField').hidden=type==='transfer'; $('accountField').hidden=type==='transfer'; $('transferFields').hidden=type!=='transfer';
  $('category').required=type!=='transfer'; $('account').required=type!=='transfer'; $('fromAccount').required=type==='transfer'; $('toAccount').required=type==='transfer';
  $('description').placeholder=type==='transfer'?'Ej. Pasé dinero a ahorro universidad':type==='income'?'Ej. Pago de sueldo':'Ej. Compra de supermercado';
}
function openMovement(m=null) {
  $('movementForm').reset(); $('movementId').value=m?.id||''; $('formTitle').textContent=m?'Editar movimiento':'Agregar movimiento'; $('date').value=m?.date||today(); setMovementType(m?.type||'expense');
  fillSelects(); if(m){$('amount').value=new Intl.NumberFormat('es-CL').format(m.amount);$('description').value=m.description;if(m.account)$('account').value=m.account;if(m.category)$('category').value=m.category;if(m.fromAccount)$('fromAccount').value=m.fromAccount;if(m.toAccount)$('toAccount').value=m.toAccount;}
  $('formError').textContent=''; $('movementDialog').showModal(); setTimeout(()=>$('amount').focus(),100);
}
function parseAmount(v){return Number(String(v).replace(/[^0-9]/g,''));}
function submitMovement(e){
  e.preventDefault(); const type=$('movementType').value, amount=parseAmount($('amount').value), id=$('movementId').value;
  if(!amount||amount<=0){$('formError').textContent='Escribe un monto mayor que cero.';return;}
  if(type==='transfer'&&$('fromAccount').value===$('toAccount').value){$('formError').textContent='La cuenta de origen y destino deben ser diferentes.';return;}
  const old=data.movements.find(m=>m.id===id);
  const movement={id:id||crypto.randomUUID(),type,amount,date:$('date').value,description:$('description').value.trim(),category:type==='transfer'?'Traspaso':$('category').value,account:type==='transfer'?null:$('account').value,fromAccount:type==='transfer'?$('fromAccount').value:null,toAccount:type==='transfer'?$('toAccount').value:null,createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  if(id)data.movements=data.movements.map(m=>m.id===id?movement:m);else data.movements.push(movement);
  saveData();$('movementDialog').close();render();toast(id?'Movimiento actualizado':'Movimiento guardado');
}
function editMovement(id){const m=data.movements.find(x=>x.id===id);if(!m)return;openMovement(m);const existing=document.querySelector('#movementForm .delete-edit');if(existing)existing.remove();const btn=document.createElement('button');btn.type='button';btn.className='danger-button full delete-edit';btn.style.marginTop='8px';btn.textContent='Eliminar movimiento';btn.onclick=()=>confirmAction('¿Eliminar movimiento?','Esta acción no se puede deshacer.',()=>{data.movements=data.movements.filter(x=>x.id!==id);saveData();$('movementDialog').close();render();toast('Movimiento eliminado');});$('movementForm').appendChild(btn);}
function confirmAction(title,text,action){$('confirmTitle').textContent=title;$('confirmText').textContent=text;pendingConfirm=action;$('confirmDialog').showModal();}
function addAccount(name){const id=`cuenta-${Date.now()}`;const colors=[['#6b7280','#eceef0'],['#956b78','#f2e8eb'],['#487c83','#e3eff0'],['#8a754b','#f3eee1']][data.accounts.length%4];data.accounts.push({id,name,icon:'●',color:colors[0],bg:colors[1],initialBalance:0});saveData();render();}
function removeAccount(id){if(data.movements.some(m=>isInAccount(m,id))){toast('No se puede eliminar: tiene movimientos');return;}data.accounts=data.accounts.filter(a=>a.id!==id);saveData();render();}
function removeCategory(cat){if(data.movements.some(m=>m.category===cat)){toast('No se puede eliminar: está en uso');return;}data.categories=data.categories.filter(c=>c!==cat);saveData();render();}
function exportCSV(){
  const month=$('monthFilter').value||currentMonth(), items=data.movements.filter(m=>m.date.startsWith(month)).sort((a,b)=>a.date.localeCompare(b.date));
  if(!items.length){toast('No hay movimientos en ese mes');return;}
  const rows=[['Fecha','Tipo','Categoría','Descripción','Cuenta','Cuenta origen','Cuenta destino','Monto CLP','Impacto en balance']];
  items.forEach(m=>rows.push([m.date,m.type==='income'?'Ingreso':m.type==='expense'?'Gasto':'Traspaso',m.category,m.description,m.account?accountName(m.account):'',m.fromAccount?accountName(m.fromAccount):'',m.toAccount?accountName(m.toAccount):'',m.amount,m.type==='income'?m.amount:m.type==='expense'?-m.amount:0]));
  const csv='\ufeff'+rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\r\n');downloadBlob(csv,`mi-balance-${month}.csv`,'text/csv;charset=utf-8');toast('CSV mensual descargado');
}
function downloadBlob(content,name,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),500);}
function backup(){downloadBlob(JSON.stringify({...data,exportedAt:new Date().toISOString()},null,2),`mi-balance-copia-${today()}.json`,'application/json');toast('Copia guardada');}
function restore(file){const reader=new FileReader();reader.onload=()=>{try{const restored=JSON.parse(reader.result);if(!Array.isArray(restored.accounts)||!Array.isArray(restored.categories)||!Array.isArray(restored.movements))throw new Error();data={accounts:restored.accounts,categories:restored.categories,movements:restored.movements};saveData();render();$('settingsDialog').close();toast('Copia restaurada');}catch{toast('El archivo no es una copia válida');}};reader.readAsText(file);}
let toastTimer;function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2400);}

function init(){
  $('monthFilter').value=currentMonth();$('dailyDate').value=today();render();
  $('addBtn').onclick=()=>{document.querySelector('.delete-edit')?.remove();openMovement();};$('settingsBtn').onclick=()=>$('settingsDialog').showModal();
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());document.querySelectorAll('.type-tab').forEach(b=>b.onclick=()=>setMovementType(b.dataset.type));
  $('movementForm').onsubmit=submitMovement;$('amount').oninput=e=>{const n=parseAmount(e.target.value);e.target.value=n?new Intl.NumberFormat('es-CL').format(n):'';};
  $('monthFilter').onchange=()=>{visibleCount=8;renderSummary();renderMovements();};$('dailyDate').onchange=renderDaily;
  ['typeFilter','categoryFilter','accountFilter'].forEach(id=>$(id).onchange=()=>{visibleCount=8;renderMovements();});$('searchFilter').oninput=()=>{visibleCount=8;renderMovements();};
  $('toggleFilters').onclick=()=>{$('filters').hidden=!$('filters').hidden;$('toggleFilters').textContent=$('filters').hidden?'Filtrar':'Ocultar';};$('showMoreBtn').onclick=()=>{visibleCount+=8;renderMovements();};
  $('movementList').onclick=e=>{const row=e.target.closest('.movement-item');if(row)editMovement(row.dataset.id);};$('exportBtn').onclick=exportCSV;
  $('accountForm').onsubmit=e=>{e.preventDefault();const name=$('newAccount').value.trim();if(name&&!data.accounts.some(a=>a.name.toLowerCase()===name.toLowerCase())){addAccount(name);$('newAccount').value='';}};
  $('categoryForm').onsubmit=e=>{e.preventDefault();const name=$('newCategory').value.trim();if(name&&!data.categories.some(c=>c.toLowerCase()===name.toLowerCase())){data.categories.push(name);saveData();render();$('newCategory').value='';}};
  $('settingsAccounts').onclick=e=>{const id=e.target.dataset.deleteAccount;if(id)confirmAction('¿Eliminar cuenta?','Solo puede eliminarse si no tiene movimientos.',()=>removeAccount(id));};
  $('initialBalanceList').oninput=e=>{if(e.target.dataset.initialAccount){const n=parseAmount(e.target.value);e.target.value=n?new Intl.NumberFormat('es-CL').format(n):'';}};
  $('initialBalanceList').onchange=e=>{const id=e.target.dataset.initialAccount;if(!id)return;const account=data.accounts.find(a=>a.id===id);if(account){account.initialBalance=parseAmount(e.target.value)||0;saveData();renderSummary();renderAccounts();toast('Saldo inicial actualizado');}};
  $('settingsCategories').onclick=e=>{const cat=e.target.dataset.deleteCategory;if(cat)confirmAction('¿Eliminar categoría?','Solo puede eliminarse si no está en uso.',()=>removeCategory(cat));};
  $('confirmCancel').onclick=()=>{$('confirmDialog').close();pendingConfirm=null;};$('confirmAccept').onclick=()=>{const action=pendingConfirm;$('confirmDialog').close();pendingConfirm=null;action?.();};
  $('backupBtn').onclick=backup;$('restoreInput').onchange=e=>e.target.files[0]&&restore(e.target.files[0]);$('deleteAllBtn').onclick=()=>confirmAction('¿Borrar todos los movimientos?','Las cuentas y categorías se conservarán. Guarda una copia antes si la necesitas.',()=>{data.movements=[];saveData();render();$('settingsDialog').close();toast('Movimientos eliminados');});
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js?v=4').catch(()=>{});
}
init();
