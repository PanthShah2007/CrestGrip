import { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { GestureAction } from '../types/game.ts';

export type CameraStatus = 'idle' | 'loading' | 'active' | 'error';

export interface HandGestureState {
  status: CameraStatus;
  errorMessage: string | null;
  action: GestureAction;
  fingerCount: number;
  handDetected: boolean;
  tilt: number; // -1 (left/nose up) to +1 (right/nose down)
  gestureLabel: string;
  delegateUsed: 'GPU' | 'CPU' | null;
}

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

// Keep the active gesture alive briefly across dropped frames (e.g., rapid fist close)
const MISSED_FRAME_GRACE_MS = 320;
const HISTORY_SIZE = 5;

function dist(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function isFingerExtended(
  tip: NormalizedLandmark,
  pip: NormalizedLandmark,
  mcp: NormalizedLandmark,
  wrist: NormalizedLandmark
): boolean {
  const tipToWrist = dist(tip, wrist);
  const pipToWrist = dist(pip, wrist);
  const tipToMcp = dist(tip, mcp);
  const pipToMcp = dist(pip, mcp);
  return tipToWrist > pipToWrist * 1.18 && tipToMcp > pipToMcp * 1.24;
}

function isFingerCurled(
  tip: NormalizedLandmark,
  pip: NormalizedLandmark,
  mcp: NormalizedLandmark,
  wrist: NormalizedLandmark,
  palmSize: number
): boolean {
  const tipToWrist = dist(tip, wrist);
  const pipToWrist = dist(pip, wrist);
  const tipToMcp = dist(tip, mcp);
  return tipToWrist < pipToWrist * 1.12 || tipToMcp < palmSize * 0.56;
}

function classifyHand(
  landmarks: NormalizedLandmark[],
  prevAction: GestureAction
): {
  action: GestureAction;
  fingerCount: number;
  tilt: number;
  label: string;
} {
  const wrist = landmarks[0];
  const indexMcp = landmarks[5];
  const middleMcp = landmarks[9];
  const ringMcp = landmarks[13];
  const pinkyMcp = landmarks[17];

  const palmSize = Math.max(0.05, dist(wrist, middleMcp));

  const indexExt = isFingerExtended(landmarks[8], landmarks[6], indexMcp, wrist);
  const middleExt = isFingerExtended(landmarks[12], landmarks[10], middleMcp, wrist);
  const ringExt = isFingerExtended(landmarks[16], landmarks[14], ringMcp, wrist);
  const pinkyExt = isFingerExtended(landmarks[20], landmarks[18], pinkyMcp, wrist);

  const indexCurled = isFingerCurled(landmarks[8], landmarks[6], indexMcp, wrist, palmSize);
  const middleCurled = isFingerCurled(landmarks[12], landmarks[10], middleMcp, wrist, palmSize);
  const ringCurled = isFingerCurled(landmarks[16], landmarks[14], ringMcp, wrist, palmSize);
  const pinkyCurled = isFingerCurled(landmarks[20], landmarks[18], pinkyMcp, wrist, palmSize);

  // Stricter thumb check so a thumb resting on/beside a closed fist is never misread as GAS
  const thumbExt =
    dist(landmarks[4], pinkyMcp) > dist(landmarks[3], pinkyMcp) * 1.15 &&
    dist(landmarks[4], indexMcp) > palmSize * 0.54;

  const extMain =
    (indexExt ? 1 : 0) +
    (middleExt ? 1 : 0) +
    (ringExt ? 1 : 0) +
    (pinkyExt ? 1 : 0);

  const curledMain =
    (indexCurled ? 1 : 0) +
    (middleCurled ? 1 : 0) +
    (ringCurled ? 1 : 0) +
    (pinkyCurled ? 1 : 0);

  const fingerCount = extMain + (thumbExt ? 1 : 0);

  // Hand roll angle from wrist to middle MCP (mirrored video) with generous neutral deadzone
  const dx = -(middleMcp.x - wrist.x);
  const dy = -(middleMcp.y - wrist.y);
  const rawAngle = Math.atan2(dx, dy);
  const deadzone = 0.24; // ~14 deg upright tolerance so car drives smoothly flat
  let tilt = 0;
  if (Math.abs(rawAngle) > deadzone) {
    const sign = Math.sign(rawAngle);
    tilt = sign * Math.min(1, (Math.abs(rawAngle) - deadzone) / 0.52);
  }

  // 1) Peace / Victory Sign -> Turbo Boost (index + middle clearly up, ring + pinky down)
  if (indexExt && middleExt && !ringExt && !pinkyExt) {
    return { action: 'BOOST', fingerCount, tilt, label: 'Turbo Boost' };
  }

  // 2) Closed Fist -> Brake / Reverse (checked BEFORE Gas so fists lock reliably!)
  // If already braking, allow slightly looser hysteresis so a minor finger wobble never cuts the brake short.
  const isFist =
    extMain === 0 ||
    (curledMain >= 3 && !indexExt && !middleExt) ||
    (prevAction === 'BRAKE' && extMain <= 1 && curledMain >= 2);
  if (isFist) {
    return { action: 'BRAKE', fingerCount, tilt, label: 'Brake / Reverse' };
  }

  // 3) Open Palm -> Gas / Accelerate (requires clearly open palm, not a relaxed hand)
  const isOpenPalm =
    extMain >= 4 ||
    (extMain === 3 && thumbExt) ||
    (prevAction === 'GAS' && extMain >= 3);
  if (isOpenPalm) {
    return { action: 'GAS', fingerCount, tilt, label: 'Gas Pedal' };
  }

  // 4) Casual / transitional hand -> Coast (prevents unintended continuous driving!)
  return { action: 'IDLE', fingerCount, tilt, label: 'Coast' };
}

function getActionLabel(action: GestureAction): string {
  switch (action) {
    case 'GAS':
      return 'Gas Pedal';
    case 'BRAKE':
      return 'Brake / Reverse';
    case 'BOOST':
      return 'Turbo Boost';
    default:
      return 'Coast';
  }
}

async function createLandmarkerWithFallback(): Promise<{
  landmarker: HandLandmarker;
  delegate: 'GPU' | 'CPU';
}> {
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm'
  );

  const modelAssetPath =
    'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

  try {
    const landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath, delegate: 'GPU' },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.5,
    });
    return { landmarker, delegate: 'GPU' };
  } catch {
    const landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath, delegate: 'CPU' },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.5,
    });
    return { landmarker, delegate: 'CPU' };
  }
}

