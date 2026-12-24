// P5.js 抽象几何构成海报｜380 × 570 竖版（手动交互版）
// 保留原构图 / 配色 / 文字；在原柔和循环动效之上，加入两种明确的手动交互效果：
//   交互一 · 力场推斥：移动鼠标或按住拖拽，指针周围的网格点、色点、三角与条带被推开并弹性回位
//   交互二 · 点击重组：单击图形使其旋转 90° / 镜像 / 缩放换形；单击空白处让整体错位重组
// 辅助：R 键或「复位构图」恢复原样；空格或「保存 PNG」导出海报
let grid = [];
let fragments = [];
let t = 0;

/* ---------------- 交互状态 ---------------- */
let field = 0, fieldV = 0;          // 力场强度 + 速度（弹簧）
let fieldX = -999, fieldY = -999;   // 力场中心（平滑跟随指针）
let pointerDown = false;
let pressX = 0, pressY = 0;
let dragSpin = 0, dragSpinV = 0;    // 拖拽扭转（松手后弹性归零）
let clickGlow = 0;                  // 点击重组反馈衰减
let gridImpulse = 0, impulseX = 0, impulseY = 0;
let pulseCount = 0;
let ripples = [];

/* ---------------- 工具 ---------------- */
function inCanvas() {
  return mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
}

// 阻尼弹簧：让所有手动操作都有「被推开 → 松手回弹」的手感
function springStep(cur, vel, target, k, damp) {
  vel += (target - cur) * k;
  vel *= damp;
  cur += vel;
  return [cur, vel];
}

// 力场推斥向量：距离越近推得越远，按住拖拽时力度翻倍
function repel(x, y, radius, gain) {
  if (field < 0.005) return { x: 0, y: 0, f: 0 };
  const dx = x - fieldX;
  const dy = y - fieldY;
  const d = Math.hypot(dx, dy) || 0.001;
  if (d > radius) return { x: 0, y: 0, f: 0 };
  const u = 1 - d / radius;
  const power = u * u * (pointerDown ? 52 : 26) * field * (gain || 1);
  return { x: (dx / d) * power, y: (dy / d) * power, f: u * field };
}

function setStatus(msg, which) {
  const el = document.getElementById('status');
  if (el && msg) el.textContent = msg;
  const f = document.getElementById('mode-field');
  const c = document.getElementById('mode-click');
  if (f) f.classList.toggle('on', which === 1);
  if (c) c.classList.toggle('on', which === 2);
}

function setup() {
  createCanvas(380, 570);
  rectMode(CENTER);
  angleMode(RADIANS);
  frameRate(60);
  randomSeed(2026); // 固定网格散点，保证每次打开的构图一致

  // 建立抽象网格坐标点
  for (let gy = 0; gy < 6; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      grid.push({
        gx: gx,
        gy: gy,
        x: 60 + gx * 90 + random(-8, 8),
        y: 70 + gy * 90 + random(-8, 8)
      });
    }
  }

  // 抽象碎片：保持原坐标、尺寸、角度；extra 字段只服务于交互状态
  fragments = [
    { type: "circle",       cn: "圆形",   x: 90,  y: 120, size: 140, rot: 0,    weight: 3 },
    { type: "squareFrame",  cn: "方框",   x: 290, y: 260, size: 120, rot: 0.5,  weight: 2 },
    { type: "triangleGrid", cn: "三角阵", x: 190, y: 430, size: 160, rot: 0,    weight: 4 },
    { type: "brokenCircle", cn: "断环",   x: 300, y: 90,  size: 70,  rot: 1.2,  weight: 2 },
    { type: "barSystem",    cn: "条带",   x: 80,  y: 350, size: 110, rot: 0.15, weight: 3 }
  ];
  fragments.forEach(function (f) {
    f.state = 0;        // 0 原形态 / 1 旋转放大 / 2 镜像缩小
    f.clickRot = 0;     // 点击带来的角度
    f.pulseRot = 0;     // 空白点击带来的整体错位
    f.scaleCur = 1;     // 平滑缩放
    f.targetScale = 1;
    f.mirror = false;
    f.highlight = 0;
  });

  // 工具栏按钮
  const br = document.getElementById('btn-reset');
  if (br) br.addEventListener('click', function () { resetPoster(); });
  const bs = document.getElementById('btn-save');
  if (bs) bs.addEventListener('click', function () { savePoster(); });
  setStatus('把鼠标移进海报试试「力场推斥」，再单击试试「点击重组」', 0);
}

