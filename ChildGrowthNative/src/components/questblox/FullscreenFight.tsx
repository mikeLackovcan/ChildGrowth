import React, { useEffect } from 'react';
import { Modal, Platform, StatusBar, View } from 'react-native';
import * as Orientation from 'expo-screen-orientation';
import * as NavigationBar from 'expo-navigation-bar';
import { FightingArena } from './FightingArena';

// Serialize entry and restoration, including a quick leave/re-enter.
let displayTask = Promise.resolve();

export function FullscreenFight(props: React.ComponentProps<typeof FightingArena>) {
  useEffect(() => {
    let cancelled = false;
    let restore = async () => {};
    const status = StatusBar.pushStackEntry({ hidden: true });
    displayTask = displayTask.then(async () => {
      if (cancelled || Platform.OS === 'web') return;
      const orientation = await Orientation.getOrientationLockAsync();
      const visibility = Platform.OS === 'android' ? await NavigationBar.getVisibilityAsync() : undefined;
      restore = async () => {
        await Promise.allSettled([
          Orientation.lockAsync(orientation),
          ...(visibility ? [NavigationBar.setVisibilityAsync(visibility)] : []),
        ]);
      };
      if (cancelled) return;
      await Promise.allSettled([
        Orientation.lockAsync(Orientation.OrientationLock.LANDSCAPE),
        ...(Platform.OS === 'android' ? [NavigationBar.setVisibilityAsync('hidden')] : []),
      ]);
    }).catch(() => undefined);
    return () => {
      cancelled = true;
      StatusBar.popStackEntry(status);
      displayTask = displayTask.then(() => restore()).catch(() => undefined);
    };
  }, []);

  return <Modal visible animationType="fade" presentationStyle="fullScreen"
    supportedOrientations={['landscape-left', 'landscape-right', 'portrait']}
    statusBarTranslucent navigationBarTranslucent onRequestClose={props.onLeave}>
    <View style={{ flex: 1, backgroundColor: '#080b16' }}>
      <FightingArena {...props} fullscreen />
    </View>
  </Modal>;
}
