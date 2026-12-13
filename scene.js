// The route is expressed in viewport heights. Positive Y is up.
function voyage(canvas, assets) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
  })
  if (!gl) return null
  const head = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform float t,stage,speed,travel;
uniform vec2 pointer;
uniform sampler2D noiseMap;
uniform sampler2D photo;
uniform vec3 body;
uniform vec3 sun;
uniform vec3 tint;
uniform float kind,turn,tilt,fade;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float sq(float a){return a*a;}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
`
  const quad =
    head +
    `
out vec2 pos;
void main(){
 vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 pos=(v-.5)*resolution/resolution.y;
 gl_Position=vec4(v*2.-1.,0.,1.);
}`
  const fragment =
    head +
    `
in vec2 pos;
out vec4 color;
`
  function program(vert, frag) {
    const p = gl.createProgram()
    for (const [src, type] of [
      [vert, gl.VERTEX_SHADER],
      [frag, gl.FRAGMENT_SHADER],
    ]) {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(p, s)
      gl.deleteShader(s)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
    const loc = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const u = gl.getActiveUniform(p, i)
      loc[u.name] = gl.getUniformLocation(p, u.name)
    }
    gl.useProgram(p)
    if (loc.noiseMap) gl.uniform1i(loc.noiseMap, 1)
    return { p, loc }
  }
  const sky = program(
    quad,
    fragment +
      `
void main(){
 vec2 uv=pos+pointer*.008;
 vec2 p=rot(-.44+.12*sin(stage*1.55))*uv/(1.+.055*stage);
 p+=vec2(.10-.23*stage,.04*sin(stage*2.)-.013);
 vec3 mw=texture(photo,vec2(.485,.5)+p*vec2(.36,-.72)).rgb;
 vec2 q=p*vec2(.48,.74)+.35;
 vec3 d=texture(noiseMap,q).rgb-.5;
 vec3 e=texture(noiseMap,q*2.+.12*d.xy).rgb-.5;
 vec3 g=texture(noiseMap,q*5.+.03*e.xy).rgb-.5;
 float dust=d.r+.52*d.g+.24*d.b+.45*e.r+.2*e.g+.17*g.r+.10*g.b;
 float band=exp(-abs(p.y+d.r*.13)*5.);
 float nebula=pow(max(.0,.51+dust*.94),2.)*(.18+.82*band);
 float cool=smoothstep(1.65,2.9,stage);
 vec3 amber=mix(vec3(.49,.26,.16),vec3(.11,.24,.56),cool);
 vec3 hue=mix(vec3(.095,.16,.29),amber,smoothstep(-.1,.48,uv.x+d.r*.23));
 vec3 bg=vec3(.009,.015,.029)+hue*(.12+nebula*1.3)*(.58+.42*band);
 bg+=mw*mix(vec3(.80,.85,1.),vec3(1.26,.84,.6),smoothstep(.0,.65,uv.x)*(1.-cool))*.85;
 bg+=vec3(.07,.08,.10)*max(0.,e.b)*band*band;
 bg*=1.-.27*exp(-10.*dot(uv,uv));
 bg+=.006*(hash(gl_FragCoord.xy)-.5);
 color=vec4(bg,1.);
}`,
  )
  // Stars live in a perspective volume. On a fast scroll the closest ones stretch radially.
  const stars = program(
    head +
      `
