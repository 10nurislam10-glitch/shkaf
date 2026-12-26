import {renderDetails} from './details.js';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const paths={
download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
doors:'M3 21V3h18v18H3Zm9-18v18M9 11v3m6-3v3',
ruler:'M2 16 16 2l6 6L8 22Z M6 12l3 3m1-7 2 2m2-6 3 3',
image:'M3 4h18v16H3Z M3 16l5-5 4 4 3-3 6 6M15 8h.2',
arrow:'M5 19 19 5M6 5h13v13',reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
close:'M5 5l14 14M5 19 19 5',
cube:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10',
orbit:'M8 7C0 8 0 16 12 16s12-8 4-9m-8 6 4 3-4 3M12 4v7'
};
function icon(el,id){el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>'}
all('i[data-i]').forEach(i=>icon(i,i.dataset.i));
const studio=$('#studio'),scene=$('#scene'),room=$('#room'),measure=$('#measure'),doors=$('#doors');
let viewer,started=false,dim=false;
function select(name){all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(name===b.dataset.view)))}
function full(on){
 studio.classList.toggle('big',on);icon($('#expand i'),on?'close':'expand');
 $('#expand').title=on?'Выйти из полноэкранного режима':'На весь экран';$('#expand').setAttribute('aria-label',$('#expand').title)
}
$('#expand').onclick=()=>full(!studio.classList.contains('big'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')full(false)});
$('#photo').onclick=()=>{room.querySelector('img').src='./interior.png?v=2';room.showModal()};
room.onclick=e=>{if(e.target===room||e.target.closest('button'))room.close()};
function changed(ids){$('#doors span').textContent=ids.length===8?'Закрыть все двери':'Открыть все двери'}
async function init(){
 if(started)return;started=true;
 try{
  const {createViewer}=await import('./viewer.js?v=2');
  viewer=await createViewer(scene,changed);
  $('#loading').hidden=true;
  all('#model button[disabled]').forEach(b=>b.disabled=false);
  doors.onclick=()=>viewer.toggleAll();
  measure.onclick=()=>{dim=!dim;viewer.setDimensions(dim);measure.setAttribute('aria-pressed',String(dim))};
  $('#reset').onclick=()=>{viewer.reset();dim=false;measure.setAttribute('aria-pressed','false');select('angle')};
  all('[data-view]').forEach(b=>b.onclick=()=>{viewer.setView(b.dataset.view);select(b.dataset.view)});
 }catch(e){
  console.error(e);scene.innerHTML='<img src="interior.png" style="display:block;width:100%;height:100%;object-fit:contain" alt="Шкаф на балконе">';
  $('#loading').hidden=true;$('.hint').textContent='3D недоступно. Откройте чертежи или обновите страницу.';
  $('.views').hidden=true;$('.actions').hidden=true;
 }
}
function route(){
 const tab=['#parts','#drawings'].includes(location.hash)?location.hash.slice(1):'model';
 full(false);
 all('.bar nav a').forEach(a=>a.hash==='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 $('#model').hidden=tab!=='model';$('#docs').hidden=tab==='model';
 if(tab==='model')init();else renderDetails($('#docs'),tab);
 window.scrollTo(0,0);
}
addEventListener('hashchange',route);route();

