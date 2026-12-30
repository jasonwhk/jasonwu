import * as T from "three";

// Keep the brightest parts of the sky and snow in linear light until the
// final exposure pass. Battery saver draws directly into the canvas.
export function makeLens(renderer) {
  const gl = renderer.getContext();
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  // Some mobile drivers allow 16-bit colour targets only without multisampling.
  const supported = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    hdr ? gl.RGBA16F : gl.RGBA8,
    gl.SAMPLES,
  );
  const samples = Array.from(supported || []).find((n) => n <= 4) || 0;
  const frame = new T.WebGLRenderTarget(1, 1, { type, samples });
  const low = () => new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const spill = low(),
    blur = low();
  const quad = new T.PlaneGeometry(2, 2);
  const camera = new T.Camera();
  const pixel = { value: new T.Vector2() },
    motion = { value: 0 };
  function pass(source, code) {
    const plane = new T.Mesh(
      quad,
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          image: { value: source.texture },
          glow: { value: blur.texture },
          pixel,
          motion,
        },
        vertexShader:
          "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `varying vec2 v;
 uniform vec2 pixel;
 uniform sampler2D image,glow;
 uniform float motion;
 vec3 box4(sampler2D img, vec2 uv,vec2 p){
 return .25*(texture2D(img,uv+p).rgb+texture2D(img,uv-p).rgb+
 texture2D(img,uv+vec2(p.x,-p.y)).rgb+texture2D(img,uv+vec2(-p.x,p.y)).rgb);
 }
 void main(){
 ${code}
 }`,
      }),
    );
    plane.frustumCulled = false;
    return plane;
  }
  const bright = pass(
    frame,
    `
 vec3 rgb=box4(image,v,pixel*1.6);
 float peak=max(rgb.r,max(rgb.g,rgb.b));
 gl_FragColor=vec4(rgb*smoothstep(.64,1.08,peak),1.);`,
  );
  const scatter = pass(
    spill,
    `
 vec3 c=box4(image,v,pixel*3.)*.45+box4(image,v,pixel*8.)*.35+box4(image,v,pixel*15.)*.2;
 gl_FragColor=vec4(c,1.);`,
  );
  const output = pass(
    frame,
    `
 vec2 axis=v-vec2(.5,.53);
 float radial=dot(axis,axis);
 vec2 sweep=axis*motion*smoothstep(.065,.36,radial);
 vec3 c=texture2D(image,v).rgb*.64;
 c+=.18*(texture2D(image,v+sweep).rgb+texture2D(image,v-sweep).rgb);
 vec3 mist=box4(glow,v,pixel*4.5)*.6+box4(glow,v,pixel*10.)*.4;
 c+=mist*vec3(.154,.127,.107);
 // Gentle contrast toe and highlight shoulder.
 c=max(vec3(.0),c*1.11-.019);
 c=c/(1.+max(c-.61,0.)*.74);
 c+=vec3(.012,.012,.027)*(1.-smoothstep(.0,.32,c.g));
 c*=1.025-.49*radial;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 `,
  );
  return function (scene, eye, quality, shutter) {
    if (!quality) {
      if (frame.width > 1) {
        frame.setSize(1, 1);
        spill.setSize(1, 1);
        blur.setSize(1, 1);
      }
      renderer.render(scene, eye);
      return;
    }
    const { width: w, height: h } = renderer.domElement;
    frame.setSize(w, h);
    for (const target of [spill, blur])
      target.setSize(Math.ceil(w / 5), Math.ceil(h / 5));
    pixel.value.set(1 / w, 1 / h);
    motion.value = shutter;
    renderer.setRenderTarget(frame);
    renderer.render(scene, eye);
    renderer.setRenderTarget(spill);
    renderer.render(bright, camera);
    renderer.setRenderTarget(blur);
    renderer.render(scatter, camera);
    renderer.setRenderTarget(null);
    renderer.render(output, camera);
  };
}
