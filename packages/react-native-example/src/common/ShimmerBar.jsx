import {useEffect, useRef} from 'react'
import {Animated, Platform, StyleSheet} from 'react-native'
import {colors, radii} from './theme.js'

export const ShimmerBar = ({width = '70%', height = 14, style}) => {
  const opacity = useRef(new Animated.Value(0.45)).current

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web'
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {toValue: 1, duration: 600, useNativeDriver}),
        Animated.timing(opacity, {toValue: 0.45, duration: 600, useNativeDriver}),
      ]),
    )
    animation.start()
    return () => animation.stop()
  }, [opacity])

  return <Animated.View style={[styles.bar, {width, height, opacity}, style]} />
}

const styles = StyleSheet.create({
  bar: {
    borderRadius: radii.pill,
    backgroundColor: colors.shimmerBase,
  },
})
