// STV-GO-004: map the original 1920x1080 effect surface into the low camera.
export type StoryDomGeometry = { matrix: DOMMatrix; width: number; height: number };

export function getStoryDomGeometry(
  node: HTMLElement,
  bounds: DOMRect,
  ratio = 1,
  styleOf: (node: HTMLElement) => CSSStyleDeclaration = node => getComputedStyle(node),
  matrixOf: (transform: string) => DOMMatrix = transform => new DOMMatrix(transform),
): StoryDomGeometry {
  const style=styleOf(node),rect=node.getBoundingClientRect();
  const width=parseFloat(style.width),height=parseFloat(style.height);
  if(!Number.isFinite(width)||!Number.isFinite(height))throw new Error(`Unresolved capture size ${node.tagName}`);
  const linear=new DOMMatrix();
  for(let current:HTMLElement|null=node;current;current=current.parentElement){
    let transform=matrixOf(styleOf(current).transform);
    if(!transform.is2D){
      if(transform.m13||transform.m14||transform.m23||transform.m24||transform.m31||transform.m32||transform.m34||transform.m43||transform.m33!==1||transform.m44!==1){
        throw new Error("Non-planar story capture transform");
      }
      transform=new DOMMatrix([transform.a,transform.b,transform.c,transform.d,transform.e,transform.f]);
    }
    // STV-PERF-019: same left multiplication and order; mutate only this local accumulator.
    linear.preMultiplySelf(transform);
  }
  const minX=Math.min(0,linear.a*width,linear.c*height,linear.a*width+linear.c*height);
  const minY=Math.min(0,linear.b*width,linear.d*height,linear.b*width+linear.d*height);
  return {width,height,matrix:new DOMMatrix([
    linear.a*ratio,linear.b*ratio,linear.c*ratio,linear.d*ratio,
    (rect.left-minX-bounds.left)*ratio,(rect.top-minY-bounds.top)*ratio,
  ])};
}

export function projectStoryWaveSurface(
  geometry: { width:number; height:number; matrix:{a:number;b:number;c:number;d:number;e:number;f:number} },
  targetWidth:number,
  targetHeight:number,
  output: Float32Array = new Float32Array(9),
) {
  const {width,height,matrix:m}=geometry;
  // STV-PERF-020: same expressions and float32 stores, optional caller-owned output.
  output[0]=m.a*width/targetWidth;output[1]=-m.b*width*1080/(1920*targetHeight);output[2]=0;
  output[3]=-m.c*height*1920/(1080*targetWidth);output[4]=m.d*height/targetHeight;output[5]=0;
  output[6]=(m.e+m.a*width/2+m.c*height/2)*1920/targetWidth-960;
  output[7]=540-(m.f+m.b*width/2+m.d*height/2)*1080/targetHeight;output[8]=1;
  return output;
}

export function multiplyStoryWaveMatrices(left:Float32Array,right:Float32Array,output?:Float32Array){
  const result=output && output!==left && output!==right ? output : new Float32Array(9);
  for(let column=0;column<3;column++)for(let row=0;row<3;row++){
    result[column*3+row]=left[row]*right[column*3]+left[3+row]*right[column*3+1]+left[6+row]*right[column*3+2];
  }
  return result;
}

export function getStoryWaveSurface(canvas:HTMLCanvasElement,clockId:string|undefined,projectionOutput?:Float32Array){
  const camera=canvas.closest<HTMLElement>('[data-story-layer="camera-scene"]');
  const source=camera?.querySelector<HTMLElement>(`[data-story-wave-surface-id="${clockId}"]`);
  if(!camera||!source)return null;
  const bounds=camera.getBoundingClientRect();
  if(bounds.width<=0||bounds.height<=0)return null;
  const geometry=getStoryDomGeometry(source,bounds);
  return {camera,bounds,geometry,projection:projectStoryWaveSurface(geometry,bounds.width,bounds.height,projectionOutput)};
}

export function positionStoryWaveSpriteCanvas(canvas:HTMLCanvasElement,clockId:string){
  const surface=getStoryWaveSurface(canvas,clockId);
  if(!surface)return;
  const cameraGeometry=getStoryDomGeometry(surface.camera,surface.bounds);
  const matrix=cameraGeometry.matrix.inverse().multiply(surface.geometry.matrix);
  canvas.style.width=`${surface.geometry.width}px`;
  canvas.style.height=`${surface.geometry.height}px`;
  canvas.style.transform=`matrix(${matrix.a},${matrix.b},${matrix.c},${matrix.d},${matrix.e},${matrix.f})`;
}
