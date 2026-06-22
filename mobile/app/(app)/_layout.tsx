/**
 * App Stack Layout with Bottom Tab Navigator
 */

import React from 'react';
import { BottomNavigation } from 'react-native-paper';
import { useRouter, useSegments, Slot } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants';

export default function AppLayout() {
  const router = useRouter();
  const segments = useSegments();
  const currentSegment = segments[segments.length - 1];
  
  const [index, setIndex] = React.useState(0);

  const navigationState = {
    index,
    routes: [
      {
        key: 'dashboard',
        title: 'Home',
        focusedIcon: 'home',
        unfocusedIcon: 'home-outline',
      },
      {
        key: 'scan',
        title: 'Scan',
        focusedIcon: 'qrcode-scan',
        unfocusedIcon: 'qrcode',
      },
      {
        key: 'room',
        title: 'Room',
        focusedIcon: 'chat',
        unfocusedIcon: 'chat-outline',
      },
      {
        key: 'profile',
        title: 'Profile',
        focusedIcon: 'account',
        unfocusedIcon: 'account-outline',
      },
    ],
  };

  React.useEffect(() => {
    const routeMap: { [key: string]: number } = {
      dashboard: 0,
      scan: 1,
      room: 2,
      profile: 3,
    };

    setIndex(routeMap[currentSegment] || 0);
  }, [currentSegment]);

  const handleIndexChange = (newIndex: number) => {
    setIndex(newIndex);
    const routes = ['dashboard', 'scan', 'room', 'profile'];
    router.push(`/(app)/${routes[newIndex]}`);
  };

  return (
    <>
      {/* Screens are rendered by Expo Router Slot inside renderScene */}
      <BottomNavigation
        navigationState={navigationState}
        onIndexChange={handleIndexChange}
        renderScene={() => <Slot />}
        labeled
        activeColor={Colors.primary}
        inactiveColor={Colors.textSecondary}
      />
    </>
  );
}