function draw() {
  // 暖灰抽象底
  background(242, 240, 235);
  t += 0.02;

  /* ---- 交互一：力场状态更新 ---- */
  const target = inCanvas() ? (pointerDown ? 1.0 : 0.62) : 0;
  const fs = springStep(field, fieldV, target, 0.14, 0.76);
  field = fs[0]; fieldV = fs[1];
  if (target === 0 && Math.abs(field) < 0.002) { field = 0; fieldV = 0; }
  if (inCanvas()) {
    fieldX = lerp(fieldX, mouseX, 0.32);
    fieldY = lerp(fieldY, mouseY, 0.32);
  }
  const ds = springStep(dragSpin, dragSpinV,
    pointerDown && inCanvas() ? constrain((mouseX - pressX) * 0.008, -0.85, 0.85) : 0,
    0.14, 0.76);
  dragSpin = ds[0]; dragSpinV = ds[1];
  clickGlow *= 0.96;
  gridImpulse *= 0.93;

  // 1. 细网格骨架：相位波 + 力场推斥 + 重组脉冲
  noStroke();
  for (let g of grid) {
    let wobble = sin(t * 1.2 + g.gx * 0.7 + g.gy * 0.5) * 3.2;
    let gx = g.x;
    let gy = g.y + wobble;
    const r = repel(gx, gy, 130, 1.35);
    gx += r.x; gy += r.y;
    if (gridImpulse > 0.01) {
      const dx = gx - impulseX, dy = gy - impulseY;
      const d = Math.hypot(dx, dy) || 1;
      const k = gridImpulse * 16 * exp(-d / 140);
      gx += dx / d * k; gy += dy / d * k;
    }
    fill(30, 40 + r.f * 110 + clickGlow * 40);
    circle(gx, gy, 1.5 + r.f * 3.4);
  }

  // 2. 抽象主构成层：位置不变，弧线游走 + 局部呼吸；交互叠加上去
  noFill();
  for (let i = 0; i < fragments.length; i++) {
    let f = fragments[i];
    let spin = (t * 0.28) % TWO_PI;
    const r = repel(f.x, f.y, 150, 0.65);
    const near = r.f;
    // 目标形态平滑过渡
    f.scaleCur = lerp(f.scaleCur, f.targetScale || 1, 0.16);
    f.highlight *= 0.95;

    push();
    translate(f.x + r.x * 0.55, f.y + r.y * 0.55);
    rotate(f.rot + f.clickRot + f.pulseRot + near * dragSpin * 1.4
           + sin(t * 0.5 + i * 1.3) * 0.05 + t * 0.006);
    scale(f.scaleCur * (f.mirror ? -1 : 1), f.scaleCur);
    strokeWeight(f.weight + near * 1.1 + f.highlight * 0.8);
    stroke(20);

    // 鼠标靠近时被选中的图形有一圈极淡的提示环，明确「点击可重组」
    if (near > 0.25 || f.highlight > 0.1) {
      noFill();
      stroke(210, 88, 58, (near * 38 + f.highlight * 90));
      strokeWeight(0.8);
      circle(0, 0, f.size * 1.25);
      stroke(20);
      strokeWeight(f.weight + near * 1.1 + f.highlight * 0.8);
    }

    if (f.type === "circle") {
      // 圆形抽象：断环与局部弧线，靠近指针时断口张得更开
      const gap = near * 0.42 + clickGlow * 0.12;
      arc(0, 0, f.size, f.size, spin + gap, spin + PI * 1.1 - gap);
      arc(0, 0, f.size * 0.7, f.size * 0.7,
          PI * 1.3 - spin * 1.4 - gap, PI * 2.2 - spin * 1.4 + gap);
      const dr = repel(f.x - f.size * 0.2, f.y + f.size * 0.15, 120, 1.5);
      noStroke();
      fill(210, 50, 80, 180);
      circle(-f.size * 0.2 + sin(t * 1.1) * 5 + dr.x,
             f.size * 0.15 + cos(t * 1.1) * 5 + dr.y,
             f.size * (0.22 + near * 0.05) + sin(t * 2) * 2);
      noFill();
      stroke(20);
    } else if (f.type === "squareFrame") {
      // 正方形抽象：错位矩形框与负形，内框随力场偏移
      rect(0, 0, f.size, f.size);
      const inner = repel(f.x + 12, f.y - 12, 130, 1.8);
      rect(12 + inner.x + sin(t * 0.9) * 5,
           -12 + inner.y + cos(t * 0.9) * 5,
           f.size * 0.6, f.size * 0.6);
      const dr = repel(f.x - f.size * 0.3, f.y + f.size * 0.25, 120, 1.5);
      noStroke();
      fill(40, 120, 200, 160);
      rect(-f.size * 0.3 + sin(t * 1.3) * 4 + dr.x,
           f.size * 0.25 + cos(t * 1.3) * 4 + dr.y,
           f.size * (0.18 + near * 0.04), f.size * (0.18 + near * 0.04));
      noFill();
      stroke(20);
    } else if (f.type === "triangleGrid") {
      // 三角形抽象：三角网格单元呼吸开合；力场让附近单元各个顶点被推开（局部形变）
      let n = 3;
      for (let r0 = 0; r0 < n; r0++) {
        for (let c = 0; c < n; c++) {
          let tx = -f.size / 2 + c * f.size / 3;
          let ty = -f.size / 2 + r0 * f.size / 3;
          let u = f.size / 3;
          let pulse = 0.94 + 0.06 * sin(t * 1.5 + r0 * 0.9 + c * 0.9) + near * 0.08;
          let mx, my, pts;
          if ((r0 + c) % 2 === 0) {
            pts = [[tx, ty], [tx + u, ty], [tx, ty + u]];
            mx = tx + u / 3; my = ty + u / 3;
          } else {
            pts = [[tx + u, ty], [tx + u, ty + u], [tx, ty + u]];
            mx = tx + u * 2 / 3; my = ty + u * 2 / 3;
          }
          let v = pts.map(function (p) {
            let wx = mx + (p[0] - mx) * pulse;
            let wy = my + (p[1] - my) * pulse;
            const d = repel(f.x + wx, f.y + wy, 125, 0.55);
            return [wx + d.x, wy + d.y];
          });
          triangle(v[0][0], v[0][1], v[1][0], v[1][1], v[2][0], v[2][1]);
        }
      }
      const dr = repel(f.x + f.size * 0.15, f.y - f.size * 0.2, 120, 1.5);
      noStroke();
      fill(240, 180, 60, 150);
      circle(f.size * 0.15 + sin(t * 1.2 + 1) * 5 + dr.x,
             -f.size * 0.2 + cos(t * 1.2 + 1) * 5 + dr.y,
             f.size * (0.15 + near * 0.04));
      noFill();
      stroke(20);
    } else if (f.type === "brokenCircle") {
      // 断裂圆环：两段弧反向缓行，靠近时两段之间拉开
      const gap = near * 0.35;
      arc(0, 0, f.size, f.size, spin * 1.2 + gap, spin * 1.2 + PI * 0.7);
      arc(0, 0, f.size * 0.6, f.size * 0.6,
          PI * 0.9 - spin - gap, PI * 1.6 - spin);
      const dr = repel(f.x + f.size * 0.4, f.y, 120, 1.4);
      line(f.size * 0.4, 0,
           f.size * 0.7 + sin(t) * 4 + dr.x, -f.size * 0.3 + cos(t) * 4 + dr.y);
    } else if (f.type === "barSystem") {
      // 正方形衍生的条带系统：相位错开的横向流动 + 力场错位
      for (let k = 0; k < 4; k++) {
        let bw = f.size * (1 - k * 0.2) * (1 + sin(t * 1.1 - k * 0.6) * 0.05);
        let bh = f.size * 0.12;
        let off = sin(t * 1.2 - k * 0.8) * 7;
        const dr = repel(f.x + off, f.y - f.size * 0.4 + k * f.size * 0.22, 120, 1.2);
        rect(off + dr.x, -f.size * 0.4 + k * f.size * 0.22 + dr.y, bw, bh);
      }
      const dr = repel(f.x - f.size * 0.2, f.y - f.size * 0.4, 120, 1.5);
      noStroke();
      fill(60, 180, 160, 170);
      rect(-f.size * 0.2 + sin(t * 1.2) * 7 + dr.x,
           -f.size * 0.4 + dr.y, f.size * 0.15, f.size * 0.12);
      noFill();
      stroke(20);
    }
    pop();
  }

  // 3. 力场可视化：分段圆弧（不用 setLineDash，避免 p5 2.x 裁剪状态冲突）
  if (field > 0.04) {
    const rad = pointerDown ? 62 : 46;
    noFill();
    for (let k = 0; k < 8; k++) {
      const a = k * TWO_PI / 8 + t * 0.25;
      stroke(210, 88, 58, (pointerDown ? 130 : 70) * field);
      strokeWeight(pointerDown ? 1.4 : 0.9);
      arc(fieldX, fieldY, rad * 2, rad * 2, a, a + 0.32);
    }
    if (pointerDown) {
      stroke(20, 90 * field);
      strokeWeight(0.7);
      line(fieldX - 8, fieldY, fieldX + 8, fieldY);
      line(fieldX, fieldY - 8, fieldX, fieldY + 8);
    }
  }

  // 4. 点击重组涟漪
  for (let i = ripples.length - 1; i >= 0; i--) {
    const p = ripples[i];
    p.r += 3.6;
    p.a *= 0.94;
    noFill();
    stroke(210, 88, 58, p.a);
    strokeWeight(1);
    circle(p.x, p.y, p.r * 2);
    if (p.a < 3 || p.r > 190) ripples.splice(i, 1);
  }

  // 5. 抽象文字排版：主标题与落款保持原样
  noStroke();
  fill(20);
  textAlign(LEFT);
  textSize(9);
  text("ABSTRACT COMPOSITION", 20, 30);
  textSize(26);
  text("FORM STUDY", 20, 55);

  textAlign(RIGHT);
  textSize(10);
  fill(80);
  text("CIRCLE · SQUARE · TRIANGLE", width - 20, height - 30);
  textSize(9);
  text("DRAG: FORCE FIELD · CLICK: RECOMPOSE", width - 20, height - 16);
  text("SPACE TO SAVE · R TO RESET", width - 20, height - 4);

  // 保持底部两个交互指示条的实时状态
  const fm = document.getElementById('mode-field');
  if (fm) fm.classList.toggle('on', field > 0.18);
}

