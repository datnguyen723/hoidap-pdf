// This is a global declaration for pdfjsLib from the CDN script
declare const pdfjsLib: any;

import { PdfPage } from '../types';

export async function processPdf(file: File): Promise<{text: string, pages: PdfPage[]}> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
  const numPages = pdf.numPages;
  let fullText = '';
  const pages: PdfPage[] = [];

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    
    // Extract text from the page
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join(' ');
    fullText += pageText + '\n\n';

    pages.push({
      pageNumber: i,
      text: pageText,
    });
  }

  return { text: fullText.trim(), pages };
}
