// P5.js 抽象几何构成海报｜380 × 570 竖版
// 三组基础图形：圆形 / 正方形 / 三角形
// 抽象策略：网格分割、错位轴线、负形切割、断裂图形、比例节奏
// 风格：高级、克制、抽象构成主义
// 交互：鼠标X控制抽象切割强度，空格保存海报
let grid = [];
let fragments = [];
let t = 0;

function setup() {
  createCanvas(380, 570);
  rectMode(CENTER);
  angleMode(RADIANS);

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

  // 抽象碎片：把圆、方、三角变成局部片段与符号
  fragments = [
    { type: "circle", x: 90, y: 120, size: 140, rot: 0, weight: 3 },
    { type: "squareFrame", x: 290, y: 260, size: 120, rot: 0.5, weight: 2 },
    { type: "triangleGrid", x: 190, y: 430, size: 160, rot: 0, weight: 4 },
    { type: "brokenCircle", x: 300, y: 90, size: 70, rot: 1.2, weight: 2 },
    { type: "barSystem", x: 80, y: 350, size: 110, rot: 0.15, weight: 3 }
  ];
}

function draw() {
  // 暖灰抽象底
  background(242, 240, 235);
  t += 0.01;

  // 鼠标控制抽象切割幅度
  let cutIntensity = map(mouseX, 0, width, 0.85, 1.15);

  // 1. 细网格骨架
  stroke(30, 40);
  strokeWeight(0.6);
  for (let g of grid) {
    let wobble = sin(t + g.gx + g.gy) * 2;
    point(g.x, g.y + wobble);
  }

  // 2. 抽象主构成层
  noFill();
  for (let f of fragments) {
    push();
    translate(f.x, f.y);
    rotate(f.rot + t * 0.015);
    strokeWeight(f.weight);
    stroke(20);

    if (f.type === "circle") {
      // 圆形抽象：断环与局部弧线
      arc(0, 0, f.size, f.size, 0, PI * 1.1);
      arc(0, 0, f.size * 0.7, f.size * 0.7, PI * 1.3, PI * 2.2);
      noStroke();
      fill(210, 50, 80, 180);
      circle(-f.size * 0.2, f.size * 0.15, f.size * 0.22);
      noFill();
      stroke(20);
    } else if (f.type === "squareFrame") {
      // 正方形抽象：错位矩形框与负形
      rect(0, 0, f.size, f.size);
      rect(12 * cutIntensity, -12 * cutIntensity, f.size * 0.6, f.size * 0.6);
      noStroke();
      fill(40, 120, 200, 160);
      rect(-f.size * 0.3, f.size * 0.25, f.size * 0.18, f.size * 0.18);
      noFill();
      stroke(20);
    } else if (f.type === "triangleGrid") {
      // 三角形抽象：三角网格单元
      let n = 3;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          let tx = -f.size / 2 + i * f.size / 3;
          let ty = -f.size / 2 + j * f.size / 3;
          if ((i + j) % 2 === 0) {
            triangle(
              tx, ty,
              tx + f.size / 3, ty,
              tx, ty + f.size / 3
            );
          } else {
            triangle(
              tx + f.size / 3, ty,
              tx + f.size / 3, ty + f.size / 3,
              tx, ty + f.size / 3
            );
          }
        }
      }
      noStroke();
      fill(240, 180, 60, 150);
      circle(f.size * 0.15, -f.size * 0.2, f.size * 0.15);
      noFill();
      stroke(20);
    } else if (f.type === "brokenCircle") {
      // 断裂圆环
      arc(0, 0, f.size, f.size, 0, PI * 0.7);
      arc(0, 0, f.size * 0.6, f.size * 0.6, PI * 0.9, PI * 1.6);
      line(f.size * 0.4, 0, f.size * 0.7, -f.size * 0.3);
    } else if (f.type === "barSystem") {
      // 正方形衍生的条带系统
      for (let i = 0; i < 4; i++) {
        let bw = f.size * (1 - i * 0.2);
        let bh = f.size * 0.12;
        rect(0, -f.size * 0.4 + i * f.size * 0.22, bw, bh);
      }
      noStroke();
      fill(60, 180, 160, 170);
      rect(-f.size * 0.2, -f.size * 0.4, f.size * 0.15, f.size * 0.12);
      noFill();
      stroke(20);
    }
    pop();
  }

  // 3. 抽象文字排版：不做传统包豪斯字体，而是把文字当几何块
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
  text("MOUSE X: CUT INTENSITY", width - 20, height - 16);
  text("SPACE TO SAVE", width - 20, height - 4);
}

function keyPressed() {
  if (key === " ") {
    save("abstract-geometric-poster-380x570.png");
  }
}

