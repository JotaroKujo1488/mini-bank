// A single full-screen triangle shades the surface in one GPU pass.
(() => {
  const scene = document.querySelector('.liquid-scene');
  if (!scene) return;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false, powerPreference:'low-power'});
  if (!gl) return;
  const program = gl.createProgram();
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return false;
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
    return true;
  }
  if (!compile(gl.VERTEX_SHADER, 'attribute vec2 point;void main(){gl_Position=vec4(point,0.,1.);}') ||
      !compile(gl.FRAGMENT_SHADER, `
precision mediump float;
uniform vec2 size;
uniform float clock, dark;

void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 p=(uv-.5)*vec2(size.x/size.y,1.);
  float a=3.8*p.x+2.7*p.y+.85*sin(4.*p.y+clock*.34)+clock*.27;
  float b=4.6*p.y-2.3*p.x+.9*cos(3.*p.x-clock*.22);
  vec2 slope=.45*cos(a)*vec2(1.,.7+.91*cos(4.*p.y+clock*.34))
            +.30*cos(b)*vec2(-.5-.59*sin(3.*p.x-clock*.22),1.);
  vec3 n=normalize(vec3(-slope,1.));
  vec3 reflection=reflect(vec3(0.,0.,-1.),n);
  float ribbon=exp(-7.*abs(reflection.y+.28*sin(reflection.x*3.+clock*.13)-.16));
  float glow=pow(max(dot(n,normalize(vec3(-.48,.52,1.))),0.),16.);
  vec3 deep=mix(vec3(.22,.61,.57),vec3(.035,.085,.16),dark);
  vec3 shallow=mix(vec3(.77,.94,.85),vec3(.09,.34,.38),dark);
  vec3 color=mix(deep,shallow,.5+.45*sin(a+.6*cos(b)));
  color+=glow*.12+ribbon*mix(vec3(.32,.26,.25),vec3(.14,.28,.32),dark);
  gl_FragColor=vec4(color,1.);
}`)) return;
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const point=gl.getAttribLocation(program,'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
  const uniform=name=>gl.getUniformLocation(program,name);
  const size=uniform('size'),clock=uniform('clock'),dark=uniform('dark');
  let next=0, lastX=-100,lastY=-100, frame=0;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  canvas.className='water-field';
  scene.append(canvas);
  function draw(now){
    const time=now/1000;
    gl.uniform1f(clock,reduced.matches?0:time%6000);
    gl.uniform1f(dark,document.body.classList.contains('dark')?1:0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(!reduced.matches&&!document.hidden) frame=requestAnimationFrame(draw);
  }
  function restart(){cancelAnimationFrame(frame);if(!document.hidden)draw(performance.now());}
  function resize(){
    const scale=Math.min(.85,Math.sqrt(480000/(innerWidth*innerHeight)));
    canvas.width=Math.max(1,Math.round(innerWidth*scale));
    canvas.height=Math.max(1,Math.round(innerHeight*scale));
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(size,canvas.width,canvas.height);
    restart();
  }
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',restart);
  reduced.addEventListener('change',restart);
  new MutationObserver(()=>{if(reduced.matches)restart()}).observe(document.body,{attributes:true,attributeFilter:['class']});
  resize();
})();