export function useHandGesture() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const historyRef = useRef<GestureAction[]>([]);
  const lastActionRef = useRef<GestureAction>('IDLE');
  const lastSeenMsRef = useRef<number>(0);
  const smoothedTiltRef = useRef<number>(0);

  const liveRef = useRef<{
    action: GestureAction;
    tilt: number;
    handDetected: boolean;
  }>({
    action: 'IDLE',
    tilt: 0,
    handDetected: false,
  });

  const [state, setState] = useState<HandGestureState>({
    status: 'idle',
    errorMessage: null,
    action: 'IDLE',
    fingerCount: 0,
    handDetected: false,
    tilt: 0,
    gestureLabel: 'Camera off',
    delegateUsed: null,
  });

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (overlayRef.current) {
      const ctx = overlayRef.current.getContext('2d');
      ctx?.clearRect(0, 0, overlayRef.current.width, overlayRef.current.height);
    }
    historyRef.current = [];
    lastActionRef.current = 'IDLE';
    lastSeenMsRef.current = 0;
    smoothedTiltRef.current = 0;
    liveRef.current = { action: 'IDLE', tilt: 0, handDetected: false };
    setState((prev) => ({
      ...prev,
      status: 'idle',
      errorMessage: null,
      action: 'IDLE',
      fingerCount: 0,
      handDetected: false,
      tilt: 0,
      gestureLabel: 'Camera off',
    }));
  }, []);

  const drawOverlay = useCallback((landmarks: NormalizedLandmark[] | null, action: GestureAction) => {
    const canvas = overlayRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    if (!landmarks) return;

    const strokeColor =
      action === 'GAS'
        ? '#10B981'
        : action === 'BRAKE'
          ? '#EF4444'
          : action === 'BOOST'
            ? '#F59E0B'
            : '#94A3B8';

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';

    for (let i = 0; i < HAND_CONNECTIONS.length; i++) {
      const [aIdx, bIdx] = HAND_CONNECTIONS[i];
      const a = landmarks[aIdx];
      const b = landmarks[bIdx];
      ctx.beginPath();
      ctx.moveTo((1 - a.x) * w, a.y * h);
      ctx.lineTo((1 - b.x) * w, b.y * h);
      ctx.stroke();
    }

    for (let i = 0; i < landmarks.length; i++) {
      const p = landmarks[i];
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      ctx.fillStyle = isTip ? '#FFFFFF' : strokeColor;
      ctx.beginPath();
      ctx.arc((1 - p.x) * w, p.y * h, isTip ? 3.8 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setState({
        status: 'error',
        errorMessage: 'Webcam is not supported here. Use Keyboard controls (A, D, Space, Q/E).',
        action: 'IDLE',
        fingerCount: 0,
        handDetected: false,
        tilt: 0,
        gestureLabel: 'Unavailable',
        delegateUsed: null,
      });
      return;
    }

    setState((prev) => ({
      ...prev,
      status: 'loading',
      errorMessage: null,
      gestureLabel: 'Loading hand tracker...',
    }));

    try {
      let delegateUsed: 'GPU' | 'CPU' | null = null;
      if (!landmarkerRef.current) {
        const created = await createLandmarkerWithFallback();
        landmarkerRef.current = created.landmarker;
        delegateUsed = created.delegate;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 320 },
          height: { ideal: 240 },
        },
        audio: false,
      });

      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      video.srcObject = stream;
      await video.play();

      setState((prev) => ({
        ...prev,
        status: 'active',
        errorMessage: null,
        gestureLabel: 'Show your hand',
        delegateUsed: delegateUsed ?? prev.delegateUsed,
      }));

      let uiUpdateCounter = 0;

      const tick = () => {
        const v = videoRef.current;
        const lm = landmarkerRef.current;
        if (!v || !lm || !streamRef.current) return;

        if (v.readyState >= 2 && v.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = v.currentTime;
          const nowMs = performance.now();
          try {
            const result = lm.detectForVideo(v, nowMs);
            if (result.landmarks && result.landmarks.length > 0) {
              const hand = result.landmarks[0];
              const classified = classifyHand(hand, lastActionRef.current);
              lastSeenMsRef.current = nowMs;

              // Rolling majority vote with hysteresis so gas/brake stay steady without flickering
              const hist = historyRef.current;
              hist.push(classified.action);
              if (hist.length > HISTORY_SIZE) hist.shift();

              const counts: Record<GestureAction, number> = {
                IDLE: 0,
                GAS: 0,
                BRAKE: 0,
                BOOST: 0,
              };
              for (let i = 0; i < hist.length; i++) counts[hist[i]]++;

              let candidate: GestureAction = lastActionRef.current;
              let maxVotes = 0;
              (Object.keys(counts) as GestureAction[]).forEach((k) => {
                if (counts[k] > maxVotes) {
                  maxVotes = counts[k];
                  candidate = k;
                }
              });

              // Require clear 3/5 consensus to switch so neither gas nor brake flickers or stutters
              const requiredVotes = Math.min(3, hist.length);
              const smoothed: GestureAction =
                candidate !== lastActionRef.current && maxVotes >= requiredVotes
                  ? candidate
                  : hist.length < 2
                    ? classified.action
                    : lastActionRef.current;

              lastActionRef.current = smoothed;

              // Smooth tilt to eliminate micro-jitter on flat roads
              const smoothTilt = smoothedTiltRef.current * 0.72 + classified.tilt * 0.28;
              smoothedTiltRef.current = Math.abs(smoothTilt) < 0.03 ? 0 : smoothTilt;

              liveRef.current = {
                action: smoothed,
                tilt: smoothedTiltRef.current,
                handDetected: true,
              };

              drawOverlay(hand, smoothed);

              uiUpdateCounter++;
              if (uiUpdateCounter % 3 === 0) {
                setState((prev) => ({
                  ...prev,
                  status: 'active',
                  errorMessage: null,
                  action: smoothed,
                  fingerCount: classified.fingerCount,
                  handDetected: true,
                  tilt: smoothedTiltRef.current,
                  gestureLabel: getActionLabel(smoothed),
                }));
              }
            } else {
              // Hold the last gesture briefly across transient dropped frames so brakes never stutter
              const elapsedSinceSeen = nowMs - lastSeenMsRef.current;
              if (lastSeenMsRef.current > 0 && elapsedSinceSeen < MISSED_FRAME_GRACE_MS) {
                drawOverlay(null, lastActionRef.current);
              } else {
                lastActionRef.current = 'IDLE';
                smoothedTiltRef.current = 0;
                historyRef.current = [];
                liveRef.current = { action: 'IDLE', tilt: 0, handDetected: false };
                drawOverlay(null, 'IDLE');
                uiUpdateCounter++;
                if (uiUpdateCounter % 4 === 0) {
                  setState((prev) => ({
                    ...prev,
                    handDetected: false,
                    action: 'IDLE',
                    fingerCount: 0,
                    tilt: 0,
                    gestureLabel: 'Show your hand',
                  }));
                }
              }
            }
          } catch {
            // ignore transient frame error
          }
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Camera access blocked. Allow webcam permission or play using Keyboard keys.'
          : 'Unable to start webcam tracking. Switch to Keyboard mode anytime.';
      setState({
        status: 'error',
        errorMessage: msg,
        action: 'IDLE',
        fingerCount: 0,
        handDetected: false,
        tilt: 0,
        gestureLabel: 'Camera error',
        delegateUsed: null,
      });
    }
  }, [drawOverlay]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, [stopCamera]);

  return {
    videoRef,
    overlayRef,
    liveRef,
    state,
    startCamera,
    stopCamera,
  };
}