out vec2 local;
out vec3 lum;
out float brightness;
void main(){
 float id=float(gl_InstanceID);
 vec2 h=vec2(hash(vec2(id,14)),hash(vec2(13,id)));
 float layer=hash(vec2(id,173));
 float z=fract(layer-travel*.095);
 vec2 p=(h-.5)*vec2(2.8,1.8)/(z+.23);
 p=rot(stage*.11)*p+pointer*.02/(z+.35);
 vec2 dir=normalize(p+.00001);
 vec2 corner=vec2((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1.:-1.,(gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1.:-1.);
 float power=hash(vec2(id,1273));
 float flare=pow(power,22.);
 float radius=(1.3+flare*4.5)/(z+.55);
 brightness=(.20+.68*power+1.4*flare)*(.82+.18*sin(t*(.5+power)+id))*smoothstep(.0,.09,z)*(1.-smoothstep(.87,1.,z));
 float line=1.+speed*min(28.,length(p)*11./(z+.15));
 vec2 size=vec2(radius*line,radius);
 p+=mat2(dir,vec2(-dir.y,dir.x))*corner*size/max(resolution.y,700.);
 lum=mix(vec3(.65,.8,1.),vec3(1.,.79,.59),hash(vec2(id,658.)));
 local=corner;
 gl_Position=vec4(p*2.*resolution.y/resolution,0.,1.);
}`,
    `#version 300 es
precision highp float;
in vec2 local;
in vec3 lum;
in float brightness;
out vec4 color;
void main(){
 float d=dot(local,local);
 color=vec4(lum*(exp(-26.*d)+.092*exp(-4.*d))*brightness,1.);
}`,
  )
  const sphere = program(
    quad,
    fragment +
      `
vec2 project(vec3 n){
 n.xy=rot(tilt)*n.xy;
 if(kind==1.) n.yz=rot(-1.04)*n.yz;
 return vec2(atan(n.x,n.z)*.15915494+turn,.5-asin(clamp(n.y,-1.,1.))*.31830989);
}
void main(){
 vec2 p=(pos-body.xy)/body.z;
 float dist=length(p);
 float h=(dist-1.)*body.z;
 float pixel=1./resolution.y;
 vec3 L=normalize(sun);
 float facing=max(0.,dot(normalize(p),normalize(sun.xy)));
 float mars=float(kind==1.);
 float edge=.001+.032*min(body.z,1.);
 float k=exp(-max(0.,h)/edge);
 float fres=pow(facing,4.);
 if(h>edge*8.)discard;
 vec3 col=vec3(0.);
 float alpha=1.-smoothstep(-pixel,pixel,h);
 if(h<pixel){
 vec3 n=vec3(p,sqrt(max(0.,1.-dist*dist)));
 vec2 uv=project(n);
 vec3 albedo=texture(photo,uv).rgb;
 float diffuse=dot(n,L);
 float lit=pow(max(0.,diffuse),.73);
 float rim=pow(1.-n.z,4.);
 float detail=texture(noiseMap,uv*12.).b;
 if(kind==1.){
 vec3 rough=texture(noiseMap,uv*vec2(8.,4.)).rgb-.5;
 vec3 micro=texture(noiseMap,uv*vec2(22.,11.)+.015*rough.rg).rgb-.5;
 float surf=dot(albedo,vec3(.47,.32,.21));
 float relief=rough.b*.32+rough.g*.45+rough.r*.65+micro.g*.28+micro.b*.36;
 float terrain=clamp((surf-.38)*2.9+.59+relief*.38,.04,1.55);
 float grazing=exp(-n.z*5.2);
 vec2 offset=vec2(-.00006,.00036);
 float grad=surf-dot(texture(photo,uv+offset).rgb,vec3(.47,.32,.21));
 float roughness=rough.g-texture(noiseMap,(uv+offset*.52)*vec2(8.,4.)).g+.5;
 float high=clamp(1.+grad*17.+roughness*2.5,.15,2.4);
 vec3 red=mix(vec3(.41,.115,.058),vec3(1.,.55,.31),terrain*.82);
 col=vec3(.011,.012,.018)+red*pow(terrain,1.7)*(.045+.62*grazing+.68*lit)*(.18+.82*high);
 col+=vec3(.96,.29,.08)*grazing*(.12+.28*fres);
 col+=tint*(.31+fres*.42)*exp(h/.012);
 col+=vec3(1.,.79,.49)*exp(h/.002)*(.46+.55*fres);
 }else{
 float val=dot(albedo,vec3(.33));
 float gas=float(kind>=3.);
 vec3 rock=mix(vec3(val)*tint*1.65,albedo*tint*1.34,gas);
 vec3 base=vec3(.012,.014,.023)+rock*.024;
 float contrast=clamp(1.+(val-.5)*1.4,.18,1.6);
 col=base+rock*(.4+.6*contrast)*lit*1.15;
 col+=tint*(.12+.85*fres)*rim*(.46+.22*gas);
 col+=tint*exp(-n.z*3.)*(.055+.35*facing)*gas;
 col+=vec3(detail-.5)*.018*lit;
 }
 }
 float air=(.5*k+.5*exp(-max(h,0.)/(edge*.12)))*(.12+.88*fres);
 float outer=air*(.32+mars*.65);
 vec3 light=tint*outer;
 color=vec4((col*alpha+light*(1.-alpha))*fade,alpha*fade);
}`,
  )
  const flare = program(
    quad,
    fragment +
      `
void main(){
 vec2 p=pos-body.xy;
 p=rot(body.z)*p;
 float d=length(p);
 float skyward=smoothstep(-.05,.002,p.y);
 float along=length(p*vec2(.42,2.4));
 vec3 light=vec3(1.,.36,.105)*(.26*exp(-d*4.)+.41*exp(-along*5.));
 light+=vec3(1.,.56,.19)*(.77*exp(-d*19.)+.74*exp(-along*15.));
 light+=vec3(1.,.88,.68)*(1.75*exp(-d*60.)+1.45*exp(-along*65.));
 light*=.39+.61*skyward;
 light+=vec3(1.,.69,.43)*exp(-abs(p.y)*820.-abs(p.x)*4.)*.55;
 light+=vec3(1.,.47,.24)*exp(-abs(p.y-.004)*300.-abs(p.x)*2.5)*.12;
 light+=vec3(1.,.95,.82)*(1.-smoothstep(.009,.012,d))*smoothstep(-.002,.001,p.y);
 color=vec4(light*fade,1.);
}`,
  )
  const images = {}
  let done = 0
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  for (const name of ['sky', 'mars', 'noise', 'moon', 'jupiter', 'neptune']) {
    const im = new Image()
    im.onload = () => {
      let source = im
      const max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), innerWidth < 820 ? 4096 : 8192)
      if (im.width > max) {
        source = document.createElement('canvas')
        source.width = max
        source.height = (max * im.height) / im.width
        source.getContext('2d').drawImage(im, 0, 0, source.width, source.height)
      }
      const tex = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      if (aniso && name === 'mars')
        gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4)
      gl.generateMipmap(gl.TEXTURE_2D)
      images[name] = tex
      done++
    }
    im.src = assets[name]
  }
  const smooth = (a, b, x) => {
    let u = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)
  }
  let started = false
  return (s, time, x, y, velocity, quality) => {
    if (done < 6 || gl.isContextLost()) return false
    const ratio = Math.min(devicePixelRatio, Math.sqrt(quality / (innerWidth * innerHeight)))
    const w = Math.round(innerWidth * ratio),
      h = Math.round(innerHeight * ratio)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
    }
    const aspect = w / h,
      small = smooth(1.32, 0.55, aspect),
      m = Math.min(1, 0.48 + 0.56 * aspect)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, images.noise)
    gl.activeTexture(gl.TEXTURE0)
    const use = (pr, tex) => {
      const { p, loc: l } = pr
      gl.useProgram(p)
      gl.uniform2f(l.resolution, w, h)
      gl.uniform1f(l.t, time)
      gl.uniform1f(l.stage, s)
      gl.uniform1f(l.travel, s * 2.4 + time * 0.046)
      gl.uniform1f(l.speed, velocity)
      gl.uniform2f(l.pointer, x, y)
      if (tex) gl.bindTexture(gl.TEXTURE_2D, images[tex])
      return l
    }
    const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.disable(gl.BLEND)
    use(sky, 'sky')
    tri()
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    use(stars)
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 4300)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    function planet(tex, id, cx, cy, r, sun, tint, turn, tilt, fade = 1) {
      if (fade <= 0 || Math.abs(cx) > aspect / 2 + r + 0.27 || Math.abs(cy) > 0.77 + r) return
      const l = use(sphere, tex)
      gl.uniform3f(l.body, cx, cy, r)
      gl.uniform3fv(l.sun, sun)
      gl.uniform3fv(l.tint, tint)
      gl.uniform1f(l.kind, id)
      gl.uniform1f(l.turn, turn)
      gl.uniform1f(l.tilt, tilt)
      gl.uniform1f(l.fade, fade)
      tri()
    }
    const drift = Math.sin(time * 0.19) * 0.004
    const warm = [1, 0.65, 0.42],
      blue = [0.61, 0.76, 1]
    // Distant rocky satellites pass the camera on opposite sides.
    if (s < 2.4) {
      let z = Math.max(0.13, 1 - s * 0.46)
      planet(
        'moon',
        2,
        (-aspect * 0.362) / z + x * 0.011,
        (0.063 + 0.13 * small) / z + drift + y * 0.012,
        (0.026 * m) / z,
        [0.83, -0.42, -0.62],
        [0.93, 0.82, 0.72],
        0.27 + time * 0.001,
        -0.6,
        1 - smooth(1.52, 2.16, s),
      )
      z = Math.max(0.12, 1 - s * 0.74)
      planet(
        'moon',
        2,
        (aspect * (0.316 - 0.028 * small)) / z + x * 0.017,
        (0.217 + 0.054 * small) / z + drift + y * 0.016,
        (0.091 * m) / z,
        [-0.59, -0.84, -0.86],
        warm,
        0.62 + 0.018 * s + time * 0.00055,
        0.54,
        1 - smooth(0.74, 1.3, s),
      )
    }
    if (s > 1.15) {
      const k = s - 3
      let z = Math.max(0.17, 1 - k * 0.89)
      planet(
        'neptune',
        4,
        (aspect * (0.427 + 0.08 * small) + 0.08 * Math.sin(k * 3) + 0.52 * smooth(0.08, 1, k)) / z +
          x * 0.038,
        (0.07 + 0.19 * small) / z + y * 0.03,
        (0.53 * m) / (k < 0 ? 1 - k * 2.8 : z),
        [-1, 0.32, -0.41],
        [0.8, 1, 1.29],
        0.58 + time * 0.001 + s * 0.045,
        -0.38,
        smooth(1.7, 2.7, s) * (1 - smooth(3.72, 4, s)),
      )
    }
    if (s > 2.75) {
      const k = s - 4,
        z = Math.max(0.22, 1 - k * 0.94)
      planet(
        'moon',
        2,
        (-aspect * 0.41 - 0.52 * smooth(0.08, 1, k)) / z + x * 0.04,
        (0.04 + 0.25 * small) / z + y * 0.03,
        (0.56 * m) / (k < 0 ? 1 - k * 2.5 : z),
        [0.9, 0.46, -0.61],
        blue,
        0.35 + time * 0.0008 + s * 0.03,
        0.4,
        smooth(2.75, 3.72, s) * (1 - smooth(4.77, 4.98, s)),
      )
    }
    if (s > 0.12 && s < 3.2) {
      const k = s - 2,
        z = Math.max(0.16, 1 - 0.92 * k)
      planet(
        'jupiter',
        3,
        (-aspect * (0.48 + 0.06 * small) + 0.027 * Math.sin(k * 2) - 0.6 * smooth(0.08, 1, k)) / z +
          x * 0.031,
        (0.02 + 0.23 * small - 0.24 * k) / z + y * 0.036,
        (0.66 * m) / (k < 0 ? 1 - k * 1.9 : z),
        [0.72, 0.57, -0.55],
        [1, 0.79, 0.64],
        0.56 + time * 0.0017 + s * 0.036,
        -0.29,
        smooth(0.12, 0.96, s) * (1 - smooth(2.4, 3, s)),
      )
    }
    if (s < 1.2) {
      const r = Math.max(1.09, aspect * 1.08) + s * 0.83
      const cx = -aspect * 0.063 + 0.025 * x - 0.31 * s
      const top = -0.105 - 0.024 * small + drift + 0.014 * y - 0.61 * s * s - 0.23 * s
      const cy = top - r
      const ang = (0.096 + 0.15 * s) * Math.min(1, aspect)
      const sx = cx + Math.sin(ang) * r,
        sy = cy + Math.cos(ang) * r
      planet(
        'mars',
        1,
        cx,
        cy,
        r,
        [0.09, 1, -1.96],
        [1, 0.388, 0.126],
        0.558 + time * 0.00035 + s * 0.095,
        0.09 - 0.13 * s,
      )
      gl.blendFunc(gl.ONE, gl.ONE)
      const l = use(flare)
      gl.uniform3f(l.body, sx, sy + 0.0005, ang)
      gl.uniform1f(l.fade, 1 - smooth(0.56, 0.99, s))
      tri()
    }
    if (s > 4.15)
      planet(
        'neptune',
        4,
        0.18 * aspect,
        -2.045 - (5 - s) * 0.9,
        1.71,
        [0.3, 1, -1.2],
        [0.47, 0.81, 1.6],
        time * 0.0007 + s * 0.08,
        0.14,
      )
    if (!started) {
      canvas.classList.add('ready')
      started = true
    }
    return true
  }
}
