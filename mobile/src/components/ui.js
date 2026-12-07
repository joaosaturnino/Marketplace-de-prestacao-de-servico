import React, { createContext, useContext, useState } from 'react';
import { Pressable, View } from 'react-native';
import { MontserratText as Text, MontserratTextInput as TextInput } from './typography';
import { routeIcons } from '../navigation';

const UiContext = createContext(null);

function useUi() {
  const value = useContext(UiContext);
  if (!value) throw new Error('Componentes mobile devem estar dentro de MobileUiProvider.');
  return value;
}

export function MobileUiProvider({ styles, colors, children }) {
  return <UiContext.Provider value={{ styles, colors }}>{children}</UiContext.Provider>;
}

export function Button({ children, onPress, variant = 'default', disabled, style }) {
  const { styles: s, colors } = useUi();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: Boolean(disabled) }} android_ripple={{ color: variant === 'primary' ? 'rgba(0, 0, 0, 0.12)' : colors.primarySoft }} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button, s[`button_${variant}`], disabled && s.disabled, pressed && !disabled && s.pressed, style]}><Text style={[s.buttonText, s[`buttonText_${variant}`], disabled && s.disabledText]}>{children}</Text></Pressable>;
}

export function Field({ label, value, onChangeText, placeholder, multiline, keyboardType, secureTextEntry, autoCapitalize, autoCorrect, action }) {
  const { styles: s, colors } = useUi();
  const [focused, setFocused] = useState(false);
  return <View style={s.field}>
    <View style={s.labelRow}><Text style={s.label}>{label}</Text>{action || null}</View>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} placeholder={placeholder} placeholderTextColor={colors.muted} multiline={multiline} keyboardType={keyboardType} secureTextEntry={secureTextEntry} autoCapitalize={autoCapitalize} autoCorrect={autoCorrect} style={[s.input, focused && s.inputFocused, multiline && s.textarea]} />
  </View>;
}

export function Card({ children, style }) {
  const { styles: s } = useUi();
  return <View style={[s.card, style]}>{children}</View>;
}

export function Badge({ children, tone = 'neutral' }) {
  const { styles: s } = useUi();
  return <View accessibilityRole="text" style={[s.badge, s[`badge_${tone}`]]}><Text style={[s.badgeText, s[`badgeText_${tone}`]]}>{children}</Text></View>;
}

export function Info({ label, value }) {
  const { styles: s } = useUi();
  return <View style={s.info}><Text style={s.infoLabel}>{label}</Text><Text style={s.infoValue}>{value}</Text></View>;
}

export function Title({ title, subtitle }) {
  const { styles: s } = useUi();
  return <View style={s.titleBox}><Text style={s.title}>{title}</Text>{subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}</View>;
}

export function Empty({ text }) {
  const { styles: s } = useUi();
  return <Card><Text style={s.muted}>{text}</Text></Card>;
}

export function Metric({ label, value, tone }) {
  const { styles: s } = useUi();
  return <Card style={s.metric}><Text style={s.small}>{label}</Text><Text style={[s.metricValue, tone && s[`tone_${tone}`]]}>{value}</Text></Card>;
}

export function Stat({ label, value, tone }) {
  const { styles: s } = useUi();
  return <View style={s.stat}><Text style={s.small}>{label}</Text><Text style={[s.statValue, tone && s[`tone_${tone}`]]}>{value}</Text></View>;
}

export function Chip({ active, children, onPress }) {
  const { styles: s } = useUi();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: Boolean(active) }} onPress={onPress} style={({ pressed }) => [s.chip, active && s.chipActive, pressed && s.pressed]}><Text style={[s.chipText, active && s.chipTextActive]}>{children}</Text></Pressable>;
}

export function RouteIcon({ route, active, large }) {
  const { styles: s, colors } = useUi();
  const type = routeIcons[route] || 'dashboard';
  const color = active ? colors.primary : colors.muted;
  const boxStyle = [large ? s.iconBoxLarge : s.iconBox, active && s.iconBoxActive];
  const line = [s.iconLine, { backgroundColor: color }];
  const outline = [s.iconOutline, { borderColor: color }];
  const dot = [s.iconDot, { backgroundColor: color }];

  if (type === 'dashboard') return <View style={boxStyle}><View style={s.iconGrid}>{[0, 1, 2, 3].map((item) => <View key={item} style={dot} />)}</View></View>;
  if (type === 'search') return <View style={boxStyle}><View style={outline} /><View style={[s.iconHandle, { backgroundColor: color }]} /></View>;
  if (type === 'list' || type === 'checklist' || type === 'report') return <View style={boxStyle}><View style={s.iconList}>{[0, 1, 2].map((item) => <View key={item} style={line} />)}</View></View>;
  if (type === 'calendar') return <View style={boxStyle}><View style={[s.iconCalendar, { borderColor: color }]}><View style={[s.iconCalendarTop, { backgroundColor: color }]} /><View style={line} /><View style={line} /></View></View>;
  if (type === 'receipt') return <View style={boxStyle}><View style={[s.iconReceipt, { borderColor: color }]}><View style={line} /><View style={line} /><View style={line} /></View></View>;
  if (type === 'wallet' || type === 'cash' || type === 'card') return <View style={boxStyle}><View style={[s.iconWallet, { borderColor: color }]}><View style={[s.iconWalletDot, { backgroundColor: color }]} /></View></View>;
  if (type === 'menu') return <View style={boxStyle}><View style={s.iconList}>{[0, 1, 2].map((item) => <View key={item} style={line} />)}</View></View>;
  if (type === 'alert') return <View style={boxStyle}><View style={[s.iconAlert, { borderColor: color }]}><View style={[s.iconAlertDot, { backgroundColor: color }]} /></View></View>;
  if (type === 'chat') return <View style={boxStyle}><View style={[s.iconChat, { borderColor: color }]}><View style={[s.iconChatLine, { backgroundColor: color }]} /><View style={[s.iconChatLine, { backgroundColor: color, width: 9 }]} /></View></View>;

  const symbol = type === 'shield' ? 'V' : type === 'star' ? '*' : type === 'target' ? '+' : type === 'users' ? '2' : type === 'tag' ? '$' : type === 'spark' ? '+' : '.';
  return <View style={boxStyle}><View style={[s.iconSymbol, { borderColor: color }]}><Text style={[s.iconSymbolText, { color }]}>{symbol}</Text></View></View>;
}

export function MobileMessage({ message }) {
  const { styles: s } = useUi();
  if (!message) return null;
  const normalized = message.toLowerCase();
  const isError = normalized.includes('erro') || normalized.includes('não') || normalized.includes('nao') || normalized.includes('invál') || normalized.includes('inval');
  return <View accessibilityLiveRegion="polite" style={[s.message, isError ? s.messageError : s.messageOk]}><Text style={[s.messageText, isError ? s.messageTextError : s.messageTextOk]}>{message}</Text></View>;
}
