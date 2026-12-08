import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import MihiraLogo from '@/assets/logo.svg';
import { scaleFont } from '@/lib/typography';

/** Same colour as the native splash (app.json) and the app's dark surface, so both hand-offs are seamless. */
const SPLASH_BG = '#0E0E0E';
const GOLD = '#F8C85A';
const GOLD_LIGHT = '#FFE89A';

/** The intro plays at least this long, so it never cuts off half-way. */
const MIN_VISIBLE_MS = 2100;
/** Never hold the app back longer than this, even if `ready` never arrives. */
const MAX_VISIBLE_MS = 6000;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface PreloaderProps {
  /** True once the app underneath has what it needs to show its first screen. */
  ready: boolean;
  /** Called once the preloader has mounted (hide the native splash here). */
  onShown?: () => void;
  /** Called after the exit animation; unmount the preloader here. */
  onFinished: () => void;
}

/**
 * Full-screen launch animation that picks up where the native splash leaves off:
 * a gold glow blooms behind the mandala, an orbit ring draws itself with a point of
 * light travelling round it, the wordmark (in the website's Charmonman) settles in, and the whole thing opens up
 * into the app once it is ready.
 */
export function Preloader({ ready, onShown, onFinished }: PreloaderProps) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const logoSize = Math.min(150, width * 0.38);
  const ringSize = logoSize * 1.62;
  const ringRadius = ringSize / 2 - 2;
  const circumference = 2 * Math.PI * ringRadius;
  const glowSize = ringSize * 2.1;

  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const exiting = useRef(false);

  // Entrance
  const logoScale = useSharedValue(reduceMotion ? 1 : 0.94);
  const logoRotate = useSharedValue(0);
  const glowOpacity = useSharedValue(0);
  const glowScale = useSharedValue(0.6);
  const ringProgress = useSharedValue(0);
  const orbit = useSharedValue(0);
  const cometOpacity = useSharedValue(0);
  const wordOpacity = useSharedValue(0);
  const lineWidth = useSharedValue(0);
  const shimmer = useSharedValue(0);
  // Exit
  const exit = useSharedValue(0);

  useEffect(() => {
    onShown?.();

    const minTimer = setTimeout(() => setMinElapsed(true), reduceMotion ? 600 : MIN_VISIBLE_MS);
    const maxTimer = setTimeout(() => setTimedOut(true), MAX_VISIBLE_MS);

    if (reduceMotion) {
      glowOpacity.value = withTiming(0.4, { duration: 400 });
      glowScale.value = 1;
      ringProgress.value = 1;
      wordOpacity.value = withTiming(1, { duration: 400 });
      lineWidth.value = 1;
    } else {
      const soft = Easing.bezier(0.22, 1, 0.36, 1);

      logoScale.value = withTiming(1, { duration: 1400, easing: soft });
      // A very slow turn of the mandala: alive, never busy.
      logoRotate.value = withRepeat(withTiming(360, { duration: 60000, easing: Easing.linear }), -1);

      glowScale.value = withTiming(1, { duration: 1600, easing: soft });
      glowOpacity.value = withSequence(
        withTiming(0.6, { duration: 1200, easing: soft }),
        withRepeat(
          withSequence(
            withTiming(0.35, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.6, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
        ),
      );

      ringProgress.value = withDelay(250, withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.cubic) }));
      cometOpacity.value = withDelay(1500, withTiming(1, { duration: 500 }));
      orbit.value = withDelay(
        250,
        withRepeat(withTiming(360, { duration: 3600, easing: Easing.linear }), -1),
      );

      wordOpacity.value = withDelay(700, withTiming(1, { duration: 1100, easing: soft }));
      lineWidth.value = withDelay(1000, withTiming(1, { duration: 1100, easing: soft }));
      shimmer.value = withDelay(
        1700,
        withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.quad) }), -1),
      );
    }

    return () => {
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
      [logoRotate, glowOpacity, orbit, shimmer].forEach((value) => cancelAnimation(value));
    };
    // Runs once on mount; reduced-motion is read at launch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (exiting.current) return;
    if (!((ready && minElapsed) || timedOut)) return;
    exiting.current = true;

    exit.value = withTiming(
      1,
      { duration: reduceMotion ? 300 : 650, easing: Easing.bezier(0.65, 0, 0.35, 1) },
      (finished) => {
        if (finished) runOnJS(onFinished)();
      },
    );
  }, [ready, minElapsed, timedOut, reduceMotion, exit, onFinished]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: 1 - exit.value,
  }));

  const stageStyle = useAnimatedStyle(() => ({
    // The emblem opens up towards the viewer as the app comes through.
    transform: [{ scale: logoScale.value * (1 + exit.value * 0.18) }],
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${logoRotate.value}deg` }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: glowScale.value * (1 + exit.value * 0.5) }],
  }));

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - ringProgress.value),
  }));

  const orbitStyle = useAnimatedStyle(() => ({
    opacity: cometOpacity.value,
    transform: [{ rotate: `${orbit.value}deg` }],
  }));

  const wordStyle = useAnimatedStyle(() => ({
    opacity: wordOpacity.value * (1 - exit.value),
    transform: [
      { translateY: (1 - wordOpacity.value) * 8 },
      { scale: 0.96 + wordOpacity.value * 0.04 },
    ],
  }));

  const lineStyle = useAnimatedStyle(() => ({
    opacity: wordOpacity.value * (1 - exit.value),
    transform: [{ scaleX: lineWidth.value }],
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: Math.sin(shimmer.value * Math.PI),
    transform: [{ translateX: -60 + shimmer.value * 120 }],
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.container, containerStyle]}
      pointerEvents="auto"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Mihira is loading"
    >
      <Animated.View style={[styles.stage, stageStyle]}>
        {/* Warm glow */}
        <Animated.View style={[styles.layer, { width: glowSize, height: glowSize }, glowStyle]}>
          <Svg width={glowSize} height={glowSize}>
            <Defs>
              <RadialGradient id="preloaderGlow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={GOLD} stopOpacity={0.3} />
                <Stop offset="0.35" stopColor="#D99A2B" stopOpacity={0.1} />
                <Stop offset="1" stopColor={SPLASH_BG} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={glowSize / 2} cy={glowSize / 2} r={glowSize / 2} fill="url(#preloaderGlow)" />
          </Svg>
        </Animated.View>

        {/* Orbit ring, drawn in */}
        <View style={[styles.layer, { width: ringSize, height: ringSize }]}>
          <Svg width={ringSize} height={ringSize}>
            <Circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={ringRadius}
              stroke={GOLD}
              strokeOpacity={0.08}
              strokeWidth={1}
              fill="none"
            />
            <AnimatedCircle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={ringRadius}
              stroke={GOLD}
              strokeOpacity={0.55}
              strokeWidth={1}
              strokeLinecap="round"
              strokeDasharray={`${circumference} ${circumference}`}
              animatedProps={ringProps}
              fill="none"
              // Start the stroke at 12 o'clock.
              transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
            />
          </Svg>
        </View>

        {/* Point of light travelling the orbit */}
        <Animated.View style={[styles.layer, { width: ringSize, height: ringSize }, orbitStyle]}>
          {/* Centred on the ring's top point (ring sits 2px inside the box; dot is 8px). */}
          <View style={[styles.comet, { top: -2, left: ringSize / 2 - 4 }]} />
        </Animated.View>

        <Animated.View style={logoStyle}>
          <MihiraLogo width={logoSize} height={logoSize} />
        </Animated.View>
      </Animated.View>

      <View style={[styles.wordmarkWrap, { marginTop: ringSize * 0.32 }]}>
        <Animated.Text style={[styles.wordmark, wordStyle]} allowFontScaling={false}>
          Mihira
        </Animated.Text>
        <Animated.View style={[styles.line, lineStyle]}>
          <Animated.View style={[styles.lineShimmer, shimmerStyle]} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: SPLASH_BG,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    elevation: 1000,
  },
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  comet: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: GOLD_LIGHT,
    shadowColor: GOLD,
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  wordmarkWrap: {
    alignItems: 'center',
  },
  wordmark: {
    // The website's wordmark face (web/components/site-nav.tsx).
    fontFamily: 'Charmonman_400Regular',
    fontSize: scaleFont(34),
    color: GOLD_LIGHT,
    // Charmonman's swashes overhang its line box; keep them from clipping.
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  line: {
    marginTop: 10,
    width: 120,
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: 'rgba(248, 200, 90, 0.35)',
    overflow: 'hidden',
  },
  lineShimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 30,
    width: 60,
    backgroundColor: GOLD_LIGHT,
  },
});
