import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Check, ImagePlus, X } from "lucide-react-native";

import { iconFor, normalizeEmoji, PICKER_CHOICES } from "../lib/icon-for";
import { iconPicker as copy } from "../lib/copy";
import { useReduceMotion } from "../lib/reduce-motion";
import { radius, useTheme, type Palette } from "../lib/theme";
import { ItemIcon } from "./item-icon";
import { fonts } from "./ui";

export function IconPicker({
  value,
  onChange,
  name,
  size = 44,
}: {
  value: string;
  onChange: (emoji: string) => void;
  name: string;
  size?: number;
}) {
  const c = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const reduceMotion = useReduceMotion();
  const [open, setOpen] = useState(false);
  const current = normalizeEmoji(value);
  const spec = iconFor({ label: "", emoji: current, kind: "step" });
  const selected = PICKER_CHOICES.find((o) => normalizeEmoji(o.emoji) === current);

  function pick(emoji: string) {
    onChange(emoji);
    setOpen(false);
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[s.trigger, { width: size + 8, height: size + 8 }]}
        accessibilityRole="button"
        accessibilityLabel={copy.choose(name)}
        accessibilityValue={{ text: selected?.label ?? (current ? copy.fromWeb : copy.none) }}
      >
        {spec ? (
          <ItemIcon spec={spec} size={size - 8} />
        ) : current ? (
          <View style={s.dot} />
        ) : (
          <ImagePlus size={20} color={c.muted} />
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType={reduceMotion ? "none" : "fade"}
        onRequestClose={() => setOpen(false)}
      >
        <View style={s.backdrop}>
          <View style={s.sheet}>
            <View style={s.head}>
              <Text style={s.title}>{copy.title}</Text>
              <Pressable
                onPress={() => setOpen(false)}
                style={s.close}
                accessibilityRole="button"
                accessibilityLabel={copy.close}
              >
                <X size={22} color={c.text} />
              </Pressable>
            </View>
            <ScrollView style={s.scroll} contentContainerStyle={s.grid}>
              {PICKER_CHOICES.map((o) => {
                const on = o === selected;
                return (
                  <Pressable
                    key={o.emoji}
                    onPress={() => pick(o.emoji)}
                    style={[s.cell, on && s.cellOn]}
                    accessibilityRole="button"
                    accessibilityLabel={o.label}
                    accessibilityState={{ selected: on }}
                  >
                    <ItemIcon spec={o.spec} size={40} />
                    <Text style={s.cellLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                      {o.label}
                    </Text>
                    {on ? (
                      <View style={s.tick}>
                        <Check size={12} color={c.onPrimary} />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable
              onPress={() => pick("")}
              style={[s.none, !current && s.cellOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: !current }}
            >
              <Text style={s.noneText}>{copy.none}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    trigger: {
      minWidth: 44,
      minHeight: 44,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.md,
      backgroundColor: c.bg,
      alignItems: "center",
      justifyContent: "center",
    },
    dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: c.muted },
    backdrop: { flex: 1, backgroundColor: c.scrim, justifyContent: "center", padding: 20 },
    sheet: { backgroundColor: c.card, borderRadius: radius.lg, padding: 16, gap: 12, maxHeight: "100%" },
    scroll: { flexGrow: 0, flexShrink: 1 },
    head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    title: { fontSize: 17, color: c.text, fontFamily: fonts.semibold },
    close: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginRight: -10 },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    cell: {
      width: "18%",
      flexGrow: 1,
      minHeight: 72,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      paddingVertical: 6,
    },
    cellOn: { borderColor: c.primary, borderWidth: 2.5 },
    cellLabel: { fontSize: 11, color: c.muted, fontFamily: fonts.medium },
    tick: {
      position: "absolute",
      top: 4,
      right: 4,
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: c.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    none: {
      minHeight: 48,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    noneText: { fontSize: 15, color: c.text, fontFamily: fonts.medium },
  });
