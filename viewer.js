import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const PI = Math.PI, { clamp } = THREE.MathUtils;
const views = { angle: [-0.39, 0.205], front: [0, 0], side: [-PI / 2, 0] };
const pivot = new THREE.Vector3(0, 1.275, 0);
const ids = Array.from({ length: 8 }, (_, i) => 'F' + (i + 1));

// Layered ambient occlusion under the cabinet and the six feet.
// The floor itself stays transparent, so it blends into the page.
function contactShadow() {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 512;
  const c = surface.getContext('2d');
  c.translate(256, 256);
  function layer(x, y, w, d, blur, strength) {
    c.filter = 'blur(' + blur + 'px)';
    c.fillStyle = 'rgba(50,32,20,' + strength + ')';
    c.fillRect(x - w / 2, y - d / 2, w, d);
  }
  layer(-38, -24, 242, 118, 35, .22);
  layer(0, 0, 244, 110, 30, .27);
  layer(0, 0, 243, 108, 13, .32);
  for (const x of [-118, -64, 118]) for (const z of [-46, 46]) {
    layer(x, z, 16, 16, 4, .6);
  }
  const map = new THREE.CanvasTexture(surface);
  map.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 2.56),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  plane.rotation.x = -PI / 2;
  return plane;
}

function lightScene(scene) {
  scene.add(contactShadow(), new THREE.HemisphereLight(0xfffdfa, 0xe4d7c8, 1.98));
  const key = new THREE.DirectionalLight(0xfffaf3, 3.15);
  key.position.set(3.7, 6, 4.8);
  key.target.position.copy(pivot);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.9, right: 1.9, top: 1.9, bottom: -1.9, near: 2, far: 12 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -.00022;
  key.shadow.normalBias = .004;
  key.shadow.radius = 3;
  const fill = new THREE.DirectionalLight(0xe2edf9, 1.06);
  fill.position.set(-5, 1.5, 2.5);
  const rim = new THREE.DirectionalLight(0xfff9ea, 1.34);
  rim.position.set(2, 4, -4);
  scene.add(key, key.target, fill, rim);
}

// At typical mobile scales the 2 mm reveal is smaller than one pixel.
function reveal(panel) {
  panel.geometry.computeBoundingBox();
  const { x, y, z } = panel.geometry.boundingBox.max;
  const geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-x, -y, z), new THREE.Vector3(x, -y, z),
    new THREE.Vector3(x, y, z), new THREE.Vector3(-x, y, z)
  ]);
  const material = new THREE.LineBasicMaterial({
    transparent: true, opacity: .26, color: 0x352517, depthWrite: false
  });
  panel.add(new THREE.LineLoop(geometry, material));
}

// Project the outside edges of the closed case. Edge-on dimensions disappear
// when their projections would coincide with the other measurements.
function measurements(ctx, camera, w, h, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const points = [];
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Vector3(i & 1 ? .65 : -.65, i & 2 ? 2.55 : 0, i & 4 ? .3 : -.3).project(camera);
    points.push([(1 + p.x) * w / 2, (1 - p.y) * h / 2]);
  }
  const unit = Math.min(w,h) < 300 ? 10 : w < 420 ? 11 : 12;
  ctx.font = '600 ' + unit + 'px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [axis, text] of [[1, '1300 мм'], [2, '2550 мм'], [4, '600 мм']]) {
    let best;
    points.forEach(([x,y], index) => {
      if (index & axis) return;
      const [u,v] = points[index | axis];
      const length = Math.hypot(u - x, v - y);
      if (length < 5) return;
      const a = (u - x) / length, b = (v - y) / length;
      const mx = (x+u)/2, my = (y+v)/2;
      const side = Math.sign(-b*(mx-w/2) + a*(my-h/2)) || 1;
      const nx = -side*b, ny = side*a;
      const outer = Math.max(...points.map(([px,py]) => nx*(px-mx) + ny*(py-my)));
      if (outer > .1) return;
      // Put width and depth on opposite edges and height on the left.
      const score = axis === 2 ? -nx : axis === 1 ? -ny : ny;
      if (!best || score > best.score) best = { x,y,a,b,length,side,score };
    });
    if (!best) continue;
    const { x,y,a,b,length,side } = best;
    const pad = Math.min(23,w*.052,h*.047);
    const box = ctx.measureText(text).width + 12;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.atan2(b,a));
    ctx.strokeStyle = '#365552'; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0,pad*side); ctx.lineTo(length,pad*side);
    for (const end of [0,length]) {
      ctx.moveTo(end,4*side); ctx.lineTo(end,(pad+5)*side);
      ctx.moveTo(end-3,pad*side+3); ctx.lineTo(end+3,pad*side-3);
    }
    ctx.stroke();
    const offset = (pad + (length < box + 8 ? 12 : 0))*side;
    const mx=x+a*length/2-b*offset, my=y+b*length/2+a*offset;
    const dx=Math.abs(a)*box/2+Math.abs(b)*10+2, dy=Math.abs(b)*box/2+Math.abs(a)*10+2;
    const shiftX=clamp(mx,dx,w-dx)-mx, shiftY=clamp(my,dy,h-dy)-my;
    ctx.translate(length/2+a*shiftX+b*shiftY,offset-b*shiftX+a*shiftY);
    if (a < -.01 || (Math.abs(a) <= .01 && b>0)) ctx.rotate(PI);
    ctx.fillStyle = 'rgba(251,250,246,.97)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-box/2,-10,box,20,4);
    else ctx.rect(-box/2,-10,box,20);
    ctx.fill(); ctx.fillStyle = '#233f3b';
    ctx.fillText(text,0,0);
    ctx.restore();
  }
}

