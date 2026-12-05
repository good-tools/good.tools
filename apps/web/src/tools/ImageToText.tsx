import { Download, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { DropTarget, DropZone } from '@/components/ui/drop-zone'
import { Textarea } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Panel, paneField, Split, Workspace } from '@/components/ui/toolbar'
import { useToolState } from '@/hooks/useToolState'
import { downloadBlob } from '@/lib/utils'

interface Result {
  name: string
  image: Blob
  text: string
}

/** Reads the text in an image (screenshot, photo of a page, scan) with Tesseract, in the browser. */
function ImageToText() {
  const [result, setResult] = useToolState<Result | null>('image-text:result', null)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [url, setUrl] = useState<string>()

  useEffect(() => {
    if (!result) return setUrl(undefined)
    const u = URL.createObjectURL(result.image)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [result])

  const read = useCallback(
    async (file: File) => {
      if (file.type && !file.type.startsWith('image/')) return setError(`${file.name} is not an image`)
      setError(null)
      setStatus('Loading OCR engine…')
      try {
        const { createOcrWorker } = await import('@/lib/ocr') // ~7 MB, fetched on first use
        const worker = await createOcrWorker((p) => setStatus(`Reading text · ${Math.round(p * 100)}%`))
        try {
          const { text } = (await worker.recognize(file)).data
          setResult({ name: file.name || 'pasted image', image: file, text: text.trim() })
        } finally {
          void worker.terminate()
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not read this image')
      } finally {
        setStatus(null)
      }
    },
    [setResult],
  )

  // Paste a screenshot from the clipboard
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'))
      if (file && !status) void read(file)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [read, status])

  const open = ([file]: File[]) => file && void read(file)

  if (!result)
    return (
      <div className='flex flex-col gap-2'>
        <DropZone
          className='py-5'
          onFiles={open}
          accept='image/*'
          disabled={!!status}
          hint='PNG, JPEG, WebP, GIF or BMP; English text. Read on your device; nothing is uploaded. The OCR engine (~7 MB) downloads the first time.'
        >
          Drop an image, paste a screenshot (Ctrl+V) or click to browse
        </DropZone>
        {status && <Spinner label={status} />}
        <Alert>{error}</Alert>
      </div>
    )

  return (
    <DropTarget onFiles={open} label='Drop to read another image'>
      <Workspace
        toolbar={
          <>
            <CopyButton variant='outline' value={result.text} />
            <Button
              size='sm'
              variant='outline'
              onClick={() => downloadBlob(result.text, `${result.name.replace(/\.[^/.]+$/, '')}.txt`, 'text/plain')}
            >
              <Download /> Download .txt
            </Button>
            <Button size='sm' variant='ghost' onClick={() => setResult(null)} disabled={!!status}>
              <Trash2 /> Clear
            </Button>
            {status && <Spinner label={status} />}
          </>
        }
      >
        <Alert>{error}</Alert>
        <Split>
          <Panel title={result.name}>
            <img src={url} alt='' className='h-full w-full object-contain' />
          </Panel>
          <Panel
            title='Text'
            actions={
              <span className='px-1.5 text-xs text-muted-foreground'>{result.text.length.toLocaleString()} chars</span>
            }
          >
            <Textarea
              aria-label='Recognised text'
              readOnly
              value={result.text || '(no text found)'}
              className={paneField}
            />
          </Panel>
        </Split>
      </Workspace>
    </DropTarget>
  )
}

export default ImageToText
