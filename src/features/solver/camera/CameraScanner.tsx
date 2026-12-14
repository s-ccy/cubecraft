import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FACES, type FaceLetter } from '../../../core/cube/facelets'
import { FaceletPainter } from '../FaceletPainter'
import {
  recognizeFaceScans,
  sampleFaceGrid,
  type CapturedFace,
  type CapturedFaces,
  type FaceRecognition,
} from './colorRecognition'

interface CameraScannerProps {
  onClose: () => void
  onConfirm: (facelets: string) => void
}

type PartialFaceScans = Partial<Record<FaceLetter, CapturedFace>>

const CAPTURE_EDGES: Record<FaceLetter, { top: FaceLetter; right: FaceLetter; bottom: FaceLetter; left: FaceLetter }> = {
  U: { top: 'B', right: 'R', bottom: 'F', left: 'L' },
  R: { top: 'U', right: 'B', bottom: 'D', left: 'F' },
  F: { top: 'U', right: 'R', bottom: 'D', left: 'L' },
  D: { top: 'F', right: 'R', bottom: 'B', left: 'L' },
  L: { top: 'U', right: 'F', bottom: 'D', left: 'B' },
  B: { top: 'U', right: 'L', bottom: 'D', left: 'R' },
}

function cameraErrorKey(error: unknown): string {
  const name = error && typeof error === 'object' && 'name' in error ? String(error.name) : ''
  const message = error instanceof Error ? error.message : ''
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'solver.camera.errors.permission'
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'solver.camera.errors.noCamera'
    case 'NotReadableError':
    case 'TrackStartError':
      return 'solver.camera.errors.inUse'
    case 'OverconstrainedError':
      return 'solver.camera.errors.cameraUnavailable'
    default:
      if (message === 'video-not-ready') return 'solver.camera.errors.videoNotReady'
      if (message === 'canvas-unavailable') return 'solver.camera.errors.canvasUnavailable'
      if (message === 'empty-cell') return 'solver.camera.errors.emptyCell'
      return 'solver.camera.errors.unknown'
  }
}

