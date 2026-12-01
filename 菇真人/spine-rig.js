(() => {
  'use strict';

  const DEG = Math.PI / 180;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

  function parseAtlas(text) {
    const regions = Object.create(null);
    if (!text) return regions;
    let cur = null;
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trimEnd();
      if (!line || line.startsWith('size:') || line.startsWith('format:') || line.startsWith('filter:') || line.startsWith('repeat:') || line.endsWith('.png')) {
        continue;
      }
      if (!raw.startsWith(' ') && !raw.startsWith('\t')) {
        cur = regions[line.trim()] = { x: 0, y: 0, w: 0, h: 0, origW: 0, origH: 0, offX: 0, offY: 0, rotate: false };
      } else if (cur) {
        const idx = line.indexOf(':');
        if (idx < 0) continue;
        const k = line.slice(0, idx).trim();
        const vals = line.slice(idx + 1).split(',').map(s => s.trim());
        if (k === 'xy') { cur.x = Number(vals[0]) || 0; cur.y = Number(vals[1]) || 0; }
        else if (k === 'size') { cur.w = Number(vals[0]) || 0; cur.h = Number(vals[1]) || 0; }
        else if (k === 'orig') { cur.origW = Number(vals[0]) || cur.w; cur.origH = Number(vals[1]) || cur.h; }
        else if (k === 'offset') { cur.offX = Number(vals[0]) || 0; cur.offY = Number(vals[1]) || 0; }
        else if (k === 'rotate') { cur.rotate = vals[0] === 'true'; }
      }
    }
    return regions;
  }

  function sampleTrack(frames, time, loop, duration, prop) {
    if (!frames || !frames.length) return null;
    const t = loop && duration > 0 ? ((time % duration) + duration) % duration : clamp(time, 0, duration || time);
    if (frames.length === 1 || t <= (frames[0].time || 0)) return frames[0];
    const last = frames[frames.length - 1];
    if (t >= (last.time || 0)) return last;
    for (let i = 0; i < frames.length - 1; i++) {
      const a = frames[i], b = frames[i + 1];
      const ta = a.time || 0, tb = b.time || 0;
      if (t >= ta && t <= tb) {
        if (a.curve === 'stepped' || tb <= ta) return a;
        let u = (t - ta) / (tb - ta);
        if (Array.isArray(a.curve) && a.curve.length >= 4) {
          const [cx1, cy1, cx2, cy2] = a.curve;
          const m = 1 - u;
          u = 3 * m * m * u * cy1 + 3 * m * u * u * cy2 + u * u * u;
        } else {
          u = u * u * (3 - 2 * u);
        }
        const out = { time: t };
        if (prop === 'rotate') {
          const va = a.value ?? a.angle ?? 0, vb = b.value ?? b.angle ?? 0;
          let diff = ((vb - va + 540) % 360) - 180;
          out.value = va + diff * u;
        } else if (prop === 'translate') {
          out.x = (a.x || 0) + ((b.x || 0) - (a.x || 0)) * u;
          out.y = (a.y || 0) + ((b.y || 0) - (a.y || 0)) * u;
        } else if (prop === 'scale') {
          const ax = a.x ?? 1, ay = a.y ?? 1, bx = b.x ?? 1, by = b.y ?? 1;
          out.x = ax + (bx - ax) * u;
          out.y = ay + (by - ay) * u;
        }
        return out;
      }
    }
    return last;
  }

  function animDuration(anim) {
    let maxT = 0;
    const bones = anim?.bones || {};
    for (const b of Object.values(bones)) {
      for (const frames of Object.values(b)) {
        if (Array.isArray(frames) && frames.length) {
          maxT = Math.max(maxT, frames[frames.length - 1].time || 0);
        }
      }
    }
    return maxT || 1;
  }

  function evalPose(skeleton, animName, time, loop) {
    const pose = Object.create(null);
    for (const b of skeleton.bones || []) {
      pose[b.name] = { x: b.x || 0, y: b.y || 0, rotation: b.rotation || 0, scaleX: b.scaleX ?? 1, scaleY: b.scaleY ?? 1 };
    }
    const anim = skeleton.animations?.[animName];
    if (!anim) return pose;
    const dur = anim._dur || (anim._dur = animDuration(anim));
    for (const [bName, channels] of Object.entries(anim.bones || {})) {
      const target = pose[bName];
      const base = skeleton._boneMap?.[bName];
      if (!target || !base) continue;
      if (channels.rotate) {
        const s = sampleTrack(channels.rotate, time, loop, dur, 'rotate');
        if (s) target.rotation = (base.rotation || 0) + (s.value ?? s.angle ?? 0);
      }
      if (channels.translate) {
        const s = sampleTrack(channels.translate, time, loop, dur, 'translate');
        if (s) {
          target.x = (base.x || 0) + (s.x || 0);
          target.y = (base.y || 0) + (s.y || 0);
        }
      }
      if (channels.scale) {
        const s = sampleTrack(channels.scale, time, loop, dur, 'scale');
        if (s) {
          target.scaleX = (base.scaleX ?? 1) * (s.x ?? 1);
          target.scaleY = (base.scaleY ?? 1) * (s.y ?? 1);
        }
      }
    }
    return pose;
  }

  function mixPoses(a, b, alpha) {
    if (!b || alpha <= 0.001) return a;
    if (alpha >= 0.999) return b;
    const out = Object.create(null);
    for (const k of Object.keys(a)) {
      const pa = a[k], pb = b[k];
      let dRot = ((pb.rotation - pa.rotation + 540) % 360) - 180;
      out[k] = {
        x: pa.x + (pb.x - pa.x) * alpha,
        y: pa.y + (pb.y - pa.y) * alpha,
        rotation: pa.rotation + dRot * alpha,
        scaleX: pa.scaleX + (pb.scaleX - pa.scaleX) * alpha,
        scaleY: pa.scaleY + (pb.scaleY - pa.scaleY) * alpha
      };
    }
    return out;
  }

  function solveWorld(skeleton, pose) {
    const world = Object.create(null);
    for (const b of skeleton.bones || []) {
      const p = pose[b.name];
      const r = (p.rotation || 0) * DEG;
      const c = Math.cos(r), s = Math.sin(r);
      const la = c * p.scaleX, lb = s * p.scaleX;
      const lc = -s * p.scaleY, ld = c * p.scaleY;
      const pw = b.parent ? world[b.parent] : null;
      if (!pw) {
        world[b.name] = { a: la, b: lb, c: lc, d: ld, tx: p.x, ty: p.y };
      } else {
        world[b.name] = {
          a: pw.a * la + pw.c * lb,
          b: pw.b * la + pw.d * lb,
          c: pw.a * lc + pw.c * ld,
          d: pw.b * lc + pw.d * ld,
          tx: pw.a * p.x + pw.c * p.y + pw.tx,
          ty: pw.b * p.x + pw.d * p.y + pw.ty
        };
      }
    }
    return world;
  }

  function prepareSkeleton(skeleton) {
    if (!skeleton || skeleton._prepared) return skeleton;
    skeleton._boneMap = Object.create(null);
    for (const b of skeleton.bones || []) skeleton._boneMap[b.name] = b;
    skeleton._skinMap = Object.create(null);
    if (Array.isArray(skeleton.skins)) {
      for (const sk of skeleton.skins) skeleton._skinMap[sk.name] = sk.attachments || {};
    } else if (skeleton.skins && typeof skeleton.skins === 'object') {
      skeleton._skinMap = skeleton.skins;
    }
    skeleton._prepared = true;
    return skeleton;
  }

  function resolveAttachment(skeleton, skinName, slotName, attachName) {
    const skins = skeleton._skinMap || {};
    return skins[skinName]?.[slotName]?.[attachName] || skins.default?.[slotName]?.[attachName] || null;
  }

  function renderRig(g, bundle, opts = {}) {
    if (!g || !bundle || !bundle.skeleton || !bundle.atlasImage) return false;
    const img = bundle.atlasImage;
    if (!img.complete || !(img.naturalWidth > 0)) return false;
    const sk = prepareSkeleton(bundle.skeleton);
    const regions = bundle.regions || (bundle.regions = parseAtlas(bundle.atlasText));
    const skin = opts.skin || 'default';
    const time = Number.isFinite(opts.time) ? opts.time : 0;

    let pose = evalPose(sk, 'idle', time, true);
    if (opts.overlayAnim && sk.animations?.[opts.overlayAnim]) {
      const ov = evalPose(sk, opts.overlayAnim, opts.overlayTime || 0, false);
      pose = mixPoses(pose, ov, clamp(opts.overlayWeight ?? 1));
    }
    const world = solveWorld(sk, pose);

    const skH = sk.skeleton?.height || 260;
    const targetH = opts.height || 166;
    const sc = targetH / skH;

    g.save();
    g.translate(opts.x || 0, opts.y || 0);
    g.scale(sc * (opts.dirX || 1), sc);

    for (const slot of sk.slots || []) {
      const attName = slot.attachment;
      if (!attName) continue;
      const att = resolveAttachment(sk, skin, slot.name, attName);
      if (!att) continue;
      const reg = regions[att.path || attName];
      const bw = world[slot.bone];
      if (!reg || !bw) continue;

      const r = (att.rotation || 0) * DEG;
      const ca = Math.cos(r), sa = Math.sin(r);
      const sx = att.scaleX ?? 1, sy = att.scaleY ?? 1;
      const ax = ca * sx, ab = sa * sx, ac = -sa * sy, ad = ca * sy;
      const atx = att.x || 0, aty = att.y || 0;

      const A = bw.a * ax + bw.c * ab;
      const B = bw.b * ax + bw.d * ab;
      const C = bw.a * ac + bw.c * ad;
      const D = bw.b * ac + bw.d * ad;
      const TX = bw.a * atx + bw.c * aty + bw.tx;
      const TY = bw.b * atx + bw.d * aty + bw.ty;

      const w = att.width || reg.origW || reg.w;
      const h = att.height || reg.origH || reg.h;

      g.save();
      g.transform(A, -B, -C, D, TX, -TY);
      g.drawImage(img, reg.x, reg.y, reg.w, reg.h, -w / 2, -h / 2, w, h);
      g.restore();
    }

    g.restore();
    return true;
  }

  window.GzrSpine = { parseAtlas, renderRig };
})();
