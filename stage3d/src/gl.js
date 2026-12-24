/* The little of WebGL 2 that this layer needs. */
export class Program {
  constructor(gl, vert, frag) {
    this.gl = gl;
    this.id = gl.createProgram();
    this.parts = [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].map(([type, code]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + code);
      gl.compileShader(s); gl.attachShader(this.id, s);
      return s;
    });
    gl.linkProgram(this.id);                           // checked on first use, so several can build side by side
  }

  use(values) {
    const { gl } = this;
    if (!this.uniforms) this.ready();
    gl.useProgram(this.id);
    if (values) this.set(values);
    return this;
  }

  ready() {
    const { gl } = this;
    if (!gl.getProgramParameter(this.id, gl.LINK_STATUS)) {
      throw new Error('3D layer: ' + (this.parts.map((s) => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(this.id)));
    }
    this.uniforms = {};
    for (let i = gl.getProgramParameter(this.id, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const u = gl.getActiveUniform(this.id, i);
      this.uniforms[u.name.replace('[0]', '')] = { at: gl.getUniformLocation(this.id, u.name), type: u.type };
    }
  }

  // names the shader doesn't use are skipped, so programs can share one set of values
  set(values) {
    const { gl } = this;
    for (const name in values) {
      const u = this.uniforms[name], v = values[name]; if (!u || v === undefined) continue;
      if (u.type === gl.FLOAT) gl.uniform1f(u.at, v);
      else if (u.type === gl.INT || u.type === gl.SAMPLER_2D || u.type === gl.BOOL) gl.uniform1i(u.at, v);
      else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.at, v);
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.at, v);
      else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.at, v);
      else if (u.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(u.at, false, v);
    }
  }
}

export function buffer(gl, data, usage) {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW);
  return b;
}

// two triangles for one stretch of line: which end, and which side of the middle
export const CORNERS = new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]);
