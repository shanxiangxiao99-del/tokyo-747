/* Shop signs with real words on them. One picture holds them all: 32 upright boards on top, 32 long ones below.
   Red says where the letters are, green where the trim is; the colour of the board comes from each shop. */
const Sg = { V: 32, H: 32 };
{
  const N = 2048,
    c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const GO = '"Yu Gothic","Hiragino Kaku Gothic ProN",Meiryo,"Noto Sans CJK JP","Noto Sans JP",sans-serif',
    MI = '"Yu Mincho","Hiragino Mincho ProN","MS PMincho","Noto Serif CJK JP",serif',
    RO = '"Arial Rounded MT Bold","Hiragino Maru Gothic ProN","BIZ UDPGothic",Meiryo,"Noto Sans CJK JP",sans-serif',
    EN = 'Impact,"Arial Narrow","Noto Sans CJK JP",sans-serif',
    SR = 'Georgia,"Times New Roman",serif',
    SC = '"Segoe Script","Brush Script MT",Georgia,serif';
  const F = { g: ['900', GO], m: ['700', MI], r: ['900', RO], e: ['700', EN], s: ['700', SR], c: ['700', SC] };
  /* a little picture above or beside the words */
  const ic = {
    cup(x, y, s) {
      g.beginPath();
      g.moveTo(x - s * 0.4, y - s * 0.2);
      g.lineTo(x + s * 0.28, y - s * 0.2);
      g.lineTo(x + s * 0.2, y + s * 0.36);
      g.lineTo(x - s * 0.32, y + s * 0.36);
      g.fill();
      g.lineWidth = s * 0.09;
      g.beginPath();
      g.arc(x + s * 0.3, y + s * 0.02, s * 0.15, -1.5, 1.6);
      g.stroke();
      for (const q of [-0.2, 0.05]) {
        g.beginPath();
        g.moveTo(x + s * q, y - s * 0.3);
        g.quadraticCurveTo(x + s * (q + 0.12), y - s * 0.4, x + s * q, y - s * 0.52);
        g.stroke();
      }
    },
    fish(x, y, s) {
      g.beginPath();
      g.ellipse(x - s * 0.06, y, s * 0.38, s * 0.2, 0, 0, TAU);
      g.fill();
      g.beginPath();
      g.moveTo(x + s * 0.25, y);
      g.lineTo(x + s * 0.52, y - s * 0.22);
      g.lineTo(x + s * 0.52, y + s * 0.22);
      g.fill();
    },
    bowl(x, y, s) {
      g.beginPath();
      g.arc(x, y, s * 0.42, 0, Math.PI);
      g.fill();
      g.fillRect(x - s * 0.2, y + s * 0.38, s * 0.4, s * 0.08);
      g.lineWidth = s * 0.06;
      for (const q of [-0.16, 0.02]) {
        g.beginPath();
        g.moveTo(x + s * q, y - s * 0.05);
        g.lineTo(x + s * (q + 0.36), y - s * 0.52);
        g.stroke();
      }
    },
    cross(x, y, s) {
      g.fillRect(x - s * 0.13, y - s * 0.42, s * 0.26, s * 0.84);
      g.fillRect(x - s * 0.42, y - s * 0.13, s * 0.84, s * 0.26);
    },
    tooth(x, y, s) {
      g.beginPath();
      g.moveTo(x - s * 0.32, y - s * 0.28);
      g.quadraticCurveTo(x, y - s * 0.44, x + s * 0.32, y - s * 0.28);
      g.quadraticCurveTo(x + s * 0.4, y + 0.05 * s, x + s * 0.22, y + s * 0.42);
      g.quadraticCurveTo(x + s * 0.08, y + s * 0.05, x, y + s * 0.05);
      g.quadraticCurveTo(x - s * 0.08, y + s * 0.05, x - s * 0.22, y + s * 0.42);
      g.quadraticCurveTo(x - s * 0.4, y + 0.05 * s, x - s * 0.32, y - s * 0.28);
      g.fill();
    },
    mic(x, y, s) {
      g.beginPath();
      g.arc(x + s * 0.14, y - s * 0.18, s * 0.22, 0, TAU);
      g.fill();
      g.lineWidth = s * 0.16;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x + s * 0.02, y);
      g.lineTo(x - s * 0.3, y + s * 0.38);
      g.stroke();
      g.lineCap = 'butt';
    },
    book(x, y, s) {
      for (const q of [-1, 1]) {
        g.beginPath();
        g.moveTo(x + q * s * 0.03, y - s * 0.26);
        g.quadraticCurveTo(x + q * s * 0.22, y - s * 0.38, x + q * s * 0.44, y - s * 0.28);
        g.lineTo(x + q * s * 0.44, y + s * 0.28);
        g.quadraticCurveTo(x + q * s * 0.22, y + s * 0.18, x + q * s * 0.03, y + s * 0.32);
        g.fill();
      }
    },
    star(x, y, s) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU - Math.PI / 2,
          r = i % 2 ? s * 0.18 : s * 0.44;
        g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      g.fill();
    },
    glass(x, y, s) {
      g.fillRect(x - s * 0.24, y - s * 0.32, s * 0.4, s * 0.66);
      g.lineWidth = s * 0.09;
      g.beginPath();
      g.arc(x + s * 0.18, y, s * 0.16, -1.5, 1.6);
      g.stroke();
      g.beginPath();
      for (const q of [-0.16, -0.02, 0.12]) g.arc(x + s * q, y - s * 0.34, s * 0.11, 0, TAU);
      g.fill();
    },
    flower(x, y, s) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        g.beginPath();
        g.arc(x + Math.cos(a) * s * 0.23, y + Math.sin(a) * s * 0.23, s * 0.17, 0, TAU);
        g.fill();
      }
    },
    cut(x, y, s) {
      g.lineWidth = s * 0.07;
      for (const q of [-1, 1]) {
        g.beginPath();
        g.arc(x + q * s * 0.18, y + s * 0.28, s * 0.12, 0, TAU);
        g.stroke();
        g.beginPath();
        g.moveTo(x + q * s * 0.13, y + s * 0.18);
        g.lineTo(x - q * s * 0.22, y - s * 0.42);
        g.stroke();
      }
    },
  };
  const R = '#ff0000',
    T = '#00ff00';
  /* upright: 128 by 512 */
  const V = [
    ['ラーメン', 'g', 'bowl'],
    ['居酒屋', 'm', 'glass'],
    ['寿司', 'm', 'fish'],
    ['カラオケ', 'r', 'mic'],
    ['薬局', 'g', 'cross'],
    ['本屋', 'm', 'book'],
    ['喫茶店', 'm', 'cup'],
    ['歯科', 'g', 'tooth'],
    ['美容室', 'r', 'cut'],
    ['焼肉', 'm', 'star'],
    ['蕎麦', 'm', 'bowl'],
    ['ホテル', 'g', 'star'],
    ['花屋', 'm', 'flower'],
    ['珈琲', 'm', 'cup'],
    ['定食', 'g', 'bowl'],
    ['酒場', 'm', 'glass'],
    ['CAFE', 'e', 'cup'],
    ['BAR', 'e', 'glass'],
    ['BOOKS', 'e', 'book'],
    ['SUSHI', 'e', 'fish'],
    ['HOTEL', 'e', 'star'],
    ['RAMEN', 'e', 'bowl'],
    ['PIZZA', 'e', 'star'],
    ['うどん', 'r', 'bowl'],
    ['天ぷら', 'm', 'fish'],
    ['銭湯', 'm', 'star'],
    ['眼鏡', 'g', 'star'],
    ['質屋', 'm', 'star'],
    ['旅館', 'm', 'flower'],
    ['書道', 'm', 'book'],
    ['スナック', 'r', 'glass'],
    ['とんかつ', 'r', 'star'],
  ];
  V.forEach(([s, f, i], k) => {
    const x = (k % 16) * 128,
      y = ((k / 16) | 0) * 512;
    g.save();
    g.beginPath();
    g.rect(x, y, 128, 512);
    g.clip();
    g.strokeStyle = T;
    g.lineWidth = 5;
    g.strokeRect(x + 9, y + 9, 110, 494);
    g.fillStyle = g.strokeStyle = T;
    ic[i](x + 64, y + 68, 74);
    g.fillStyle = R;
    const L = [...s],
      lat = /[A-Z]/.test(s),
      top = 122,
      h = (492 - top) / L.length,
      z = Math.min(lat ? 96 : 98, h * (lat ? 1.02 : 0.98));
    g.font = `${F[f][0]} ${z}px ${F[f][1]}`;
    L.forEach((q, j) => {
      const cy = y + top + h * (j + 0.5);
      if (q === 'ー') {
        g.save();
        g.translate(x + 64, cy);
        g.rotate(Math.PI / 2);
        g.scale(1, -1);
        g.fillText(q, 0, 0);
        g.restore();
      } else g.fillText(q, x + 64, cy + z * 0.04, 108);
    });
    g.restore();
  });
  /* long: 512 by 128, four in a row from the middle of the picture down */
  const H = [
    ['ラーメン横丁', 'g', 'bowl'],
    ['COFFEE', 'e', 'cup'],
    ['居酒屋 とり', 'm', 'glass'],
    ['BAKERY', 's', 'star'],
    ['ドラッグ くすり', 'g', 'cross'],
    ['BOOKS & CAFE', 's', 'book'],
    ['寿司 さくら', 'm', 'fish'],
    ['PIZZERIA', 's', 'star'],
    ['美容室 HANA', 'r', 'cut'],
    ['BURGER', 'e', 'star'],
    ['焼肉 牛丸', 'm', 'star'],
    ['FLOWERS', 'c', 'flower'],
    ['とんかつ まる', 'r', 'star'],
    ['HOTEL', 'e', 'star'],
    ['歯科クリニック', 'g', 'tooth'],
    ['KARAOKE', 'e', 'mic'],
    ['うどん そば', 'm', 'bowl'],
    ['PHARMACY', 'e', 'cross'],
    ['純喫茶 ルナ', 'm', 'cup'],
    ['RECORDS', 'e', 'star'],
    ['たこ焼き', 'r', 'star'],
    ['SUSHI BAR', 'e', 'fish'],
    ['スーパー 青空', 'g', 'star'],
    ['24H OPEN', 'e', 'star'],
    ['花と緑', 'm', 'flower'],
    ['DINER', 'c', 'bowl'],
    ['中華料理', 'm', 'bowl'],
    ['BARBER', 's', 'cut'],
    ['古本 文庫', 'm', 'book'],
    ['WINE & BAR', 's', 'glass'],
    ['おにぎり', 'r', 'star'],
    ['TOY SHOP', 'r', 'star'],
  ];
  H.forEach(([s, f, i], k) => {
    const x = (k % 4) * 512,
      y = 1024 + ((k / 4) | 0) * 128;
    g.save();
    g.beginPath();
    g.rect(x, y, 512, 128);
    g.clip();
    g.fillStyle = g.strokeStyle = T;
    g.lineWidth = 5;
    g.strokeRect(x + 8, y + 8, 496, 112);
    ic[i](x + 66, y + 64, 78);
    g.fillStyle = R;
    let z = 84;
    g.font = `${F[f][0]} ${z}px ${F[f][1]}`;
    const w = g.measureText(s).width;
    if (w > 376) {
      z *= 376 / w;
      g.font = `${F[f][0]} ${z}px ${F[f][1]}`;
    }
    g.fillText(s, x + 304, y + 66);
    g.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.flipY = !1;
  t.anisotropy = 8;
  t.generateMipmaps = !0;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  G.u.tSg = { value: t };
  /* where a board sits in the picture: k 0-31 upright, 32-63 long; u,v from the top left corner */
  Sg.glsl = `uniform sampler2D tSg;vec2 sgn(float k,vec2 q){if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec2(0.);q=clamp(q,.012,.988);vec2 o=k<32.?vec2(mod(k,16.)+q.x,(floor(k/16.)+q.y)*4.)/16.:vec2((mod(k-32.,4.)+q.x)/4.,.5+(floor((k-32.)/4.)+q.y)/16.);return texture(tSg,o).rg;}
vec2 sgg(float k,vec2 q,vec2 dx,vec2 dy){if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec2(0.);q=clamp(q,.012,.988);vec2 s=k<32.?vec2(1./16.,.25):vec2(.25,1./16.);vec2 o=k<32.?vec2(mod(k,16.)+q.x,(floor(k/16.)+q.y)*4.)/16.:vec2((mod(k-32.,4.)+q.x)/4.,.5+(floor((k-32.)/4.)+q.y)/16.);return textureGrad(tSg,o,dx*s,dy*s).rg;}`;
}
