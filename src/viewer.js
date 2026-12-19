import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist/legacy/build/pdf.mjs'
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
GlobalWorkerOptions.workerSrc=worker
export async function openPdf(bytes){
  const doc=await getDocument({data:bytes.slice(),isEvalSupported:false}).promise
  return {
    async paint(index){
      const page=await doc.getPage(index),canvas=document.createElement('canvas')
      const viewport=page.getViewport({scale:2.4})
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
      await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
      return canvas
    },
    close(){return doc.destroy()}
  }
}
