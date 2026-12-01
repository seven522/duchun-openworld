(() => {
  'use strict';

  // Drawing coordinates are the cut plan for the 780 × 340 shadow screen.
  const W = 780, H = 340;
  const blocks = new Map();
  let background, foreground, paper;

  function die(shape) {
    if (!blocks.has(shape)) blocks.set(shape, new Path2D(shape));
    return blocks.get(shape);
  }
  function cut(g, color, shape) {
    g.fillStyle = color;
    g.fill(die(shape), 'evenodd');
  }
  function incision(g, color, width, shape) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke(die(shape));
  }

  function screen(g) {
    const light = g.createRadialGradient(386, 138, 18, 400, 142, 465);
    light.addColorStop(0, '#ffdf95');
    light.addColorStop(.59, '#edbb76');
    light.addColorStop(1, '#c18c5b');
    g.fillStyle = light;
    g.fillRect(0, 0, W, H);
    // One pale impression survives at the sun's right, as on an offset print.
    g.fillStyle = '#f8d494'; g.beginPath(); g.arc(407, 100, 60.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c85135'; g.beginPath(); g.arc(403, 99, 59.5, 0, Math.PI * 2); g.fill();
    g.save(); g.clip();
    cut(g,'#d8613c','M333 66 Q382 65 405 66T478 65V67Q444 69 405 68T333 69Z M345 122Q371 124 408 123L443 121Q421 125 390 125L343 126Z');
    cut(g,'#f4cc88','M329 81 Q357 81 371 79Q377 77 387 78L398 80Q376 80 370 82L336 84Z M405 111Q413 110 418 107Q425 105 432 107L438 109Q448 110 477 108L477 111Q451 114 437 112Q423 111 403 113Z');
    g.restore();

    // A few low clouds are cut with a knife point rather than stroked ovals.
    cut(g,'#f6d497','M103 71Q125 71 143 67Q149 63 155 66Q159 62 165 62Q174 62 181 67Q194 69 219 66Q197 72 180 70Q168 66 157 68Q145 73 103 71Z M464 48Q482 49 504 44Q511 38 517 42Q522 39 529 41L539 45Q553 47 574 42Q554 49 539 48Q526 44 515 46Q495 51 464 48Z');
    incision(g,'#e7ba7c',.8,'M118 75Q150 76 162 71Q171 69 180 71 M518 51Q530 47 541 51T581 47 M276 45Q297 46 315 40');

    // Three mountains are separate silhouettes. The passes meet below the sun.
    cut(g,'#cfac82','M0 79L21 74 27 77 38 72 47 72 60 59 67 57 73 47 81 49 84 45 93 46 101 64 108 60 119 75 130 78 136 75 147 86 153 84 173 98 187 96 201 104 213 100 233 106 248 104 267 115 296 117 315 124 332 121 349 127 376 126 399 136 443 131 473 137 504 125 528 121 545 109 559 109 574 94 590 89 600 78 607 78 621 60 627 55 631 58 636 52 647 52 660 71 666 70 681 83 693 76 711 56 724 62 742 43 757 41 775 53 780 51V211H0Z');
    cut(g,'#e5bd88','M0 117Q71 122 109 110Q148 107 164 110Q213 118 243 123L275 124Q247 130 219 126Q180 121 155 124L98 127 48 127 0 132Z M555 123Q600 119 619 110Q636 105 656 106Q679 111 700 106L754 104 780 103V113Q730 111 686 119Q657 122 636 119Q619 117 600 123L553 126Z');
    cut(g,'#a2a08a','M0 74L24 91 38 96 47 96 60 112 70 112 86 126 99 126 127 146 144 150 162 150 178 157 192 157 208 168 236 165 253 170 280 168 302 176 337 177 350 184 380 183 413 190 450 185 478 178 499 177 510 169 529 167 544 154 557 154 569 142 583 141 590 130 604 130 615 117 623 114 626 106 641 104 646 98 654 101 659 96 676 107 681 103 685 87 696 84 704 70 711 70 718 59 727 62 732 56 746 59 759 74 769 74 780 87V211H0Z');
    cut(g,'#bcb197','M640 107L648 105 654 111 660 110 676 127 674 129 657 116 650 116Z M701 84L711 76 722 65 726 67 718 81 712 82 701 102 689 113Z M0 84L19 98 33 101 53 121 69 126 81 137 61 130 45 124 29 109 18 107Z');
    // Upright rock faces catch a little more light than the slopes behind them.
    cut(g,'#c2b18f','M41 76L57 69 68 53 76 52 72 59 65 61 57 75 42 82Z M75 51L81 50 82 63 77 74 73 89 70 92 72 74Z M611 74L624 58 631 57 626 66 622 66 617 75 609 82Z M625 75L634 59 640 57 636 68 632 72 624 87 617 90Z');
    incision(g,'#b39e81',.7,'M64 68L58 82 50 87 M78 65L73 79 72 85 M630 66L627 74 620 79 M641 67L636 78 629 86');
    cut(g,'#d8ba8d','M0 155Q48 161 82 154Q128 147 174 155Q212 162 254 162Q287 165 315 160Q296 169 250 169Q206 169 171 162Q128 155 99 160Q61 171 0 166Z M444 160Q472 158 506 145Q526 140 553 144Q576 148 603 144L635 141Q616 149 583 151Q562 154 543 150Q519 146 499 154Q470 164 441 164Z');
    cut(g,'#769083','M0 121L15 123 29 133 42 133 54 143 74 142 87 149 99 148 112 162 128 165 136 164 145 174 158 174 179 185 208 188 221 194 251 196 260 201 289 201 307 210 345 211 374 222 0 228Z M780 124L759 132 741 134 725 148 710 151 700 160 684 161 671 170 661 169 650 179 630 183 618 182 603 192 585 190 567 199 544 202 524 211 505 210 477 219 455 222 438 231 780 228Z');
    // Reserve the actors' silhouettes by bringing a warm bank of gauze across the hills.
    const haze = g.createLinearGradient(0, 114, 0, 229);
    haze.addColorStop(0,'#f9d29600'); haze.addColorStop(.55,'#f4ce92a8'); haze.addColorStop(1,'#efd097');
    g.fillStyle=haze; g.fillRect(0,114,W,119);
  }

  function bridge(g) {
    cut(g,'#b09b77','M212 206L233 203 252 203 266 199 282 199 298 202 313 204 294 208 266 208 249 211 228 211 241 209Z M462 207L482 200 492 200 508 195 519 196 537 195 549 198 526 201 515 206 487 208Z');
    // A single graceful arch carries the gate. Preserve the daylight under the vault.
    cut(g,'#8c7861','M257 203Q300 201 341 181Q369 168 391 167Q408 167 432 178Q475 197 513 198L510 204 476 204 449 210 435 209Q425 190 409 183Q385 173 365 192Q358 198 353 210L340 211 312 205 278 208 258 208Z M319 199Q327 189 336 191Q340 193 340 199Z M450 196Q452 190 457 191Q463 192 466 198Z');
    incision(g,'#d6b284',1.15,'M258 205Q303 202 342 183Q371 169 391 169Q411 168 433 180Q476 199 512 200 M352 207Q365 177 390 176Q418 173 437 206');
    incision(g,'#786652',.8,'M279 201Q314 196 347 179Q371 168 387 166 M410 168Q437 178 448 182Q474 193 496 194');
    for (const [x,y] of [[284,201],[299,199],[315,193],[331,187],[346,180],[361,173],[423,175],[438,180],[453,186],[469,191],[485,194],[499,196]]) {
      g.fillStyle = '#927e64'; g.fillRect(x,y-3,1.15,4.2);
    }
    // An old pai lou seen in elevation: bracket arms, pierced openings, swept eaves.
    cut(g,'#836850','M370 172L371 145 369 145 368 142 376 142 375 145 375 170Z M402 169L403 143 400 143 399 141 407 141 407 144 406 170Z M375 147L402 145 402 148 375 150Z M377 150L381 149 375 155 375 153Z M398 148L402 148 402 153Z');
    cut(g,'#775e4b','M357 141Q363 143 367 142L378 138 382 134 389 133 390 130 393 132 398 131 403 135Q409 138 415 137L420 134Q418 141 412 141L395 142 377 144Q366 146 360 144Z');
    incision(g,'#d49b62',.95,'M363 142Q371 143 381 139L393 136Q400 135 405 138L413 138');
    cut(g,'#806345','M388 137L393 136 394 143 388 143Z');
    cut(g,'#b67b51','M376 147L378 147 378 170 376 170Z M404 145L405 145 405 168 404 168Z');
    // Distant banks and their broken reflections are cut from the same plate.
    cut(g,'#bba582','M256 212L300 209 323 211 304 212Z M345 213L356 212 373 209 383 209 367 213 349 215Z M414 211L425 212 439 211 450 213 433 214Z M455 211L492 207 511 208 498 211Z M331 218L350 216 360 217 346 219Z');
  }

  function apron(g) {
    const earth=g.createLinearGradient(0,213,0,337);
    earth.addColorStop(0,'#edce94'); earth.addColorStop(.54,'#ddb781'); earth.addColorStop(1,'#b28b62');
    cut(g,earth,'M0 214Q49 211 97 216L128 215 169 219 222 218Q267 216 308 221Q337 222 373 220L425 222 471 219Q528 220 555 217L605 219 650 216Q696 219 728 216L780 216V340H0Z');
    cut(g,'#c9ac83','M0 218L89 219 112 221 72 220 27 222 0 221Z M530 222Q573 220 593 221L628 221 603 224 571 223Z M281 234L319 233 343 234 311 235Z M55 239L93 238 119 239 91 240Z');
    cut(g,'#c5a17b','M132 278L167 274 191 274 176 276Z M323 293L374 282 399 281 416 282 386 284Z M556 265L598 262 612 262 589 265Z M649 283L686 278 718 277 696 280Z');
    incision(g,'#ba966e',.7,'M8 273Q49 271 67 267 M290 250L319 249 329 248 M423 256L444 255 460 256 M51 299L80 295 95 296 M689 237L716 237');
    // Short, pointed incisions: a few shallow scrapes in the ritual ground.
    cut(g,'#f3d49a','M172 281L218 276 204 279Z M363 295L407 286 429 285 408 288Z M530 274L558 271 567 271 551 274Z');
  }

  // Each sprig has a hand-cut asymmetric silhouette and two slits of transmitted light.
  const pineFan='M0 0Q11 -1 19 -8Q13 -8 17 -12L20 -11Q18 -16 23 -15Q23 -20 28 -18L28 -21Q34 -25 36 -21Q39 -24 41 -20Q46 -22 45 -18Q49 -20 49 -17L52 -17 50 -14Q51 -12 45 -12L47 -10 36 -10Q32 -6 28 -7L23 -5Q31 -7 34 -5L38 -7Q43 -7 41 -4Q47 -4 43 -2L47 -2Q46 1 38 1Q33 4 30 2L23 3 27 1Q18 2 15 1L9 3Z M12 0Q19 -2 26 -7L22 -3Z M31 -13L40 -17 38 -15Z';
  function sprig(g,x,y,angle,size,color) {
    g.save(); g.translate(x,y); g.rotate(angle); g.scale(size,size); cut(g,color,pineFan);
    incision(g,'#a18a60',.5,'M19 -4Q25 -7 29 -12 M31 -15L34 -17 M32 0L38 -2');
    g.restore();
  }
  function pines(g) {
    const trunk='#283e3a', warm='#785d49';
    cut(g,trunk,'M-8 176Q12 141 20 102Q24 73 23 61Q21 48 33 34L58 10 68 -4 86 -4 71 16 43 40Q35 51 34 61Q36 71 29 87Q54 71 67 62L80 42 79 53 75 63Q91 62 111 50L125 34 119 47 136 40 127 49 110 56 97 64Q82 67 70 68L51 83 33 94 25 110Q19 142 10 165L-2 189Z M18 128Q26 92 30 81L30 93Z');
    cut(g,warm,'M-4 167Q12 143 17 124L25 95 22 119 15 144Z M28 78Q26 57 30 49L41 36 34 49 31 58Z M56 77Q66 65 75 64L85 64 72 67Z');
    incision(g,'#aa8b60',.8,'M1 157Q13 134 16 116 M23 91Q24 83 25 80 M29 62Q30 50 36 44 M47 32Q55 27 60 20');
    cut(g,trunk,'M-4 64L22 55 29 43 31 44 25 57 6 65Z M43 39Q59 33 78 30L88 21 92 14 91 23 111 15 100 23 83 32 64 36 43 43Z M80 63L101 64 119 59 127 62 117 62 101 67 76 68Z');
    for (const [x,y,a,s] of [[63,35,-.03,.83],[79,31,-.45,.73],[92,22,.14,.77],[100,20,-.15,.6],[110,53,-.08,.84],[119,46,-.35,.76],[125,42,.06,.58],[111,64,.25,.67],[68,18,-.5,.71],[37,38,-2.35,.85],[8,63,-1.7,.85]]) {
      sprig(g,x,y,a,s,trunk);
    }
    // The eastern branch begins beyond the screen. A break in its tip leaves the sky open.
    cut(g,'#35483e','M780 7Q763 25 758 42L752 63 740 80 730 86 718 105 712 108 719 91Q705 98 691 98L669 107 651 105 665 104 686 94 706 91 722 84Q729 77 730 69L736 56 733 76Q745 65 747 54L752 28 763 9 764 0H780Z M756 40L758 31 767 17 762 31Z');
    cut(g,'#5c5b47','M754 50Q760 25 772 13L766 25 756 49Z M715 92L703 94 690 96 677 101 694 99Z');
    cut(g,'#35483e','M739 73L735 60 729 53 719 47 726 47 731 50 735 51 740 66Z M688 97L680 89 668 85 659 84 663 82 677 85 685 91 695 92Z');
    for (const [x,y,a,s] of [[680,87,-2.68,.8],[663,84,-2.8,.65],[665,104,2.95,.81],[677,101,2.67,.65],[721,48,-2.51,.9],[727,52,-2.79,.67],[741,67,-.3,.72],[733,73,2.55,.63],[766,21,-2.45,.85]]) sprig(g,x,y,a,s,'#35483e');
  }

  function shelf(g,x,y,s,tilt) {
    g.save();g.translate(x,y);g.rotate(tilt);g.scale(s,s);
    cut(g,'#293b33','M-33 -1Q-33 -5 -23 -8Q-12 -14 -7 -10Q3 -14 8 -10Q17 -9 22 -5Q30 -4 33 0Q35 6 27 8Q16 11 2 11L-16 9Q-28 7 -33 3Z');
    cut(g,'#ae5e3d','M-31 -1Q-25 -5 -17 -6Q-9 -10 -5 -8Q4 -12 11 -8Q22 -7 29 -1Q22 -3 14 -1Q1 5 -14 4Q-23 3 -31 -1Z');
    cut(g,'#c87e4f','M-29 2Q-16 6 -5 4T12 0Q20 -3 29 1Q20 0 16 2Q7 7 -5 7Q-19 7 -29 2Z');
    incision(g,'#d89358',.9,'M-20 -2Q-15 -4 -11 -4Q-3 -7 2 -6 M4 -7Q9 -8 16 -5');
    cut(g,'#b99563','M-12 8L-2 9 10 6 5 9 -3 10Z');
    g.restore();
  }

  function foregroundCut(g) {
    cut(g,'#516452','M0 222L10 232 18 229 27 243 37 248 50 247 62 255 73 256 83 263 107 264 113 270 134 274 142 278 157 279 135 282 108 275 88 276 58 266 31 264 0 259Z M780 217L766 229 752 234 744 243 728 245 719 253 701 258 691 265 668 268 656 273 638 274 650 278 676 274 697 274 714 266 739 263 753 254 780 247Z');
    cut(g,'#283e38','M0 205L13 224Q28 244 44 251L58 260 79 262 91 273Q117 279 142 278L148 281 168 282 155 286 130 283 107 284 92 279 80 280 64 272 44 272 30 268 10 269 0 265Z M780 203L773 222 760 234 754 249 739 255 730 267 710 272 701 281 677 287 669 292 641 295 659 295 685 292 705 290 714 284 739 280 756 269 769 269 780 265Z');
    cut(g,'#384e43','M0 259Q23 261 35 268L50 276 79 279 94 286 129 292 147 301 170 303 182 308 211 310 229 317 259 318 281 327 335 330 354 340H0Z M780 255L766 262 757 273 731 280 714 289 684 292 672 298 652 300 638 307 615 307 602 315 568 319 553 325 526 326 496 340H780Z');
    cut(g,'#21342e','M0 267Q36 270 56 285Q87 286 96 298L129 302 143 311 168 313 197 320 218 321 256 335 286 340H0Z M780 262L765 272 755 282 734 285 725 294 707 298 681 301 668 306 655 308 635 316 617 317 597 323 577 325 563 333 536 340H780Z');
    cut(g,'#a1875b','M2 255L21 263 37 264 54 271 36 267 20 267Z M110 287L131 289 147 296 128 292Z M712 281L730 275 743 270 737 275 719 282Z M677 300L704 294 691 300Z');
    // Two broken, striated rock faces tie the grove to the apron of the screen.
    cut(g,'#53654d','M0 285L16 280 38 286 50 286 63 293 37 290 18 285 0 290Z M44 303L59 300 81 303 94 308 74 305 56 305Z M108 315L128 315 147 320 157 326 137 321Z M663 325L683 314 697 313 712 306 705 314 689 317Z M730 300L746 292 755 281 764 279 754 294Z M762 310L773 295 780 292 780 296Z');
    incision(g,'#818263',.85,'M0 299Q12 290 26 293L36 296 47 296 M5 301L17 297 23 297 M60 311L74 309 87 311 99 316 M116 320L130 321 143 325 M711 303L727 299 735 291 M673 327L694 321 705 317 M752 300L763 292 774 276 M731 322L745 316 753 308');
    // Fruiting brackets grow straight from the exposed end-grain.
    cut(g,'#273a31','M0 235Q13 241 19 253L27 279 25 302 18 301 17 275Q14 252 0 245Z M750 290Q758 266 772 260L780 252 780 263Q765 268 759 289Z');
    shelf(g,18,258,.78,-.2); shelf(g,31,271,.52,.12); shelf(g,4,242,.49,.03);
    shelf(g,771,258,.63,.17); shelf(g,756,274,.43,-.06);
    const blades='M0 0Q-4 -17 -17 -27Q-7 -24 -1 -12Q-7 -31 -5 -36Q-2 -24 2 -16Q4 -36 13 -42Q7 -28 6 -17Q15 -27 25 -29Q16 -23 8 -11Q18 -18 27 -15Q15 -11 6 0Z';
    for (const [x,y,s] of [[55,282,.64],[88,296,.46],[123,304,.35],[692,303,.51],[734,286,.66],[16,276,.9]]) {
      g.save();g.translate(x,y);g.scale(s,s);cut(g,'#293c33',blades);g.restore();
    }
  }

  function grain(g) {
    // Fixed, tiny patches of paper grain. Do not regenerate random speckle per frame.
    const tile = document.createElement('canvas'); tile.width=127; tile.height=113;
    const t=tile.getContext('2d'), bits=t.createImageData(tile.width,tile.height);
    let value=7169;
    for(let i=0;i<bits.data.length;i+=4){
      value=(Math.imul(value,1664525)+1013904223)>>>0;
      const v=value>>>24;
      bits.data[i]=bits.data[i+1]=bits.data[i+2]=v<128?28:250;
      bits.data[i+3]=Math.floor(Math.abs(v-128)*.095);
    }
    t.putImageData(bits,0,0);
    paper=g.createPattern(tile,'repeat');
  }
  function plate(scale,paint) {
    const canvas=document.createElement('canvas');
    canvas.width=W*scale;canvas.height=H*scale;
    const g=canvas.getContext('2d');g.scale(scale,scale);paint(g); return canvas;
  }
  function prepare(g) {
    const scale=Math.max(1,Math.min(3,Math.ceil(g.canvas.width/W)));
    if(background && background.width===W*scale) return;
    background=plate(scale, ctx=>{
      screen(ctx);bridge(ctx);apron(ctx);pines(ctx);
      grain(ctx);ctx.fillStyle=paper;ctx.fillRect(0,0,W,H);
    });
    foreground=plate(scale, foregroundCut);
  }

  function pennant(g,x,y,length,time) {
    g.save();g.translate(x,y);
    const drag=1.8*Math.sin(time*1.5+x*.08);
    g.fillStyle='#9e5039'; g.beginPath();g.moveTo(0,0);
    g.bezierCurveTo(1,9,1+drag,21,4+drag,length-7);
    g.lineTo(2+drag,length);g.lineTo(-1+drag,length-5);g.lineTo(-3+drag,length-2);
    g.bezierCurveTo(-3+drag,19,-5,9,-4,0);g.closePath();g.fill();
    incision(g,'#c38c58',.65,'M-2 2L-1 12');g.restore();
  }
  const leaves=[[.11,4.9,98,87,32],[.43,7.3,698,109,-38],[.78,6.4,115,101,23]];
  function draw(g,time=0) {
    prepare(g);g.drawImage(background,0,0,W,H);
    pennant(g,98,64,26,time);pennant(g,105,63,19,time+.6);
    for(const [start,period,x,y,delta] of leaves){
      const u=(start+time/period)%1;
      g.save();g.translate(x+delta*u+3*Math.sin(u*10),y+52*u);
      g.rotate(1.8*Math.sin(u*8));g.globalAlpha=Math.sin(Math.PI*u)*.72;
      cut(g,'#995c3f','M-3 0Q-1 -2 3 -1Q1 2 -3 0Z');g.restore();
    }
  }
  function drawFront(g) {
    prepare(g);g.drawImage(foreground,0,0,W,H);
  }

  window.ShadowStage={draw,drawFront};
})();
