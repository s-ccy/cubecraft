import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'

interface FaceDrawingEditorProps {
  value: string | null
  backgroundColor: string
  onChange: (value: string | null) => void
}

const CANVAS_SIZE = 256

export function FaceDrawingEditor({ value, backgroundColor, onChange }: FaceDrawingEditorProps) {
  const { t } = useTranslation()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef(false)
  const [tool, setTool] = useState<'brush' | 'eraser'>('brush')
  const [brushSize, setBrushSize] = useState(12)
  const [brushColor, setBrushColor] = useState('#111111')

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    context.fillStyle = backgroundColor
    context.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    if (!value) return

    let active = true
    const image = new Image()
    image.onload = () => {
      if (active) context.drawImage(image, 0, 0, CANVAS_SIZE, CANVAS_SIZE)
    }
    image.src = value
    return () => {
      active = false
    }
  }, [backgroundColor, value])

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_SIZE,
    }
  }

  function draw(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    const position = point(event)
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.lineWidth = brushSize
    context.strokeStyle = tool === 'eraser' ? backgroundColor : brushColor
    context.fillStyle = context.strokeStyle
    context.lineTo(position.x, position.y)
    context.stroke()
    context.beginPath()
    context.moveTo(position.x, position.y)
  }

  function startDrawing(event: PointerEvent<HTMLCanvasElement>) {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    drawingRef.current = true
    const position = point(event)
    const context = canvasRef.current?.getContext('2d')
    context?.beginPath()
    context?.moveTo(position.x, position.y)
    draw(event)
  }

  function finishDrawing() {
    if (!drawingRef.current) return
    drawingRef.current = false
    const context = canvasRef.current?.getContext('2d')
    context?.beginPath()
    const canvas = canvasRef.current
    if (canvas) onChange(canvas.toDataURL('image/png'))
  }

  function clearCanvas() {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    context.fillStyle = backgroundColor
    context.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    onChange(null)
  }

  return (
    <div className="face-drawing-editor">
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="face-drawing-canvas"
        role="img"
        aria-label={t('settings.cubeDisplay.drawingCanvas')}
        onPointerDown={startDrawing}
        onPointerMove={(event) => {
          if (drawingRef.current) draw(event)
        }}
        onPointerUp={finishDrawing}
        onPointerCancel={finishDrawing}
      />
      <div className="drawing-tools" role="group" aria-label={t('settings.cubeDisplay.drawingTools')}>
        <button type="button" aria-pressed={tool === 'brush'} onClick={() => setTool('brush')}>
          {t('settings.cubeDisplay.brush')}
        </button>
        <button type="button" aria-pressed={tool === 'eraser'} onClick={() => setTool('eraser')}>
          {t('settings.cubeDisplay.eraser')}
        </button>
        <label className="drawing-size">
          {t('settings.cubeDisplay.brushSize')}
          <input
            type="range"
            min="2"
            max="36"
            step="2"
            value={brushSize}
            onChange={(event) => setBrushSize(Number(event.target.value))}
          />
          <output>{brushSize}</output>
        </label>
        <label className="color-control">
          {t('settings.cubeDisplay.brushColor')}
          <input
            type="color"
            value={brushColor}
            onChange={(event) => setBrushColor(event.target.value)}
          />
        </label>
        <button type="button" onClick={clearCanvas}>
          {t('settings.cubeDisplay.clearCanvas')}
        </button>
      </div>
    </div>
  )
}
