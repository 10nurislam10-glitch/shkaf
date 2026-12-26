// Готовые размеры и направление волокон по листу 03.
const panels = [
  ["K1", "Дно, основание антресоли, крышка", 1300, 578, 25, 3, "Передний торец 1300", "По ширине"],
  ["K2", "Боковины и стойка снизу", 2025, 578, 20, 3, "Передний торец 2025", "По высоте"],
  ["K3", "Боковины и стойка антресоли", 400, 578, 20, 3, "Передний торец 400", "По высоте"],
  ["K4", "Полка справа", 940, 568, 25, 1, "Передний торец 940", "По ширине"],
  ["K5", "Полки слева", 300, 568, 25, 3, "Передний торец 300", "По ширине"],
  ["B1", "Задник нижний слева", 2025, 300, 10, 1, "Без кромки", "По высоте"],
  ["B2", "Задник нижний справа", 2025, 940, 10, 1, "Без кромки", "По высоте"],
  ["B3", "Задник верхний слева", 400, 300, 10, 1, "Без кромки", "По высоте"],
  ["B4", "Задник верхний справа", 400, 940, 10, 1, "Без кромки", "По высоте"],
  ["F1", "Антресоль слева", 446, 326, 20, 1, "Все четыре торца", "По высоте"],
  ["F2", "Антресоль в центре", 476, 446, 20, 1, "Все четыре торца", "По ширине"],
  ["F3", "Антресоль справа", 486, 446, 20, 1, "Все четыре торца", "По ширине"],
  ["F4", "Пенал слева", 2048, 326, 20, 1, "Все четыре торца", "По высоте"],
  ["F5 / F7", "Правый блок, левые створки", 1022, 476, 20, 2, "Все четыре торца", "По высоте"],
  ["F6 / F8", "Правый блок, правые створки", 1022, 486, 20, 2, "Все четыре торца", "По высоте"]
];

const groups = [['','Все'], ['K','Корпус'], ['F','Фасады'], ['B','Задники']];
const titles = ['Фасады и внутренние проёмы','Разрез, полки и опоры','Ведомость деталей'];
const icon = path => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const download = icon('M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5');
const area = new Intl.NumberFormat('ru-RU',{minimumFractionDigits:3,maximumFractionDigits:3});
const normalize = str => str.toLowerCase().replace(/[квф](?=\d)/g, m => ({к:'k',в:'b',ф:'f'})[m]).replace(/[×*xх]/g, ' ').replace(/ё/g,'е');

export function renderDetails(container, tab) {
  const drawing = tab === 'drawings';
  container.innerHTML = `<section class="details">
    <div class="d-intro">
      <div>
        <h2>${drawing ? 'Чертежи шкафа' : 'Размеры деталей'}</h2>
        <p>${drawing ? 'Три листа А3 для печати в масштабе 100%.' : 'Размеры в миллиметрах после кромления. Сторона A идёт вдоль волокон.'}</p>
      </div>
      <div class="d-links">
        <a href="./drawing.pdf" download="Шкаф_чертежи.pdf">${download} Чертежи PDF</a>
        <a href="./panels.dxf" download="Шкаф_панели.dxf">${download} Контуры DXF</a>
      </div>
    </div>
    <div class="d-content"></div>
    <p class="d-note"><strong>До распила</strong> проверьте замер ниши, толщину плит и кромки, согласуйте фурнитуру. DXF содержит контуры готовых деталей 1:1 без припусков и раскладки на листах.</p>
  </section>`;
  const target = container.querySelector('.d-content');
  if (drawing) showSheets(target);
  else showParts(target);
}

