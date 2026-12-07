import React from 'react';
import { Pressable, View } from 'react-native';
import { RouteIcon } from './ui';
import { MontserratText as Text } from './typography';

export function BottomNavigation({ items, activeView, onNavigate, styles: s }) {
  return (
    <View style={s.bottomNavWrap}>
      <View style={s.bottomNav}>
        {items.map(([id, title], index) => {
          const active = id === 'menu'
            ? !items.some(([itemId]) => itemId !== 'menu' && itemId === activeView)
            : activeView === id;
          const prominent = index === Math.floor(items.length / 2);
          return (
            <Pressable key={id} onPress={() => onNavigate(id)} style={[s.bottomItem, prominent && s.bottomItemProminent, active && s.bottomItemActive, active && prominent && s.bottomItemProminentActive]}>
              <RouteIcon route={id} active={active || prominent} large={prominent} />
              <Text numberOfLines={1} style={[s.bottomText, active && s.bottomTextActive, prominent && s.bottomTextProminent]}>{title}</Text>
              {active && !prominent ? <View style={s.bottomIndicator} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
