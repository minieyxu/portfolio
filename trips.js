import pavilions from './assets/mail/china/pavilions.jpg';
import garden from './assets/mail/china/garden.jpg';
import coast from './assets/mail/china/coast.jpg';
import pond from './assets/mail/china/pond.jpg';
import koi from './assets/mail/china/koi.jpg';
import heart from './assets/mail/china/heart.jpg';
import lakeView from './assets/mail/china/lake.jpg';
import fan from './assets/mail/china/fan.png';
import lotusLeaf from './assets/mail/china/lotus-leaf.png';
import lotus from './assets/mail/china/lotus.png';
import hainan from './assets/mail/HainanStamp.jpg';
import postcardStamp from './assets/postcard-stamp.png';
import redSeal from './assets/seal.png';

import reflection from './assets/mail/rainier/reflection.jpg';
import lake from './assets/mail/rainier/lake.jpg';
import glacier from './assets/mail/rainier/glacier.jpg';
import trail from './assets/mail/rainier/trail.jpg';
import meadows from './assets/mail/rainier/meadows.jpg';
import mountain from './assets/mail/rainier/mountain.jpg';
import meadowSign from './assets/mail/rainier/meadow-sign.jpg';
import bouquet from './assets/mail/rainier/bouquet.png';

export default [
  {
    place: 'China',
    seal: hainan,
    backupSeal: redSeal,
    note: '中国',
    noteLang: 'zh-Hans',
    decoration: lotus,
    leaf: lotusLeaf,
    fan,
    photos: [
      [pavilions, 'Lantern-lit rooftops at night'],
      [garden, 'A pavilion framed by trees'],
      [koi, 'Koi gathering at the surface'],
      [coast, 'A stairway above the sea'],
      [pond, 'Pink lotus and seedpods'],
      [heart, 'Two people making a heart by the carved rock'],
      [lakeView, 'Lotus leaves and distant hills across the lake'],
    ],
  },
  {
    place: 'Mount Rainier',
    seal: postcardStamp,
    note: 'Washington, USA',
    photos: [
      [reflection, 'Mount Rainier reflected in the lake at sunset'],
      [meadows, 'Mountain ridges beyond the alpine meadow'],
      [trail, 'Trail signs for Tipsoo Lake and the Pacific Crest Trail'],
      [mountain, 'Mount Rainier above a rocky trail'],
      [lake, 'Turquoise lake through the trees'],
      [glacier, 'Glaciers on Mount Rainier'],
      [meadowSign, 'A sign asking hikers to protect the meadows'],
    ],
    decoration: bouquet,
  },
];