function showParts(root) {
  root.innerHTML = `
    <div class="d-bar">
      <div class="d-filters" role="group" aria-label="Группа деталей">
        ${groups.map(([key,title])=>`<button type="button" data-filter="${key}">${title}</button>`).join('')}
      </div>
      <label class="d-search">${icon('M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0')}
        <input type="search" aria-label="Поиск по коду, названию или размеру" placeholder="Код, название или размер">
      </label>
    </div>
    <div class="d-summary" aria-live="polite"></div>
    <table aria-label="Детали шкафа в миллиметрах">
      <thead><tr><th>Код</th><th>Деталь</th><th>A × B, мм</th><th>Толщина</th><th>Кол-во</th><th>Кромка</th><th>Рисунок</th></tr></thead>
      <tbody></tbody>
    </table>
    <div class="d-empty" hidden>Совпадений нет. <button type="button">Сбросить фильтры</button></div>`;
  const input = root.querySelector('input');
  const buttons = root.querySelectorAll('[data-filter]');
  const summary = root.querySelector('.d-summary');
  const table = root.querySelector('table');
  const empty = root.querySelector('.d-empty');
  let filter = '';
  function update() {
    buttons.forEach(el=>el.setAttribute('aria-pressed',String(filter===el.dataset.filter)));
    const query = normalize(input.value.trim()).replace(/(\d)\s*(мм|mm)/g,'$1').split(/\s+/);
    const items = panels.filter(([code,name,a,b,t]) => {
      const search = normalize([code,name,a,b,t,groups.find(([g])=>g===code[0])[1],code[0]==='F'?'дверь дверца':''].join(' '));
      return code.startsWith(filter) && query.every(token=>
        /^\d{2,}$/.test(token) ? [a,b,t].includes(Number(token)) : search.includes(token)
      );
    });
    const count = items.reduce((n,r)=>n+r[5],0);
    const square = items.reduce((n,r)=>n+r[2]*r[3]*r[5],0)/1e6;
    summary.textContent = `${count} шт.   /   ${area.format(square)} м² без отходов`;
    table.hidden = !count;
    empty.hidden = !!count;
    table.querySelector('tbody').innerHTML = items.map(([id,name,a,b,t,n,edge,grain])=>`
      <tr>
        <td>${id}</td><td>${name}</td><td>${a} × ${b}<span class="d-mobile"> мм</span></td>
        <td><span class="d-mobile">Толщина </span>${t} мм</td><td>${n} шт.</td>
        <td>${edge}</td><td>${grain}</td>
      </tr>`).join('');
  }
  input.addEventListener('input',update);
  buttons.forEach(el=>el.onclick=()=>{filter=el.dataset.filter;update()});
  empty.querySelector('button').onclick=()=>{filter='';input.value='';update();input.focus()};
  update();
}

function showSheets(root) {
  root.innerHTML = `
    <div class="d-bar">
      <div class="d-filters" role="group" aria-label="Листы чертежа">
        ${['Фасады','Разрез','Детали'].map((s,i)=>`<button type="button" data-page="${i}"><span>0${i+1}</span> ${s}</button>`).join('')}
      </div>
      <div class="d-zoom">
        <button type="button" data-mode="out" aria-label="Уменьшить">${icon('M5 12h14')}</button>
        <button type="button" data-mode="fit" aria-label="Вписать лист по ширине">100%</button>
        <button type="button" data-mode="in" aria-label="Увеличить">${icon('M5 12h14M12 5v14')}</button>
        <a href="./drawing.pdf" target="_blank" rel="noopener">Открыть PDF ${icon('M14 4h6v6m0-6-9 9m-1-9H4v16h16v-6')}</a>
      </div>
    </div>
    <div class="d-paper" tabindex="0" role="region" aria-label="Просмотр чертежа">
      <img width="2160" height="1528" alt="">
    </div>
    <p class="d-caption" aria-live="polite"></p>`;
  const sheet = root.querySelector('.d-paper');
  const img = root.querySelector('img');
  const caption = root.querySelector('.d-caption');
  const pages = root.querySelectorAll('[data-page]');
  const [out,fit,plus] = root.querySelectorAll('[data-mode]');
  const levels = [1,1.5,2,3,4,5,6];
  let level = 0;
  function zoom(i,cx=.5,cy=.5) {
    level = Math.min(Math.max(i,0),levels.length-1);
    img.style.width = 100*levels[level]+'%';
    fit.textContent = img.style.width;
    out.disabled = level===0;
    plus.disabled = level===levels.length-1;
    sheet.scrollLeft = cx*img.offsetWidth - sheet.clientWidth/2;
    sheet.scrollTop = cy*img.offsetHeight - sheet.clientHeight/2;
  }
  function changeZoom(delta) {
    zoom(level+delta,(sheet.scrollLeft+sheet.clientWidth/2)/img.offsetWidth,(sheet.scrollTop+sheet.clientHeight/2)/img.offsetHeight);
  }
  function go(i) {
    pages.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)));
    img.src = `./sheet-${i+1}.png`;
    img.alt = titles[i];
    caption.textContent = `Лист ${i+1} из 3   /   ${titles[i]}`;
    zoom(0,0,0);
  }
  out.onclick=()=>changeZoom(-1);
  plus.onclick=()=>changeZoom(1);
  fit.onclick=()=>zoom(0,0,0);
  img.onclick=e=>{
    if (level) zoom(0,0,0);
    else zoom(sheet.clientWidth<640?4:2,e.offsetX/img.offsetWidth,e.offsetY/img.offsetHeight);
  };
  pages.forEach((el,i)=>el.onclick=()=>go(i));
  go(0);
}
