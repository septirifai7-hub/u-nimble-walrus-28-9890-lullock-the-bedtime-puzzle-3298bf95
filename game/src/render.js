// Lullock — how the session looks: one quiet night sky, one round dial,
// and nothing that flashes or startles.
//
// The whole scene is drawn on one canvas with soft shapes and a low-contrast
// palette that stays readable as the session dims. The dimming is a single
// dark veil whose depth follows the wind-down progress, so the light falls
// gradually and never jumps.

import { PALETTE, SESSION } from './config.js';

const TAU = Math.PI * 2;
const CX = SESSION.width / 2;
const CY = SESSION.height / 2 + 24;

// One small sleepy mark, drawn with canvas paths (no images, no emoji).
function drawGlyph(ctx, glyph, x, y, r, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (glyph === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, r, -0.4, Math.PI * 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.45, -r * 0.25, r * 0.82, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
  } else if (glyph === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (glyph === 'cloud') {
    ctx.beginPath();
    ctx.arc(-r * 0.45, r * 0.1, r * 0.5, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(0, -r * 0.25, r * 0.55, Math.PI, Math.PI * 2);
    ctx.arc(r * 0.5, r * 0.1, r * 0.45, Math.PI * 1.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.stroke();
  } else if (glyph === 'feather') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.9, -r * 0.2, 0, r);
    ctx.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.7);
    ctx.lineTo(0, r * 0.9);
    ctx.stroke();
  } else if (glyph === 'drop') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.8, r * 0.1, 0, r * 0.85);
    ctx.quadraticCurveTo(-r * 0.8, r * 0.1, 0, -r);
    ctx.stroke();
  } else {
    // leaf
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.85, 0, 0, r);
    ctx.quadraticCurveTo(-r * 0.85, 0, 0, -r);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.6);
    ctx.lineTo(0, r * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class LullockRenderer {
  // state: { puzzle, phase, dim, breath, time, selected, soundOn }
  draw(ctx, s) {
    const { width: W, height: H } = SESSION;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Stars, twinkling almost too slowly to notice.
    for (const star of s.puzzle.stars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(s.time * 0.25 + star.twinkle));
      ctx.globalAlpha = a * (0.55 + s.dim * 0.45);
      ctx.fillStyle = '#dfe6ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.drawTitle(ctx, s);
    this.drawDial(ctx, s);
    this.drawHint(ctx, s);

    // The dimming veil: one dark layer, deepening with the wind-down.
    if (s.dim > 0) {
      ctx.fillStyle = `rgba(5, 7, 18, ${s.dim})`;
      ctx.fillRect(0, 0, W, H);
    }
    // The closing cue and the overlays sit above the veil, so they stay
    // readable at the session's dimmest.
    if (s.phase === 'breathing' || s.phase === 'goodnight') this.drawBreath(ctx, s);
    if (s.phase === 'intro') this.drawIntro(ctx, s);
    if (s.phase === 'goodnight') this.drawGoodnight(ctx, s);
    this.drawSoundToggle(ctx, s);
  }

  drawTitle(ctx, s) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.textSoft;
    ctx.font = '300 44px Georgia, "Times New Roman", serif';
    ctx.fillText('Lullock', CX, 74);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'italic 300 19px Georgia, serif';
    ctx.fillText('a bedtime puzzle that dims you to sleep', CX, 104);
    ctx.restore();
  }

  drawDial(ctx, s) {
    const p = s.puzzle;
    ctx.save();
    // Dial face and its soft edge.
    ctx.beginPath();
    ctx.arc(CX, CY, 272, 0, TAU);
    ctx.fillStyle = PALETTE.dialFace;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.dialEdge;
    ctx.stroke();
    // The top notch: where every home mark belongs.
    ctx.save();
    ctx.translate(CX, CY - 272);
    ctx.fillStyle = PALETTE.notch;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-9, -8);
    ctx.lineTo(9, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    for (const ring of p.rings) {
      const { radius, thickness } = ring.def;
      ctx.beginPath();
      ctx.arc(CX, CY, radius, 0, TAU);
      ctx.strokeStyle = PALETTE.ringTrack;
      ctx.lineWidth = thickness + 10;
      ctx.stroke();
      // A settled ring glows faintly in its own tint.
      if (ring.settled) {
        ctx.beginPath();
        ctx.arc(CX, CY, radius, 0, TAU);
        ctx.strokeStyle = ring.def.tint;
        ctx.globalAlpha = 0.25 + 0.45 * ring.settleGlow;
        ctx.lineWidth = thickness + 10;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // The selected ring gets a thin, calm outline.
      if (s.selected === ring.index && !ring.settled) {
        ctx.beginPath();
        ctx.arc(CX, CY, radius, 0, TAU);
        ctx.strokeStyle = 'rgba(242, 217, 140, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 10]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Its marks, riding around the band.
      const step = TAU / ring.marks.length;
      for (let i = 0; i < ring.marks.length; i++) {
        const a = -Math.PI / 2 + ring.angle + i * step;
        const x = CX + Math.cos(a) * radius;
        const y = CY + Math.sin(a) * radius;
        const isHome = i === ring.homeIndex;
        const colour = ring.settled
          ? ring.def.tint
          : isHome
            ? ring.def.tint
            : 'rgba(180, 188, 216, 0.55)';
        drawGlyph(ctx, ring.marks[i], x, y, isHome ? 15 : 11, colour);
      }
    }

    // The moon at the dial's heart: a small crescent while turning, rising
    // full and warm once every ring is home.
    const moonR = 34 + (s.moonRise || 0) * 10;
    ctx.save();
    ctx.translate(CX, CY);
    ctx.fillStyle = PALETTE.moon;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, moonR, 0, TAU);
    ctx.fill();
    if ((s.moonRise || 0) < 1) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(moonR * 0.45, -moonR * 0.2, moonR * 0.92, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  drawHint(ctx, s) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '17px Georgia, serif';
    const settled = s.puzzle.settledCount;
    let line = 'Drag a ring, or use ← → to turn it · 1 2 3 choose a ring';
    if (settled === 1) line = 'One ring home. Unhurried — the night is dimming a little.';
    else if (settled === 2) line = 'Two rings home. Nearly there. Breathe easy.';
    else if (s.phase === 'breathing' || s.phase === 'goodnight') line = '';
    ctx.fillText(line, CX, SESSION.height - 34);
    if (s.phase === 'playing' && settled === 0) {
      ctx.fillStyle = PALETTE.textSoft;
      ctx.font = 'italic 18px Georgia, serif';
      ctx.fillText('Turn each ring until its bright mark rests at the top.', CX, SESSION.height - 62);
    }
    ctx.restore();
  }

  drawBreath(ctx, s) {
    const b = s.breath;
    if (!b) return;
    // The breath circle rings the dial's moon: it grows on the inhale and
    // shrinks on the exhale, slow at both ends of each breath.
    const cx = CX;
    const cy = CY;
    // The breath circle grows on the inhale and shrinks on the exhale.
    const radius = 46 + b.size * 74;
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.strokeStyle = PALETTE.breathRing;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, TAU);
    ctx.fillStyle = PALETTE.breathRing;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.textSoft;
    ctx.font = '300 30px Georgia, serif';
    ctx.fillText(b.label, cx, cy + 150);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`breath ${b.count} of ${SESSION.breaths}`, cx, cy + 180);
    ctx.restore();
  }

  drawIntro(ctx, s) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 24, 0.72)';
    ctx.fillRect(0, 0, SESSION.width, SESSION.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.textSoft;
    ctx.font = '300 34px Georgia, serif';
    ctx.fillText('One slow puzzle before sleep.', CX, 250);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '19px Georgia, serif';
    ctx.fillText('Turn each ring until its bright mark rests at the top notch.', CX, 292);
    ctx.fillText('The room will dim and quiet as you go. There is no score,', CX, 322);
    ctx.fillText('no timer, and nothing to win — only the winding down.', CX, 352);
    // Begin button.
    roundRect(ctx, CX - 110, 400, 220, 56, 28);
    ctx.fillStyle = '#2c3763';
    ctx.fill();
    ctx.strokeStyle = PALETTE.notch;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f2e3b0';
    ctx.font = '22px Georgia, serif';
    ctx.fillText('Begin', CX, 436);
    ctx.restore();
  }

  drawGoodnight(ctx, s) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 24, 0.55)';
    ctx.fillRect(0, 0, SESSION.width, SESSION.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.textSoft;
    ctx.font = '300 38px Georgia, serif';
    ctx.fillText('Goodnight.', CX, 560);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '18px Georgia, serif';
    ctx.fillText('The puzzle is at rest. Sleep well.', CX, 594);
    roundRect(ctx, CX - 120, 622, 240, 50, 25);
    ctx.fillStyle = '#2c3763';
    ctx.fill();
    ctx.strokeStyle = PALETTE.notch;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f2e3b0';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('Begin again', CX, 654);
    ctx.restore();
  }

  drawSoundToggle(ctx, s) {
    ctx.save();
    const x = SESSION.width - 52;
    const y = 44;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, TAU);
    ctx.fillStyle = 'rgba(23, 29, 56, 0.8)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.textDim;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // A small speaker: a note when sound is on, a line through it when off.
    ctx.strokeStyle = PALETTE.textSoft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 3);
    ctx.lineTo(x - 3, y - 3);
    ctx.lineTo(x + 1, y - 8);
    ctx.lineTo(x + 1, y + 8);
    ctx.lineTo(x - 3, y + 3);
    ctx.lineTo(x - 8, y + 3);
    ctx.closePath();
    ctx.stroke();
    if (s.soundOn) {
      ctx.beginPath();
      ctx.arc(x + 5, y, 7, -Math.PI / 3, Math.PI / 3);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 10);
      ctx.lineTo(x + 10, y + 10);
      ctx.stroke();
    }
    ctx.restore();
  }
}
