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

function dist(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function classifyHand(landmarks: NormalizedLandmark[]): {
  action: GestureAction;
  fingerCount: number;
  tilt: number;
  label: string;
} {
  const wrist = landmarks[0];
  const indexMcp = landmarks[5];
  const middleMcp = landmarks[9];
  const pinkyMcp = landmarks[17];

  const palmSize = Math.max(0.05, dist(wrist, middleMcp));

  // Generous scale-invariant finger extension checks (tip-to-wrist vs PIP-to-wrist)
  const indexExt = dist(landmarks[8], wrist) > dist(landmarks[6], wrist) * 1.07;
  const middleExt = dist(landmarks[12], wrist) > dist(landmarks[10], wrist) * 1.07;
  const ringExt = dist(landmarks[16], wrist) > dist(landmarks[14], wrist) * 1.07;
  const pinkyExt = dist(landmarks[20], wrist) > dist(landmarks[18], wrist) * 1.06;
  const thumbExt =
    dist(landmarks[4], pinkyMcp) > dist(landmarks[3], pinkyMcp) * 1.08 &&
    dist(landmarks[4], indexMcp) > palmSize * 0.36;

  const fingerCount =
    (thumbExt ? 1 : 0) +
    (indexExt ? 1 : 0) +
    (middleExt ? 1 : 0) +
    (ringExt ? 1 : 0) +
    (pinkyExt ? 1 : 0);

  // Hand roll angle from wrist to middle MCP (mirrored video)
  const dx = -(middleMcp.x - wrist.x);
  const dy = -(middleMcp.y - wrist.y);
  const rawAngle = Math.atan2(dx, dy);
  const tilt = Math.max(-1, Math.min(1, rawAngle / 0.62));

  // Peace / Victory Sign -> Turbo Boost (index + middle up, ring + pinky curled)
  if (indexExt && middleExt && !ringExt && !pinkyExt) {
    return { action: 'BOOST', fingerCount, tilt, label: 'Turbo Boost' };
  }

  // Open Palm -> Gas / Accelerate (3+ fingers extended so slightly angled palms still drive!)
  if (fingerCount >= 3 || (indexExt && middleExt && ringExt)) {
    return { action: 'GAS', fingerCount, tilt, label: 'Gas Pedal' };
  }

  // Closed Fist -> Brake / Reverse
  if (fingerCount <= 1 && !indexExt && !middleExt) {
    return { action: 'BRAKE', fingerCount, tilt, label: 'Brake / Reverse' };
  }

  return { action: 'IDLE', fingerCount, tilt, label: 'Coast' };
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
      minHandDetectionConfidence: 0.45,
      minHandPresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    });
    return { landmarker, delegate: 'GPU' };
  } catch {
    const landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath, delegate: 'CPU' },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.45,
      minHandPresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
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
          try {
            const result = lm.detectForVideo(v, performance.now());
            if (result.landmarks && result.landmarks.length > 0) {
              const hand = result.landmarks[0];
              const classified = classifyHand(hand);

              const hist = historyRef.current;
              hist.push(classified.action);
              if (hist.length > 3) hist.shift();

              const counts: Record<GestureAction, number> = {
                IDLE: 0,
                GAS: 0,
                BRAKE: 0,
                BOOST: 0,
              };
              for (let i = 0; i < hist.length; i++) counts[hist[i]]++;
              let smoothed: GestureAction = classified.action;
              let maxVotes = 0;
              (Object.keys(counts) as GestureAction[]).forEach((k) => {
                if (counts[k] > maxVotes) {
                  maxVotes = counts[k];
                  smoothed = k;
                }
              });

              liveRef.current = {
                action: smoothed,
                tilt: classified.tilt,
                handDetected: true,
              };

              drawOverlay(hand, smoothed);

              uiUpdateCounter++;
              if (uiUpdateCounter % 3 === 0) {
                const label =
                  smoothed === 'GAS'
                    ? 'Gas Pedal'
                    : smoothed === 'BRAKE'
                      ? 'Brake / Reverse'
                      : smoothed === 'BOOST'
                        ? 'Turbo Boost'
                        : 'Coast';
                setState((prev) => ({
                  ...prev,
                  status: 'active',
                  errorMessage: null,
                  action: smoothed,
                  fingerCount: classified.fingerCount,
                  handDetected: true,
                  tilt: classified.tilt,
                  gestureLabel: label,
                }));
              }
            } else {
              liveRef.current = { action: 'IDLE', tilt: 0, handDetected: false };
              historyRef.current = [];
              drawOverlay(null, 'IDLE');
              uiUpdateCounter++;
              if (uiUpdateCounter % 5 === 0) {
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
