import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { cleanPageText, type PageText } from "./chunk";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export type PdfDoc = pdfjs.PDFDocumentProxy;

export function openPdf(data: ArrayBuffer): Promise<PdfDoc> {
  // O PDF.js "consome" o buffer, por isso passamos uma cópia.
  return pdfjs.getDocument({ data: new Uint8Array(data.slice(0)) }).promise;
}

/** Extrai o texto de todas as páginas, mantendo o número de cada uma. */
export async function extractPages(doc: PdfDoc, onPage?: (n: number, total: number) => void): Promise<PageText[]> {
  const pages: PageText[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) {
      if ("str" in item) text += item.str + (item.hasEOL ? "\n" : " ");
    }
    pages.push({ page: n, text: cleanPageText(text) });
    onPage?.(n, doc.numPages);
  }
  return pages;
}

/** Desenha uma página num canvas para a pré-visualização. */
export async function renderPage(doc: PdfDoc, pageNumber: number, canvas: HTMLCanvasElement, width: number) {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const ratio = window.devicePixelRatio || 1;
  const viewport = page.getViewport({ scale: (width / base.width) * ratio });
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${viewport.height / ratio}px`;
  await page.render({ canvas, viewport }).promise;
}
