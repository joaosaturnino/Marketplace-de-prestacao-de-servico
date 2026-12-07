import React from 'react';
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput } from 'react-native';

const fontFamilies = {
  '400': 'Montserrat_400Regular',
  '700': 'Montserrat_700Bold',
  '800': 'Montserrat_800ExtraBold',
  '900': 'Montserrat_900Black',
  normal: 'Montserrat_400Regular',
  bold: 'Montserrat_700Bold'
};

function getFontFamily(style) {
  const weight = String(StyleSheet.flatten(style)?.fontWeight || '400');
  return fontFamilies[weight] || 'Montserrat_400Regular';
}

export function MontserratText({ style, ...props }) {
  return <NativeText {...props} style={[style, { fontFamily: getFontFamily(style) }]} />;
}

export function MontserratTextInput({ style, ...props }) {
  return <NativeTextInput {...props} style={[style, { fontFamily: getFontFamily(style) }]} />;
}
