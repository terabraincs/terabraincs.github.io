const floats = new WeakMap<WebGLBuffer, Float32Array>();
const indices = new WeakMap<WebGLBuffer, Uint16Array>();

// STV-PERF-016: bufferData synchronously consumes CPU storage. Refill the exact
// original length, including when animated meshes change topology or values.
export function storyFloatUploadStorage(buffer: WebGLBuffer, values: readonly number[]) {
  let array = floats.get(buffer);
  if (!array || array.length !== values.length) {
    array = new Float32Array(values.length); floats.set(buffer, array);
  }
  array.set(values);
  return array;
}
export function storyIndexUploadStorage(buffer: WebGLBuffer, values: readonly number[]) {
  let array = indices.get(buffer);
  if (!array || array.length !== values.length) {
    array = new Uint16Array(values.length); indices.set(buffer, array);
  }
  array.set(values);
  return array;
}
