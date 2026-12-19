import {StyleSheet, View} from 'react-native'
import {brandColors} from './theme'

export const ReactNativeLogo = ({size = 28}: {size?: number}) => {
  const ringWidth = size * 0.72
  const ringHeight = size * 0.28
  const dotSize = size * 0.14
  const borderWidth = Math.max(1.5, size * 0.04)

  const ringStyle = {
    width: ringWidth,
    height: ringHeight,
    borderRadius: ringHeight / 2,
    borderWidth,
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="React Native logo"
      style={[
        styles.badge,
        {width: size, height: size, borderRadius: size * 0.25},
      ]}
    >
      <View style={[styles.ring, ringStyle]} />
      <View style={[styles.ring, ringStyle, styles.ring60]} />
      <View style={[styles.ring, ringStyle, styles.ring120]} />
      <View
        style={[
          styles.nucleus,
          {width: dotSize, height: dotSize, borderRadius: dotSize / 2},
        ]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: brandColors.dark,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderColor: brandColors.cyan,
  },
  ring60: {
    transform: [{rotate: '60deg'}],
  },
  ring120: {
    transform: [{rotate: '120deg'}],
  },
  nucleus: {
    backgroundColor: brandColors.cyan,
  },
})
