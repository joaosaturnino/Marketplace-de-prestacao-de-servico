import React from 'react';
import { Pressable, View } from 'react-native';
import { MontserratText as Text } from '../../components/typography';
import { menuGroups, nav, roles, routeDetails } from '../../navigation';
import { Badge, Button, RouteIcon, Title } from '../../components/ui';

export function MenuScreen({ user, activeView, onNavigate, styles: s }) {
  const labels = Object.fromEntries((nav[user.role] || []).map(([id, title]) => [id, title]));
  const groups = menuGroups[user.role] || [];
  const rolePillStyle = user.role === 'ADMIN' ? s.roleAdmin : user.role === 'PRESTADOR' ? s.roleProvider : s.roleClient;
  const rolePillTextStyle = user.role === 'ADMIN' ? s.roleTextAdmin : user.role === 'PRESTADOR' ? s.roleTextProvider : s.roleTextClient;
  return (
    <View style={s.menuScreen}>
      <Title title="Menu" subtitle="Todas as áreas do aplicativo organizadas por categoria." />
      <View style={s.menuProfile}>
        <View style={s.brandMark}><Text style={s.brandMarkText}>{user.name?.slice(0, 1).toUpperCase() || 'P'}</Text></View>
        <View style={s.fill}>
          <Text style={s.cardTitle}>{user.name}</Text>
          <View style={s.roleLine}>
            <View style={[s.rolePill, rolePillStyle]}><Text style={[s.rolePillText, rolePillTextStyle]}>{roles[user.role]}</Text></View>
            <Text style={s.muted}>{user.email}</Text>
          </View>
        </View>
        <Button variant="soft" onPress={() => onNavigate('profile')}>Perfil</Button>
      </View>
      {groups.map(([groupTitle, ids]) => (
        <View key={groupTitle} style={s.menuSection}>
          <View style={s.menuGroupHead}><Text style={s.menuSectionTitle}>{groupTitle}</Text><Text style={s.menuGroupCount}>{ids.length} áreas</Text></View>
          <View style={s.menuList}>
            {ids.map((id, index) => {
              const active = activeView === id;
              return <Pressable key={id} onPress={() => onNavigate(id)} style={({ pressed }) => [s.menuRow, active && s.menuRowActive, index < ids.length - 1 && s.menuRowDivider, pressed && s.pressed]}><RouteIcon route={id} active={active} large /><View style={s.fill}><Text style={[s.menuText, active && s.menuTextActive]}>{labels[id] || id}</Text><Text style={s.menuDescription}>{routeDetails[id]?.[1] || 'Abrir área do aplicativo'}</Text></View>{active ? <Badge tone="primary">Atual</Badge> : <Text style={s.menuChevron}>{'>'}</Text>}</Pressable>;
            })}
          </View>
        </View>
      ))}
    </View>
  );
}
