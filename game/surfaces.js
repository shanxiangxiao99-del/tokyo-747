/* Poly Haven scans, local only. See MATERIALS.md for file names and CC0 sources.
   Make one mipmapped sample cover colour variation, relief and gloss on the ground. */
const Surfaces = { count: 0 };
{
  const size = G.level === 2 ? 1024 : 512;
  // City.load can construct materials while these maps are still decoding.
  if (G.enhanced) for (const key of ['tAsphalt', 'tConcrete', 'tTurf']) G.u[key] = { value: null };
  const texture = (data, n = size) => {
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.flipY = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = G.level === 2 ? 4 : 2;
    t.needsUpdate = true;
    return t;
  };
  const pixels = async (id, channel, scratch) => {
    const image = new Image();
    image.src = 'textures/' + id + '_' + channel + '_1k.jpg';
    await image.decode();
    // Another member of this batch may already have failed.
    if (scratch?.finished) return;
    if (image.naturalWidth !== 1024 || image.naturalHeight !== 1024) throw Error('Unexpected map size');
    let ctx = scratch?.shared && scratch.ctx;
    if (!ctx) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      ctx = c.getContext('2d', { willReadFrequently: true });
      if (scratch?.shared) {
        ctx.globalCompositeOperation = 'copy';
        scratch.canvas = c;
        scratch.ctx = ctx;
      }
    }
    ctx.drawImage(image, 0, 0, size, size);
    return new Uint8Array(ctx.getImageData(0, 0, size, size).data.buffer);
  };
  const linear = Float32Array.from({length: 256}, (_, i) => {
    const x = i / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  const packed = async (id, grass) => {
    // Ultra mineral maps can share a canvas while their images decode independently.
    const scratch = { shared: size === 1024 && !grass };
    let rgb, n, arm;
    try {
      [rgb, n, arm] = await Promise.all(
        (grass ? ['diff'] : ['diff', 'nor_gl', 'arm']).map(channel => pixels(id, channel, scratch))
      );
    } finally {
      // Even when canvases are not shared (512px), later callbacks
      // should stop after a failed batch instead of doing useless readback.
      scratch.finished = true;
      if (scratch.canvas) scratch.canvas.width = scratch.canvas.height = 0;
      scratch.canvas = scratch.ctx = null;
    }
    // Modulate the game's own material colours. Keep each mip chain centred
    // on the same reflectance so the distant city doesn't change brightness.
    // In ultra quality, each four-byte diffuse pixel is no longer needed after its luminance
    // is read. Reuse those bytes for the same Float32 intermediate; the
    // second pass replaces that word with the final packed material pixel.
    // The small images retain the original independent buffer path.
    const luma = size === 1024
      ? new Float32Array(rgb.buffer, rgb.byteOffset, size * size)
      : new Float32Array(size * size);
    let total = 0;
    if (size === 1024) {
      for (let i = 0, j = 0; i < rgb.length; i += 4, j++) {
        const y = 0.213 * linear[rgb[i]] + 0.715 * linear[rgb[i+1]] + 0.072 * linear[rgb[i+2]];
        // fround matches the old array write/read before summation.
        const v = Math.fround(y * (arm ? 0.45 + 0.55 * arm[i] / 255 : 1));
        luma[j] = v;
        total += v;
      }
    } else {
      for (let i = 0, j = 0; i < rgb.length; i += 4, j++) {
        const y = 0.213 * linear[rgb[i]] + 0.715 * linear[rgb[i+1]] + 0.072 * linear[rgb[i+2]];
        luma[j] = y * (arm ? 0.45 + 0.55 * arm[i] / 255 : 1);
        total += luma[j];
      }
    }
    const scale = 128 * luma.length / Math.max(total, 1);
    for (let i = 0, j = 0; i < rgb.length; i += 4, j++) {
      rgb[i] = Math.min(255, Math.round(luma[j] * scale));
      rgb[i+1] = n ? n[i] : 128;
      rgb[i+2] = n ? n[i+1] : 128;
      rgb[i+3] = arm ? arm[i+1] : 255;
    }
    return texture(rgb);
  };
  const metal = async () => {
    const [n, rough] = await Promise.all(['nor_gl', 'rough'].map(ch => pixels('blue_metal_plate', ch)));
    // Three multiplies the green channel by the material's scalar roughness.
    // Centre the scan at 0.75 so the painted airframe stays satin, even at a distance.
    let sum = 0;
    for (let i = 1; i < rough.length; i += 4) sum += rough[i];
    const offset = 191 - sum / (size * size);
    for (let i = 1; i < rough.length; i += 4) rough[i] = clamp(Math.round(rough[i] + offset), 90, 255);
    const normal = texture(n), gloss = texture(rough);
    Surfaces.paint = (x, y, strength) => {
      const normalMap = normal.clone(), roughnessMap = gloss.clone();
      normalMap.repeat.set(x, y);
      roughnessMap.repeat.set(x, y);
      return { normalMap, roughnessMap, normalScale: new THREE.Vector2(strength, strength) };
    };
  };
  /* eight more scans in one array: colour relative to its mean (square root, a quarter), then normal xy and roughness.
     0 clay tiles, 1 slates, 2 pantiles, 3 profiled sheet, 4 bark, 5 paving, 6 rock, 7 stucco */
  const MATS = 8,
    ms = G.level === 2 ? 1024 : 512;
  if (G.enhanced) {
    const t = new THREE.DataArrayTexture(new Uint8Array(4 * MATS * 2).fill(128), 1, 1, MATS * 2);
    t.needsUpdate = true;
    G.u.tMat = { value: t };
  }
  const mats = async () => {
    let data = new Uint8Array(ms * ms * 4 * MATS * 2);
    if (ms === 1024) {
      let scratch, ctx, finished = false;
      try {
        await Promise.all(
          Array.from({ length: MATS * 2 }, async (_, i) => {
            const im = new Image();
            im.src = `textures/mat${i >> 1}${i & 1 ? 'n' : ''}.jpg`;
            await im.decode();
            if (finished) return;
            // Each callback draws and copies synchronously. Reuse one
            // full-size canvas without blending in the previous layer.
            if (!scratch) {
              scratch = document.createElement('canvas');
              scratch.width = scratch.height = ms;
              ctx = scratch.getContext('2d', { willReadFrequently: true });
              ctx.globalCompositeOperation = 'copy';
            }
            ctx.drawImage(im, 0, 0, ms, ms);
            data.set(ctx.getImageData(0, 0, ms, ms).data, i * ms * ms * 4);
          }),
        );
      } catch (err) {
        // No upload will occur after a failed layer. Drop the unused array.
        data = null;
        throw err;
      } finally {
        finished = true;
        if (scratch) scratch.width = scratch.height = 0;
        scratch = ctx = null;
      }
    } else {
      try {
        await Promise.all(
          Array.from({ length: MATS * 2 }, async (_, i) => {
            const im = new Image();
            im.src = `textures/mat${i >> 1}${i & 1 ? 'n' : ''}.jpg`;
            await im.decode();
            // A previous failure means this array will never be uploaded.
            if (!data) return;
            const c = document.createElement('canvas');
            c.width = c.height = ms;
            const g = c.getContext('2d', { willReadFrequently: true });
            g.drawImage(im, 0, 0, ms, ms);
            data.set(g.getImageData(0, 0, ms, ms).data, i * ms * ms * 4);
          }),
        );
      } catch (err) {
        data = null;
        throw err;
      }
    }
    const t = new THREE.DataArrayTexture(data, ms, ms, MATS * 2);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = G.level === 2 ? 4 : 2;
    t.needsUpdate = true;
    /* once it is on the card nobody needs it here */
    t.onUpdate = () => {
      t.onUpdate = null;
      t.image = { data: null, width: ms, height: ms, depth: MATS * 2 };
    };
    G.u.tMat.value.dispose();
    G.u.tMat.value = t;
  };
  Surfaces.mat = !G.enhanced
    ? ''
    : `
#define TK_MAT
uniform highp sampler2DArray tMat;
/* layer, place in metres, metres per repeat, size of a pixel in metres. c: colour round its own mean; returns normal xy and roughness */
vec3 scan(float k,vec2 p,float sp,float px,out vec3 c){float l=max(0.,log2(${ms}.*px/sp));vec2 q=p/sp;c=textureLod(tMat,vec3(q,k*2.),l).rgb;c*=c*4.;vec3 n=textureLod(tMat,vec3(q,k*2.+1.),l).rgb;return vec3((n.xy-128./255.)*2.,n.z);}
`;
  Surfaces.load = async () => {
    if (!G.enhanced) return;
    const material = async (id, uniform) => {
      try {
        if (uniform) G.u[uniform].value = await packed(id, id === 'grass_ground');
        else await metal();
        Surfaces.count++;
      } catch (err) {
        console.warn('Using procedural material for ' + id, err);
        if (uniform) G.u[uniform].value = texture(new Uint8Array([128, 128, 128, 255]), 1);
      }
    };
    await Promise.all([
      material('asphalt_02', 'tAsphalt'),
      material('concrete_floor_02', 'tConcrete'),
      material('grass_ground', 'tTurf'),
      material('blue_metal_plate'),
      mats().catch((err) => console.warn('Using procedural roofs', err)),
    ]);
  };
  // R = diffuse luminance with baked occlusion, GB = tangent normal XY, A = roughness.
  // Use metre-based UVs and the projected footprint, including inside divergent branches.
  Surfaces.glsl = !G.enhanced ? '' : `
#define TK_SURFACE
uniform sampler2D tAsphalt,tConcrete,tTurf;
vec4 surfaceMap(sampler2D tex, vec2 p, float span, float footprint){
  float fade=1.-smoothstep(.16,1.4,footprint);
  if(fade<=0.)return vec4(1.,0.,0.,.85);
  vec4 m=textureLod(tex,p/span,max(0.,log2(${size}.0*footprint/span)));
  vec2 slope=(m.gb-vec2(128./255.))*2.;
  return vec4(1.+(m.r*(255./128.)-1.)*fade,slope*fade,mix(.85,m.a,fade));
}
// Broad daylight highlight on dry mineral surfaces, narrower on wet tarmac.
// Visibility uses the same city and aircraft shadows as the diffuse lighting.
vec3 paveLight(vec3 a, vec3 pos, vec3 n, vec3 viewDir, float ao, float rough, float cover){
  vec3 up=vec3(0,1,0);
  float vis=sunVis(pos,up);
  vec3 c=litv(a,pos,n,ao,vis);
  if(cover>0. && vis>0.){
    vec3 h=uSun+viewDir;
    float nh=max(dot(n,h)*inversesqrt(max(dot(h,h),1.e-5)),0.);
    float gloss=1.-clamp(rough*(1.-.66*uWet),0.,1.);
    float power=12.+gloss*gloss*190.;
    float rim=1.-clamp(dot(n,viewDir),0.,1.);
    float weight=(.015+.055*rim*rim)*(.3+.7*gloss);
    c+=uSunC*vis*cover*weight*max(dot(n,uSun),0.)*pow(min(nh,1.),power)*(power+2.)/(8.*PI);
  }
  return c;
}
`;
}