/* ---------------- 交互二：点击重组 ---------------- */
function mousePressed() {
  if (!inCanvas()) return;
  pointerDown = true;
  pressX = mouseX;
  pressY = mouseY;
  fieldX = mouseX;
  fieldY = mouseY;
  setStatus('效果 01 进行中：按住拖拽可加大推斥并扭转图形', 1);
}

function mouseReleased() {
  if (!pointerDown) return;
  pointerDown = false;
  const moved = Math.hypot(mouseX - pressX, mouseY - pressY);
  if (inCanvas() && moved < 9) recompose(mouseX, mouseY);
}

function recompose(x, y) {
  clickGlow = 1;
  ripples.push({ x: x, y: y, r: 8, a: 190 });
  let best = -1, bestD = Infinity;
  for (let i = 0; i < fragments.length; i++) {
    const f = fragments[i];
    const d = Math.hypot(x - f.x, y - f.y);
    if (d < 98 && d < bestD) { bestD = d; best = i; }
  }
  if (best >= 0) {
    const f = fragments[best];
    f.state = (f.state + 1) % 3;
    f.clickRot = [0, HALF_PI, -HALF_PI][f.state];
    f.targetScale = [1, 1.06, 0.86][f.state];
    f.mirror = f.state === 2;
    f.highlight = 1;
    setStatus('效果 02：重组「' + f.cn + '」· 形态 ' + (f.state + 1) + '/3', 2);
  } else {
    pulseCount++;
    for (let i = 0; i < fragments.length; i++) {
      const f = fragments[i];
      f.pulseRot = (pulseCount % 2 ? 1 : -1) * (PI / 6) * (i % 2 ? -1 : 1);
      f.targetScale = 1 + ((pulseCount + i) % 3 - 1) * 0.08;
      f.highlight = 0.85;
    }
    gridImpulse = 1; impulseX = x; impulseY = y;
    setStatus('效果 02：整体错位重组 · 再点空白处可切换方向', 2);
  }
}

/* ---------------- 复位与导出 ---------------- */
function resetPoster() {
  field = 0; fieldV = 0; dragSpin = 0; dragSpinV = 0;
  clickGlow = 0; gridImpulse = 0; pulseCount = 0; ripples = [];
  fragments.forEach(function (f) {
    f.state = 0; f.clickRot = 0; f.pulseRot = 0;
    f.targetScale = 1; f.scaleCur = 1; f.mirror = false; f.highlight = 0;
  });
  setStatus('已复位为原始构成 · 继续移动或点击试试两种交互', 0);
}

function savePoster() {
  save('abstract-composition-interactive-380x570.png');
  setStatus('已导出 380×570 海报 PNG', 0);
}

function keyPressed() {
  if (key === " ") { savePoster(); return false; }
  if (key === "r" || key === "R") resetPoster();
}
