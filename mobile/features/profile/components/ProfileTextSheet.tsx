import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Text';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { useTheme } from '@/lib/theme-context';
import { searchBirthPlaces, type PlaceSuggestion } from '@core/vedic/geocode';

interface ProfileTextSheetProps {
  visible: boolean;
  title: string;
  placeholder: string;
  initialValue: string;
  autoCapitalize: 'none' | 'words';
  /** Suggest places while typing (birth place). */
  suggestPlaces?: boolean;
  onClose: () => void;
  onSave: (value: string) => void;
}

/** Keeps the sheet's input above the keyboard: the sheet sits at the bottom, so it grows by the keyboard's height. */
function useKeyboardHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (event) => setHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener(hideEvent, () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

export function ProfileTextSheet({
  visible,
  title,
  placeholder,
  initialValue,
  autoCapitalize,
  suggestPlaces = false,
  onClose,
  onSave,
}: ProfileTextSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const [value, setValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const skipLookupRef = useRef(true);

  useEffect(() => {
    if (!visible) return;
    skipLookupRef.current = true;
    setValue(initialValue);
    setSuggestions([]);
  }, [initialValue, visible]);

  useEffect(() => {
    if (!suggestPlaces) return;
    if (skipLookupRef.current) {
      skipLookupRef.current = false;
      return;
    }
    const query = value.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }
    let active = true;
    setIsSearching(true);
    const timeoutId = setTimeout(async () => {
      try {
        const next = await searchBirthPlaces(query);
        if (active) setSuggestions(next);
      } catch {
        if (active) setSuggestions([]);
      } finally {
        if (active) setIsSearching(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [suggestPlaces, value]);

  const trimmed = value.trim();
  const canSave = trimmed.length > 0 && trimmed !== initialValue.trim();

  const save = () => {
    if (!canSave) return;
    Keyboard.dismiss();
    onSave(trimmed);
  };

  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      panEnabled={false}
      sheetStyle={{ borderTopLeftRadius: 30, borderTopRightRadius: 30 }}
      contentStyle={{ paddingBottom: 18 }}
    >
      <View className="mb-4 flex-row items-center justify-between">
        <Pressable onPress={close} hitSlop={10}>
          <Text className="font-label text-sm text-primary-fixed">Cancel</Text>
        </Pressable>
        <Text className="font-headline text-lg tracking-[-0.2px] text-on-surface">{title}</Text>
        <Pressable onPress={save} disabled={!canSave} hitSlop={10}>
          <Text className={`font-label text-sm text-primary-fixed ${canSave ? '' : 'opacity-40'}`}>Save</Text>
        </Pressable>
      </View>

      <View className="flex-row items-center gap-3 rounded-2xl border border-black/[0.08] bg-black/[0.04] px-4 py-3.5 dark:border-white/[0.08] dark:bg-white/[0.05]">
        <TextInput
          value={value}
          onChangeText={setValue}
          placeholder={placeholder}
          placeholderTextColor={colors.outline}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={save}
          className="flex-1 font-body text-base text-on-surface"
          style={{ color: colors.onSurface }}
        />
        {isSearching ? <ActivityIndicator color={colors.primaryFixed} /> : null}
      </View>

      {suggestions.length > 0 ? (
        <View className="mt-2.5 overflow-hidden rounded-2xl border border-black/[0.08] dark:border-white/[0.08]">
          {suggestions.map((suggestion, index) => (
            <Pressable
              key={suggestion.id}
              onPress={() => {
                skipLookupRef.current = true;
                setValue(suggestion.label);
                setSuggestions([]);
              }}
              className={`px-4 py-3.5 ${index > 0 ? 'border-t border-black/[0.06] dark:border-white/[0.06]' : ''}`}
            >
              <Text className="font-body text-[17px] text-on-surface">{suggestion.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={{ height: Math.max(0, keyboardHeight - insets.bottom) }} />
    </BottomSheet>
  );
}
