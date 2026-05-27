import html2canvas from 'html2canvas-pro'
import { jsPDF } from 'jspdf'

const RENDER_SCALE = 3
const PAGE_MARGIN_MM = 12

function resolveMediaUrl(url: string): string {
  try {
    return new URL(url, window.location.origin).href
  } catch {
    return url
  }
}

async function imageToDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(resolveMediaUrl(url), { credentials: 'include' })
    if (!response.ok) return null
    const blob = await response.blob()
    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

async function inlineImages(root: HTMLElement): Promise<Map<HTMLImageElement, string>> {
  const originals = new Map<HTMLImageElement, string>()
  const images = root.querySelectorAll('img')

  await Promise.all(
    Array.from(images).map(async (img) => {
      const src = img.getAttribute('src')
      if (!src || src.startsWith('data:')) return
      originals.set(img, src)
      const dataUrl = await imageToDataUrl(src)
      if (dataUrl) {
        img.setAttribute('src', dataUrl)
        img.removeAttribute('crossorigin')
      }
    }),
  )

  return originals
}

function restoreImages(originals: Map<HTMLImageElement, string>): void {
  originals.forEach((src, img) => img.setAttribute('src', src))
}

function waitForImages(root: HTMLElement): Promise<void> {
  return Promise.all(
    Array.from(root.querySelectorAll('img')).map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve()
            return
          }
          img.onload = () => resolve()
          img.onerror = () => resolve()
        }),
    ),
  ).then(() => undefined)
}

/** Размещает снимок отчёта на всю ширину страницы, при необходимости — на нескольких. */
function addCanvasToPdf(pdf: jsPDF, canvas: HTMLCanvasElement, imgData: string): void {
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const contentWidth = pageWidth - PAGE_MARGIN_MM * 2
  const contentHeight = pageHeight - PAGE_MARGIN_MM * 2

  const imgWidth = contentWidth
  const imgHeight = (canvas.height * imgWidth) / canvas.width

  let heightLeft = imgHeight
  let y = PAGE_MARGIN_MM

  pdf.addImage(imgData, 'PNG', PAGE_MARGIN_MM, y, imgWidth, imgHeight)
  heightLeft -= contentHeight

  while (heightLeft > 0) {
    y = PAGE_MARGIN_MM - (imgHeight - heightLeft)
    pdf.addPage()
    pdf.addImage(imgData, 'PNG', PAGE_MARGIN_MM, y, imgWidth, imgHeight)
    heightLeft -= contentHeight
  }
}

function unlockOverflowChain(root: HTMLElement): HTMLElement[] {
  const changed: HTMLElement[] = []
  let node: HTMLElement | null = root
  while (node) {
    if (getComputedStyle(node).overflow !== 'visible') {
      changed.push(node)
      node.style.overflow = 'visible'
    }
    node = node.parentElement
  }
  return changed
}

function restoreOverflowChain(nodes: HTMLElement[]): void {
  nodes.forEach((node) => {
    node.style.overflow = ''
  })
}

export async function exportElementToPdf(
  element: HTMLElement,
  filename: string,
): Promise<void> {
  const overflowNodes = unlockOverflowChain(element)
  const width = element.scrollWidth || element.getBoundingClientRect().width
  const height = element.scrollHeight || element.getBoundingClientRect().height

  if (width <= 0 || height <= 0) {
    restoreOverflowChain(overflowNodes)
    throw new Error('Не удалось определить размер отчёта для экспорта')
  }

  const imageBackups = await inlineImages(element)

  try {
    await waitForImages(element)

    const canvas = await html2canvas(element, {
      scale: RENDER_SCALE,
      backgroundColor: '#111827',
      useCORS: true,
      allowTaint: false,
      logging: false,
      width,
      height,
      windowWidth: width,
      windowHeight: height,
      onclone: (_doc, clonedElement) => {
        const root = clonedElement as HTMLElement
        root.style.backgroundColor = '#111827'
        root.style.color = '#f9fafb'
      },
    })

    if (!canvas.width || !canvas.height) {
      throw new Error('Пустой холст при рендере отчёта')
    }

    let imgData: string
    try {
      imgData = canvas.toDataURL('image/png')
    } catch {
      throw new Error('Браузер заблокировал экспорт из‑за внешних изображений')
    }

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    addCanvasToPdf(pdf, canvas, imgData)
    pdf.save(filename)
  } finally {
    restoreImages(imageBackups)
    restoreOverflowChain(overflowNodes)
  }
}
