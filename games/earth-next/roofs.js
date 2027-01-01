// Roofs one can land and walk on. The worker picks the triangles that look up out of the finished houses, sorted into squares of 6 m,
// so a question about one spot only looks at a handful; landmarks get the same list when somebody comes near.
const {min,max,floor,hypot}=Math,Q=6;
// parts: {p positions, i corners (or none), n normals}; keep(x,z,y) says whether a corner matters
export function pack(parts,keep){const V=[];for(const{p,i,n}of parts){const N=i?i.length:p.length/3;for(let k=0;k<N;k+=3){const a=(i?i[k]:k)*3;if(n&&n[a+1]<=0)continue;if(!keep(p[a],p[a+2],p[a+1]))continue;const b=(i?i[k+1]:k+1)*3,c=(i?i[k+2]:k+2)*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=hypot(nx,ny,nz);
   if(l<.02||Math.abs(ny)/l<.17)continue;V.push(p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2],p[c],p[c+1],p[c+2]);}}
 if(!V.length)return null;const v=new Float32Array(V);let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9,top=-1e9;for(let k=0;k<v.length;k+=3){x0=min(x0,v[k]);x1=max(x1,v[k]);z0=min(z0,v[k+2]);z1=max(z1,v[k+2]);top=max(top,v[k+1]);}
 const w=floor((x1-x0)/Q)+1,h=floor((z1-z0)/Q)+1,a=new Uint32Array(w*h+1),each=f=>{for(let t=0,k=0;k<v.length;t++,k+=9){const i0=floor((min(v[k],v[k+3],v[k+6])-x0)/Q),i1=floor((max(v[k],v[k+3],v[k+6])-x0)/Q),j0=floor((min(v[k+2],v[k+5],v[k+8])-z0)/Q),j1=floor((max(v[k+2],v[k+5],v[k+8])-z0)/Q);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)f(j*w+i,t);}};
 each(c=>a[c+1]++);for(let i=0;i<w*h;i++)a[i+1]+=a[i];const L=new Uint32Array(a[w*h]),at=a.slice();each((c,t)=>{L[at[c]++]=t;});return{v,a,L,x0,z0,w,h,top};}
// the highest surface at x, z that is not above y; out gets its height and which way it leans
export function under(R,x,z,y,out){const i=floor((x-R.x0)/Q),j=floor((z-R.z0)/Q);if(i<0||j<0||i>=R.w||j>=R.h)return out;const v=R.v,c=j*R.w+i;for(let q=R.a[c];q<R.a[c+1];q++){const k=R.L[q]*9,ax=v[k],az=v[k+2],bx=v[k+3]-ax,bz=v[k+5]-az,cx=v[k+6]-ax,cz=v[k+8]-az,d=bx*cz-bz*cx;if(d<1e-5&&d>-1e-5)continue;const X=x-ax,Z=z-az,s=(X*cz-Z*cx)/d,t=(bx*Z-bz*X)/d;if(s<-.004||t<-.004||s+t>1.004)continue;const by=v[k+4]-v[k+1],cy=v[k+7]-v[k+1],Y=v[k+1]+s*by+t*cy;if(Y>y||Y<=out.y)continue;
  let nx=by*cz-bz*cy,ny=-d,nz=bx*cy-by*cx;if(ny<0){nx=-nx;ny=-ny;nz=-nz;}const l=hypot(nx,ny,nz);out.y=Y;out.nx=nx/l;out.ny=ny/l;out.nz=nz/l;}return out;}
