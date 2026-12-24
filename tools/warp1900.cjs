// Render the forward registration mesh on a north-up grid, without changing the source.
const {chromium} = require('playwright-core')
const fs = require('node:fs')
async function main(){
  const mesh = JSON.parse(fs.readFileSync(0,'utf8'))
  const jpg = fs.readFileSync('assets/1265.jpg').toString('base64')
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const page = await browser.newPage()
    const encoded = await page.evaluate(async ({jpg,mesh})=>{
      const {w,h,rows,cols,grid} = mesh
      const img = new Image()
      img.src = 'data:image/jpeg;base64,'+jpg
      await img.decode()
      const W=img.width, H=img.height
      if(W!==2953 || H!==2083) throw Error('Check source dimensions')
      const canvas=document.createElement('canvas')
      canvas.width=W
      canvas.height=H
      const ctx=canvas.getContext('2d')
      ctx.drawImage(img,0,0)
      const pixels=ctx.getImageData(0,0,W,H).data
      canvas.width=w
      canvas.height=h
      const output=ctx.createImageData(w,h)
      // Each triangle has one corner and two neighbours on the source grid axes.
      function triangle([x,y],[bx,by],[cx,cy],i,j,sign){
        const u=bx-x,v=by-y,s=cx-x,t=cy-y,det=u*t-s*v
        for(let b=Math.floor(Math.min(y,by,cy));b<Math.max(y,by,cy);b++){
          for(let a=Math.floor(Math.min(x,bx,cx));a<Math.max(x,bx,cx);a++){
            const dx=a+.5-x,dy=b+.5-y
            const m=(dx*t-dy*s)/det,n=(u*dy-v*dx)/det
            if(m< -1e-8||n< -1e-8||m+n>1.00000001) continue
            const xx=Math.max(0,Math.min(W-1.001,(i+m*sign)*W/cols-.5))
            const yy=Math.max(0,Math.min(H-1.001,(j+n*sign)*H/rows-.5))
            const p=Math.floor(xx),q=Math.floor(yy),fx=xx-p,fy=yy-q
            const at=4*(b*w+a)
            for(let k=0;k<3;k++){
              const top=(q*W+p)*4+k,bot=top+W*4
              output.data[at+k]=(1-fy)*((1-fx)*pixels[top]+fx*pixels[top+4])+fy*((1-fx)*pixels[bot]+fx*pixels[bot+4])
            }
            output.data[at+3]=255
          }
        }
      }
      for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
        const top=grid[j],bottom=grid[j+1]
        triangle(top[i],top[i+1],bottom[i],i,j,1)
        triangle(bottom[i+1],bottom[i],top[i+1],i+1,j+1,-1)
      }
      ctx.putImageData(output,0,0)
      return canvas.toDataURL('image/webp',.97).split(',')[1]
    },{mesh,jpg})
    fs.writeFileSync(process.argv[2] || 'data/alignment/plan.webp',Buffer.from(encoded,'base64'))
  } finally { await browser.close() }
}
main().catch(e=>{console.error(e);process.exitCode=1})
