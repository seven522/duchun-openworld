(() => {
  // Offsets place the painted scenery beside the actual map landmarks and their hit areas.
  const scenery = [
    [0, 671, 1660, 365], [1, 295, 1540, 440], [2, 1057, 1434, 290],
    [2, 350, 1950, 265], [1, 1195, 2195, 460], [4, 1370, 1840, 285],
    [1, 1510, 1350, 295], [2, 700, 2200, 210],
    [3, 735, 530, 385], [1, 1340, 375, 310], [3, 280, 845, 255],
    [4, 2640, 1640, 380], [2, 3040, 1920, 335], [2, 2340, 1440, 270],
    [5, 2780, 370, 345], [1, 3130, 710, 545], [1, 2400, 860, 365],
    [5, 1790, 1110, 280]
  ];
  // Each cubic follows the same banks as the engine. Short, tapered strokes give
  // the river a current without obscuring collectible items and travelling figures.
  const channels = [
    [40,2260,360,2100,560,1880,760,1820],
    [760,1820,1060,1740,1140,2060,1420,2020],
    [1420,2020,1860,1960,2040,2080,2360,2020],
    [2360,2020,2620,1960,2720,1780,2940,1810],
    [2940,1810,3240,1850,3420,1680,3620,1720]
  ];
  function water(g) {
    let seed = 532;
    function sample() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function frame(curve,t) {
      const [ax,ay,bx,by,cx,cy,dx,dy] = curve, u = 1-t;
      const x = ax*u*u*u + 3*bx*u*u*t + 3*cx*u*t*t + dx*t*t*t;
      const y = ay*u*u*u + 3*by*u*u*t + 3*cy*u*t*t + dy*t*t*t;
      const tx = (bx-ax)*u*u + 2*(cx-bx)*u*t + (dx-cx)*t*t;
      const ty = (by-ay)*u*u + 2*(cy-by)*u*t + (dy-cy)*t*t;
      return [x,y,Math.atan2(ty,tx)];
    }
    for (const curve of channels) {
      for (let n = 0; n < 240; n++) {
        const [x,y,angle] = frame(curve,sample());
        const offset = (sample() - .5) * 106, length = 3 + sample() * 22;
        g.save(); g.translate(x,y); g.rotate(angle);
        g.strokeStyle = n % 3 ? "rgba(74, 101, 90, .25)" : "rgba(250, 247, 225, .88)";
        g.lineWidth = .6 + sample() * .65;
        g.beginPath(); g.moveTo(-length,offset+.5);
        g.quadraticCurveTo(0,offset-1.4,length*.76,offset);
        g.stroke(); g.restore();
      }
    }
  }
  function decorate(canvas, scale) {
    const illustrations = new Image();
    illustrations.onload = () => {
      const g = canvas.getContext("2d");
      const tileW = illustrations.naturalWidth / 3;
      const tileH = illustrations.naturalHeight / 2;
      g.save();
      g.scale(scale, scale);
      water(g);
      g.globalCompositeOperation = "multiply";
      g.globalAlpha = .8;
      for (const [tile, cx, cy, w] of scenery) {
        const h = w * tileH / tileW;
        g.drawImage(illustrations, (tile % 3) * tileW, Math.floor(tile / 3) * tileH, tileW, tileH, cx - w / 2, cy - h / 2, w, h);
      }
      g.restore();
    };
    illustrations.src = window.AtlasAssets["ui/cartography.webp"];
  }
  window.AtlasCartography = { decorate };
})();
