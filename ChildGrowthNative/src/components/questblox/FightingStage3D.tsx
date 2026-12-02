import React, { useCallback, useEffect, useRef } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import * as THREE from 'three';
import { RealTimeFight } from '../../utils/fightingGame';
import { createFightingScene3D } from '../../utils/fightingScene3D';

type Props = { fight: RealTimeFight; reduceMotion: boolean; width: number; onError: () => void };

class GLBoundary extends React.Component<{ onError: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Render on simulation updates, not a second perpetual animation loop. This
 * freezes with the combat simulation when settings/background pause the game. */
export function FightingStage3D({ fight, reduceMotion, width, onError }: Props) {
  const latest = useRef({ fight, reduceMotion, onError });
  latest.current = { fight, reduceMotion, onError };
  const runtime = useRef<{ draw: () => void; dispose: () => void } | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; runtime.current?.dispose(); runtime.current = null; };
  }, []);
  useEffect(() => {
    try { runtime.current?.draw(); }
    catch { runtime.current?.dispose(); runtime.current = null; latest.current.onError(); }
  }, [fight, reduceMotion, width]);

  const onContextCreate = useCallback((gl: ExpoWebGLRenderingContext) => {
    if (!mounted.current) return;
    runtime.current?.dispose();
    const world = createFightingScene3D();
    let renderer: THREE.WebGLRenderer | undefined;
    try {
      // Native GL has no DOM canvas. Three only needs these canvas methods
      // for sizing/events here; all assets are geometry, with no DOM loaders.
      const canvas = gl.canvas || {
        width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
        style: {}, addEventListener() {}, removeEventListener() {}, setAttribute() {},
      } as unknown as HTMLCanvasElement;
      renderer = new THREE.WebGLRenderer({ context: gl, canvas, antialias: true, alpha: false });
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      const activeRenderer = renderer;
      runtime.current = {
        draw() {
          const width = gl.drawingBufferWidth, height = gl.drawingBufferHeight;
          if (!width || !height) return;
          activeRenderer.setViewport(0, 0, width, height);
          world.update(latest.current.fight, width / height, latest.current.reduceMotion);
          activeRenderer.render(world.scene, world.camera);
          gl.endFrameEXP();
        },
        dispose() { world.dispose(); activeRenderer.dispose(); },
      };
      runtime.current.draw();
    } catch {
      world.dispose(); renderer?.dispose(); runtime.current = null;
      latest.current.onError();
    }
  }, []);
  // Web context loss is recoverable through the already-playable 2D path.
  const webEvents = Platform.OS === 'web' ? { onContextLost: onError } : {};
  return <GLBoundary onError={onError}><GLView {...webEvents} pointerEvents="none" style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} /></GLBoundary>;
}