export function CameraScanner({ onClose, onConfirm }: CameraScannerProps) {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const cameraRequestId = useRef(0)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [selectedCamera, setSelectedCamera] = useState('')
  const [selectedFace, setSelectedFace] = useState<FaceLetter>('U')
  const [scans, setScans] = useState<PartialFaceScans>({})
  const [reviewing, setReviewing] = useState(false)
  const [reviewState, setReviewState] = useState<string | null>(null)
  const [recognition, setRecognition] = useState<FaceRecognition | null>(null)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)

  function stopTracks() {
    cameraRequestId.current++
    const activeStream = streamRef.current
    streamRef.current = null
    activeStream?.getTracks().forEach((track) => track.stop())
  }

  function stopCamera() {
    stopTracks()
    setStream(null)
    setStarting(false)
  }

  useEffect(() => {
    let active = true
    const mediaDevices = navigator.mediaDevices
    if (!mediaDevices?.enumerateDevices) {
      return () => {
        active = false
      }
    }

    async function refreshCameras() {
      try {
        const devices = (await mediaDevices.enumerateDevices()).filter((device) => device.kind === 'videoinput')
        if (!active) return
        setCameras(devices)
        setSelectedCamera((current) => devices.some((device) => device.deviceId === current)
          ? current
          : devices[0]?.deviceId ?? '')
        const activeId = streamRef.current?.getVideoTracks()[0]?.getSettings().deviceId
        if (activeId && !devices.some((device) => device.deviceId === activeId)) {
          stopTracks()
          setStream(null)
          setCameraError('solver.camera.errors.disconnected')
        }
      } catch {
        if (active) setCameraError('solver.camera.errors.enumeration')
      }
    }

    const handleDeviceChange = () => {
      void refreshCameras()
    }
    void refreshCameras()
    mediaDevices.addEventListener?.('devicechange', handleDeviceChange)

    return () => {
      active = false
      mediaDevices.removeEventListener?.('devicechange', handleDeviceChange)
      stopTracks()
    }
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.srcObject = stream
    if (stream) {
      void video.play().catch(() => setCameraError('solver.camera.errors.playback'))
    }
    return () => {
      video.srcObject = null
    }
  }, [stream])

  async function startCamera(deviceId = selectedCamera) {
    const mediaDevices = navigator.mediaDevices
    if (!mediaDevices?.getUserMedia) {
      setCameraError('solver.camera.errors.unsupported')
      return
    }

    setStarting(true)
    setCameraError(null)
    stopTracks()
    setStream(null)
    const requestId = cameraRequestId.current
    try {
      const videoConstraints: MediaTrackConstraints = deviceId
        ? { deviceId: { exact: deviceId } }
        : { facingMode: { ideal: 'environment' } }
      const nextStream = await mediaDevices.getUserMedia({ video: videoConstraints, audio: false })
      if (requestId !== cameraRequestId.current) {
        nextStream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current = nextStream
      setStream(nextStream)
      const videoTrack = nextStream.getVideoTracks()[0]
      const activeId = videoTrack?.getSettings().deviceId
      if (activeId) setSelectedCamera(activeId)
      videoTrack?.addEventListener('ended', () => {
        if (streamRef.current !== nextStream) return
        stopTracks()
        setStream(null)
        setCameraError('solver.camera.errors.disconnected')
      }, { once: true })
      const devices = (await mediaDevices.enumerateDevices()).filter((device) => device.kind === 'videoinput')
      if (requestId === cameraRequestId.current) setCameras(devices)
    } catch (error) {
      if (requestId === cameraRequestId.current) setCameraError(cameraErrorKey(error))
    } finally {
      if (requestId === cameraRequestId.current) setStarting(false)
    }
  }

  function captureFace() {
    const video = videoRef.current
    if (!video) return
    setCameraError(null)
    try {
      const capture = sampleFaceGrid(video)
      const nextScans: PartialFaceScans = { ...scans, [selectedFace]: capture }
      setScans(nextScans)
      const nextFace = FACES.find((face) => !nextScans[face])
      if (nextFace) {
        setSelectedFace(nextFace)
        return
      }

      const result = recognizeFaceScans(nextScans as CapturedFaces)
      setRecognition(result)
      setReviewState(result.facelets)
      setReviewing(true)
    } catch (error) {
      setCameraError(cameraErrorKey(error))
    }
  }

  function closeScanner() {
    stopCamera()
    onClose()
  }

  function confirmState() {
    if (!reviewState) return
    stopCamera()
    onConfirm(reviewState)
  }

  function rescanFaces() {
    setScans({})
    setRecognition(null)
    setReviewState(null)
    setSelectedFace('U')
    setReviewing(false)
  }

  const scannedCount = FACES.filter((face) => scans[face]).length
  const poorLighting = recognition?.poorLightingFaces.map((face) => t(`solver.faces.${face}`)).join(', ')
  const edges = CAPTURE_EDGES[selectedFace]
  const orientationSummary = t('solver.camera.guide.orientation', {
    face: t(`solver.faces.${selectedFace}`),
    top: t(`solver.faces.${edges.top}`),
    right: t(`solver.faces.${edges.right}`),
    bottom: t(`solver.faces.${edges.bottom}`),
    left: t(`solver.faces.${edges.left}`),
  })

  return (
    <section className="camera-scanner" aria-labelledby="camera-scanner-title">
      <header className="camera-scanner-header">
        <h2 id="camera-scanner-title">{t('solver.camera.title')}</h2>
        <button type="button" onClick={closeScanner}>{t('solver.camera.close')}</button>
      </header>
      <p className="muted">{t('solver.camera.privacy')} <a href="#/privacy">{t('privacy.title')}</a></p>

      {!reviewing ? (
        <>
          <p>{t('solver.camera.instructions')}</p>
          <div className="camera-controls">
            <label>
              {t('solver.camera.faceToScan')}
              <select
                value={selectedFace}
                onChange={(event) => setSelectedFace(event.target.value as FaceLetter)}
              >
                {FACES.map((face) => (
                  <option key={face} value={face}>{t(`solver.faces.${face}`)}</option>
                ))}
              </select>
            </label>
            {cameras.length > 1 && (
              <label>
                {t('solver.camera.chooseCamera')}
                <select
                  value={selectedCamera}
                  disabled={starting}
                  onChange={(event) => {
                    const deviceId = event.target.value
                    setSelectedCamera(deviceId)
                    if (stream) void startCamera(deviceId)
                  }}
                >
                  {cameras.map((camera, index) => (
                    <option key={camera.deviceId} value={camera.deviceId}>
                      {camera.label || t('solver.camera.cameraNumber', { number: index + 1 })}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {(cameraError || (!navigator.mediaDevices?.getUserMedia ? 'solver.camera.errors.unsupported' : null)) && (
            <p className="notice error" role="alert">{t(cameraError ?? 'solver.camera.errors.unsupported')}</p>
          )}


          {cameras.length === 0 ? (
            <p className="muted small">{t('solver.camera.noCamerasListed')}</p>
          ) : null}
              <div className="camera-feed">
                <video ref={videoRef} autoPlay playsInline muted aria-label={t('solver.camera.livePreview')} />
                {stream && (
                  <div className="camera-grid" aria-hidden="true">
                    {Array.from({ length: 9 }, (_, index) => <span key={index} />)}
                  </div>
                )}
                {!stream && <p className="camera-placeholder">{t('solver.camera.previewPlaceholder')}</p>}
              </div>
              <div className="button-row">
                {!stream ? (
                  <button type="button" className="primary" disabled={starting} onClick={() => void startCamera()}>
                    {starting ? t('solver.camera.starting') : t('solver.camera.start')}
                  </button>
                ) : (
                  <>
                    <button type="button" className="primary" onClick={captureFace}>{t('solver.camera.captureFace')}</button>
                    <button type="button" onClick={stopCamera}>{t('solver.camera.stop')}</button>
                  </>
                )}
                <span className="muted">{t('solver.camera.facesCaptured', { count: scannedCount, total: FACES.length })}</span>
              </div>


          <div className="camera-face-progress" aria-label={t('solver.camera.progressLabel')}>
            {FACES.map((face) => (
              <span key={face} className={scans[face] ? 'scanned' : ''}>
                {t(`solver.faces.${face}`)}: {scans[face] ? t('solver.camera.scanned') : t('solver.camera.notScanned')}
              </span>
            ))}
          </div>

          <section className="camera-capture-guide" aria-labelledby="camera-guide-title">
            <h3 id="camera-guide-title">{t('solver.camera.guide.title')}</h3>
            <p>{t('solver.camera.guide.reference')}</p>
            <div className="camera-orientation">
              <figure>
                <div className="camera-orientation-diagram" aria-hidden="true">
                  {(['top', 'right', 'bottom', 'left'] as const).map((edge) => (
                    <span key={edge} className={`camera-edge camera-edge-${edge}`}>
                      {t(`solver.camera.guide.${edge}`)}<br />
                      <strong>{edges[edge]} · {t(`solver.faces.${edges[edge]}`)}</strong>
                    </span>
                  ))}
                  <div className="camera-guide-face">
                    {Array.from({ length: 9 }, (_, index) => (
                      <span key={index}>{index === 4 ? selectedFace : ''}</span>
                    ))}
                  </div>
                </div>
                <figcaption>{orientationSummary}</figcaption>
              </figure>
              <div aria-live="polite" aria-atomic="true">
                <h4>{selectedFace} · {t(`solver.faces.${selectedFace}`)}</h4>
                <p>{t(`solver.camera.guide.rotations.${selectedFace}`)}</p>
                <p className="muted">{t('solver.camera.guide.align')}</p>
              </div>
            </div>
            <h4>{t('solver.camera.guide.tipsTitle')}</h4>
            <ul>
              {(['light', 'glare', 'flash', 'focus', 'review'] as const).map((tip) => (
                <li key={tip}>{t(`solver.camera.guide.tips.${tip}`)}</li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <>
          <h3>{t('solver.camera.reviewTitle')}</h3>
          <p className="muted">{t('solver.camera.reviewInstructions')}</p>
          {poorLighting && <p className="notice error">{t('solver.camera.poorLighting', { faces: poorLighting })}</p>}
          {recognition && recognition.uncertainFacelets.length > 0 && (
            <p className="notice">{t('solver.camera.uncertainColors', { count: recognition.uncertainFacelets.length })}</p>
          )}
          <FaceletPainter input={reviewState ?? ''} onChange={setReviewState} />
          <div className="button-row">
            <button type="button" onClick={rescanFaces}>{t('solver.camera.rescan')}</button>
            {stream && <button type="button" onClick={stopCamera}>{t('solver.camera.stop')}</button>}
            <button type="button" className="primary" onClick={confirmState}>{t('solver.camera.useState')}</button>
          </div>
        </>
      )}
    </section>
  )
}
