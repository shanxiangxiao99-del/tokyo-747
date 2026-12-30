/* Reflections for the aircraft: a small panorama ray-traced through the city height field, refreshed as you fly. */
{
  let R,
    cube,
    pm,
    sc,
    cams,
    face = 0,
    rts = [],
    k = 0;
  const dirs = [
    [1, 0, 0, 0, -1, 0],
    [-1, 0, 0, 0, -1, 0],
    [0, 1, 0, 0, 0, 1],
    [0, -1, 0, 0, 0, -1],
    [0, 0, 1, 0, -1, 0],
    [0, 0, -1, 0, -1, 0],
  ];
  Fx.envInit = (r) => {
    R = r;
    const n = G.level ? 192 : 48;
    cube = new THREE.WebGLCubeRenderTarget(n, {
      type: THREE.HalfFloatType,
      generateMipmaps: !0,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    pm = new THREE.PMREMGenerator(R);
    const m = G.mat(
      'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
      `varying vec3 vD;uniform vec3 uE;
   void main(){vec3 d=normalize(vD);vec3 c;if(d.y>0.){c=skyL(d);float m=max(dot(d,uSun),0.);c+=uSunC*(pow(m,900.)*9.+pow(m,40.)*.05);float n=T3(vec3(d.xz/(d.y+.12)*.09,.37)).r;c=mix(c,(uSunC*.06+uAmb*.22),smoothstep(.55,.85,n)*.55*smoothstep(0.,.25,d.y));}
    else{float tg=(uE.y-4.)/max(-d.y,.002);float t=traceCity(uE,d,min(tg,9000.),40);vec3 p=uE+d*(t>0.?t:min(tg,60000.));vec2 u=huv(p.xz);float cl=TMK(u).r*255.;vec3 g;if(t>0.)g=cityHit(p,d);else if(cl<.5){vec3 q=vec3(d.x,-d.y,d.z);float F=.02+.98*pow(1.-q.y,5.);g=skyL(q)*F+vec3(.004,.012,.013)*(uSunC*.5+uAmb)+uSunC*pow(max(dot(normalize(q),uSun),0.),60.)*.7*F;}else g=vec3(.13)/PI*(uSunC*max(uSun.y,0.)*.8+uAmb)+vec3(1.,.66,.36)*.02*uNt*uNt;c=aerial(g,uE,p);}
    for(int i=uZ;i<4;i++){vec3 q=uL[i].xyz-uE;float r=length(q);c+=uLc[i]/(r*r+900.)*pow(max(dot(q/r,d),0.),24.)*2.;}
    gl_FragColor=vec4(min(c,vec3(400.)),1.);}`,
      { side: THREE.BackSide, u: { uE: (Fx.uE = { value: V3() }) } },
    );
    m.depthTest = !1;
    sc = new THREE.Scene();
    const b = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), m);
    b.frustumCulled = !1;
    sc.add(b);
    const C = new THREE.CubeCamera(0.1, 10, cube);
    cams = C;
  };
  Fx.envStep = (p, all) => {
    Fx.uE.value.copy(p);
    const o = R.getRenderTarget();
    if (all || face === 0) {
    }
    if (cams.coordinateSystem !== R.coordinateSystem) {
      cams.coordinateSystem = R.coordinateSystem;
      cams.updateCoordinateSystem();
    }
    cams.updateMatrixWorld();
    const go = (i) => {
      cube.texture.generateMipmaps = i === 5;
      R.setRenderTarget(cube, i);
      R.render(sc, cams.children[i]);
    };
    if (all) for (let i = 0; i < 6; i++) go(i);
    else go(face);
    face = (face + 1) % 6;
    if (all || face === 0) {
      k ^= 1;
      const t = pm.fromCubemap(cube.texture, rts[k]);
      rts[k] = t;
      Fx.envTex = t.texture;
      Fx.envNew = !0;
    }
    R.setRenderTarget(o);
  };
}
