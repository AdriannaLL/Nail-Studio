import { drawBoard } from './draw.js';
import { newDesign, newCharm } from './design.js';
import { findCharm } from './charms.js';

// quick way to build a sample set
function makeSet({ shape, length, colors, finish = 'glossy', accent = null, tip = null, charm = null }) {
    const set = newDesign();
    set.shape = shape;
    set.length = length;
    set.nails.forEach((nail, i) => {
        nail.color = colors[i % colors.length];
        nail.finish = Array.isArray(finish) ? finish[i] : finish;
        nail.accent = accent;
        nail.tip = tip ? { shift: 0, ...tip } : null;
    });
    if (charm) {
        const info = findCharm(charm.type);
        charm.nails.forEach(i => {
            const item = newCharm(info);
            item.color = charm.color;
            set.nails[i].charms.push(item);
        });
    }
    return set;
}

const SETS = [{
        name: 'Glazed donut',
        set: makeSet({ shape: 'almond', length: 30, colors: ['#f2c9c4'], finish: 'chrome' }),
    },
    {
        name: 'Ruby cat-eye',
        set: makeSet({
            shape: 'coffin',
            length: 75,
            colors: ['#8e1b2c'],
            finish: 'cat_eye',
            accent: '#f3e7c9',
            charm: { type: 'heart_charm', color: '#d4af37', nails: [3] },
        }),
    },
    {
        name: 'Micro French',
        set: makeSet({ shape: 'squoval', length: 22, colors: ['#f2d6c9'], tip: { style: 'thin', color: '#fbf8f4' } }),
    },
    {
        name: 'Beach day',
        set: makeSet({
            shape: 'oval',
            length: 45,
            colors: ['#3f88c5', '#8cc4ec'],
            finish: ['glossy', 'glossy', 'chrome', 'glossy', 'glossy'],
            charm: { type: 'seashell', color: '#d4af37', nails: [2] },
        }),
    },
];

const hero = makeSet({
    shape: 'almond',
    length: 60,
    colors: ['#f2d6c9', '#e8b4b8', '#c93d6b', '#e8b4b8', '#f2d6c9'],
    tip: { style: 'almond', color: '#fbf8f4' },
    charm: { type: 'pearl', color: '#f6efe4', nails: [2] },
});
hero.nails[2].tip = null;
hero.nails[2].finish = 'chrome';

document.getElementById('hero-art').innerHTML = drawBoard(hero, { id: 'hero' });
document.getElementById('gallery').innerHTML = SETS.map((item, i) => `
  <figure class="sample">
    ${drawBoard(item.set, { id: `sample-${i}` })}
    <figcaption>${item.name}</figcaption>
  </figure>`).join('');