export async function createViewer(container, onChange = () => {}) {
  const gltf = await new GLTFLoader().loadAsync(new URL('./cabinet.glb', import.meta.url).href);
  const model = gltf.scene;
  // Apply once to the shared oak material in linear RGB.
  const oak = new Set();
  model.traverse(o => { if (o.material?.name === 'WhiteOak') oak.add(o.material); });
  for (const m of oak) m.color.multiplyScalar(1.10);
  const doors = new Map();
  const targets = new Set();
  const pickables = [];
  for (const id of ids) {
    const node = model.getObjectByName(id);
    if (!node) throw new Error('Не найдена дверца ' + id);
    const swing = node.userData.swing ?? (['F3','F6','F8'].includes(id) ? 1.36 : -1.36);
    doors.set(id, {node, swing});
    const panel = node.getObjectByName(id + '_Panel');
    if (panel?.isMesh) reveal(panel);
  }
  model.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.castShadow = mesh.receiveShadow = true;
    pickables.push(mesh);
  });
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const canvas = renderer.domElement;
  const overlay = document.createElement('canvas');
  const ctx = overlay.getContext('2d');
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab;user-select:none';
  canvas.setAttribute('aria-label','Шкаф. Поверните модель перетаскиванием, коснитесь дверцы для открывания.');
  overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;width:100%;height:100%;display:none';
  overlay.setAttribute('aria-hidden','true');
  container.append(canvas, overlay);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22,1,.03,60);
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  scene.add(model);
  lightScene(scene);
  let dims = false, w=1, h=1, dpr=1, raf=0, prev=0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const state = { az: views.angle[0], el: views.angle[1], zoom: 1, offset: 0 };
  const goal = { ...state };
  const request = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const fingers = new Map();

  function draw(time) {
    raf = 0;
    const dt = clamp((time-prev)/1000, .008, .05);
    prev = time;
    let moving = false;
    for (const key of Object.keys(state)) {
      const difference = goal[key] - state[key];
      if (Math.abs(difference) < .0001 || reduced.matches) state[key] = goal[key];
      else {
        state[key] += difference * (1-Math.exp(-dt*(fingers.size ? 36 : 13)));
        moving = true;
      }
    }
    for (const [id,{ node,swing }] of doors) {
      const target = targets.has(id) ? swing : 0;
      const difference = target - node.rotation.y;
      if (!difference) continue;
      if (Math.abs(difference) < .0006 || reduced.matches) node.rotation.y = target;
      else {
        node.rotation.y += difference * (1-Math.exp(-dt*10));
        moving = true;
      }
      renderer.shadowMap.needsUpdate = true;
    }
    const {az, el, zoom, offset} = state;
    const fullHeight = 2.55 + .86 * Math.abs(Math.sin(el));
    const fit = dims ? clamp(1-94/h,.62,.734) : .819;
    const size = Math.max(fullHeight / fit, (dims ? 2.13 : 1.78) / camera.aspect);
    const distance = size / (2 * Math.tan(camera.fov*PI/360) * zoom);
    const center = pivot.clone();
    center.y += offset;
    camera.position.setFromSphericalCoords(distance, PI/2-el, az).add(center);
    camera.lookAt(center);
    renderer.render(scene,camera);
    if (dims) measurements(ctx,camera,w,h,dpr);
    if (moving) request();
  }

  function resize() {
    w = Math.max(1,container.clientWidth); h = Math.max(1,container.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2, 2200/Math.max(w,h));
    renderer.setPixelRatio(dpr); renderer.setSize(w,h,false);
    overlay.width = Math.round(w*dpr); overlay.height = Math.round(h*dpr);
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    request();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  function hit(e) {
    const bounds = canvas.getBoundingClientRect();
    mouse.set((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2);
    ray.setFromCamera(mouse,camera);
    let o = ray.intersectObjects(pickables,false)[0]?.object;
    while (o && !doors.has(o.name)) o = o.parent;
    return o?.name;
  }
  function publish() {
    request();
    onChange(ids.filter(id => targets.has(id)));
  }
  function toggleDoor(id) {
    if (!doors.has(id)) return;
    if (targets.has(id)) targets.delete(id);
    else targets.add(id);
    publish();
  }
  function toggleAll() {
    if (targets.size === doors.size) targets.clear();
    else for (const id of ids) targets.add(id);
    publish();
  }
  function setView(name) {
    if (!Object.hasOwn(views,name)) return;
    const [angle, elevation] = views[name];
    goal.az += Math.atan2(Math.sin(angle-goal.az),Math.cos(angle-goal.az));
    goal.el = elevation; goal.zoom=1; goal.offset=0;
    request();
  }
  function setDimensions(enabled) {
    dims = !!enabled;
    overlay.style.display = dims ? 'block' : 'none';
    goal.zoom=1; goal.offset=0;
    request();
  }
  function reset() {
    targets.clear(); setDimensions(false); setView('angle'); publish();
  }
  function zoomBy(factor, cursorY=.5) {
    const old=goal.zoom;
    goal.zoom=clamp(old*factor,.69,3.35);
    const limit=Math.max(0,1.4-1.4/goal.zoom);
    goal.offset=clamp(goal.offset+(0.5-cursorY)*3.15*(1/old-1/goal.zoom),-limit,limit);
    request();
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    const amount = e.deltaY*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? h : 1);
    zoomBy(Math.exp(-clamp(amount,-160,160)*.0017),e.offsetY/h);
  },{ passive:false });
  canvas.addEventListener('pointerdown',e=>{
    if (e.button!==0 && e.button!==1) return;
    canvas.setPointerCapture(e.pointerId);
    const x=e.clientX, y=e.clientY;
    fingers.set(e.pointerId,{ x,y,sx:x,sy:y, tap:e.button===0, pan:e.shiftKey || e.button===1 });
    if (fingers.size>1) for (const pt of fingers.values()) pt.tap=false;
    canvas.style.cursor='grabbing';
  });
  canvas.addEventListener('pointermove',e=>{
    const pt=fingers.get(e.pointerId);
    if (!pt) {
      if (e.pointerType==='mouse') canvas.style.cursor=hit(e)?'pointer':'grab';
      return;
    }
    const x=e.clientX,y=e.clientY;
    if (pt.tap && Math.hypot(x-pt.sx,y-pt.sy)<6) return;
    pt.tap=false;
    if (fingers.size===2) {
      const other=[...fingers.values()].find(p=>p!==pt);
      const old=Math.hypot(pt.x-other.x,pt.y-other.y);
      const next=Math.hypot(x-other.x,y-other.y);
      if (old>8 && next>8) zoomBy(next/old);
    } else if (!pt.pan) {
      goal.az-=(x-pt.x)*4.5/Math.min(w,h);
      goal.el=clamp(goal.el+(y-pt.y)*2.3/h,-.055,1.28);
    }
    if (pt.pan || fingers.size===2) {
      const limit=Math.max(0,1.4-1.4/goal.zoom);
      goal.offset=clamp(goal.offset+(y-pt.y)*3.15/h/goal.zoom/fingers.size,-limit,limit);
    }
    pt.x=x; pt.y=y;
    request();
  });
  function release(e) {
    const pt=fingers.get(e.pointerId);
    if (!pt) return;
    fingers.delete(e.pointerId);
    canvas.style.cursor='grab';
    if (e.type==='pointerup' && pt.tap && Math.hypot(e.clientX-pt.sx,e.clientY-pt.sy)<6) {
      const id=hit(e);
      if (id) { toggleDoor(id); canvas.style.cursor='pointer'; }
    }
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,release);
  draw(performance.now());
  return { toggleAll,reset,setDimensions,setView,toggleDoor };
}

