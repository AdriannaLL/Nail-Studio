import { hexToHsv, hsvToHex, cleanHex } from './colors.js';

// keeps hue when color goes gray
const lastHue = {};

const clamp = n => Math.min(1, Math.max(0, n));

export function colorPicker(name, value) {
  const hex = cleanHex(value, '#ffffff');
  let { h, s, v } = hexToHsv(hex);
  if (s === 0 && lastHue[name] != null) h = lastHue[name];

  return `<div class="picker" data-picker="${name}" data-h="${h}" data-s="${s}" data-v="${v}">
    <div class="picker-area" style="--hue: hsl(${Math.round(h)} 100% 50%)">
      <span class="picker-dot" style="left: ${s * 100}%; top: ${(1 - v) * 100}%; background: ${hex}"></span>
    </div>
    <div class="picker-hue">
      <span class="picker-knob" style="left: ${(h / 360) * 100}%; background: hsl(${Math.round(h)} 100% 50%)"></span>
    </div>
    <div class="picker-row">
      <span class="picker-preview" style="background: ${hex}"></span>
      <input type="text" class="hex" data-input="${name}" value="${hex}" maxlength="7" spellcheck="false" aria-label="Hex code">
    </div>
  </div>`;
}

// update the picker in place
function paint(picker) {
  const h = Number(picker.dataset.h);
  const s = Number(picker.dataset.s);
  const v = Number(picker.dataset.v);
  const hex = hsvToHex(h, s, v);
  const hue = `hsl(${Math.round(h)} 100% 50%)`;

  picker.querySelector('.picker-area').style.setProperty('--hue', hue);
  Object.assign(picker.querySelector('.picker-dot').style, { left: `${s * 100}%`, top: `${(1 - v) * 100}%`, background: hex });
  Object.assign(picker.querySelector('.picker-knob').style, { left: `${(h / 360) * 100}%`, background: hue });
  picker.querySelector('.picker-preview').style.background = hex;
  picker.querySelector('.hex').value = hex;
  return hex;
}

export function watchPickers(onPick, onDone) {
  let active = null;

  function move(e) {
    const { picker, part, isHue } = active;
    const rect = part.getBoundingClientRect();
    const x = clamp((e.clientX - rect.left) / rect.width);

    if (isHue) {
      picker.dataset.h = x * 359.9;
      lastHue[picker.dataset.picker] = x * 359.9;
    } else {
      picker.dataset.s = x;
      picker.dataset.v = 1 - clamp((e.clientY - rect.top) / rect.height);
    }
    active.hex = paint(picker);
    onPick(picker.dataset.picker, active.hex);
  }

  function end() {
    if (!active) return;
    const { picker, hex } = active;
    active = null;
    if (hex) onDone(picker.dataset.picker, hex);
  }

  document.addEventListener('pointerdown', e => {
    const part = e.target.closest('.picker-area, .picker-hue');
    if (!part) return;
    active = { picker: part.closest('.picker'), part, isHue: part.classList.contains('picker-hue'), hex: null };
    part.setPointerCapture(e.pointerId);
    e.preventDefault();
    move(e);
  });

  document.addEventListener('pointermove', e => {
    if (active) move(e);
  });
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
}