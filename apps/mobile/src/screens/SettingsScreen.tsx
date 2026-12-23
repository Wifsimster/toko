import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Alert,
  Pressable,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Download, Mail, PanelBottom, Smartphone, Users } from "lucide-react-native";

import {
  Button,
  Card,
  ErrorNote,
  Loader,
  MenuRow,
  Screen,
  ScreenHeader,
  fonts,
} from "../components/ui";
import { radius, useTheme, type Palette } from "../lib/theme";
import {
  usePreferences,
  useUpdatePreferences,
} from "../hooks/use-preferences";
import { useDeleteAccount, useExportAccount } from "../hooks/use-account";
import { signOut } from "../lib/auth";
import { usePhoneReminderPrefs } from "../hooks/use-phone-reminders";
import {
  getNotificationPermissionStatus,
  reconcileLocalReminders,
} from "../lib/notifications";
import { menuBar as menuBarCopy } from "../lib/copy";
import { label } from "../navigation/nav-model";
import { backIfPushed } from "../navigation/tabs";
import type { SettingsProps } from "../navigation/types";

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function SettingsScreen({ navigation }: SettingsProps) {
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);

  const prefs = usePreferences();
  const update = useUpdatePreferences();
  const phone = usePhoneReminderPrefs();
  const exportAccount = useExportAccount();
  const deleteAccount = useDeleteAccount();

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteText, setDeleteText] = useState("");

  const [morningTime, setMorningTime] = useState("09:00");
  const [eveningTime, setEveningTime] = useState("20:30");
  const [permission, setPermission] = useState<
    "granted" | "denied" | "undetermined" | "unsupported" | null
  >(null);

  useEffect(() => {
    if (prefs.data) {
      setMorningTime(prefs.data.morningReminderTime);
      setEveningTime(prefs.data.eveningReminderTime);
    }
  }, [prefs.data]);

  useEffect(() => {
    void getNotificationPermissionStatus().then(setPermission);
  }, []);

  const reschedule = (
    overrides: {
      morningPhone?: boolean;
      eveningPhone?: boolean;
      morning?: string;
      evening?: string;
    } = {},
  ) => {
    void reconcileLocalReminders({
      morning: {
        enabled: overrides.morningPhone ?? phone.prefs.morningPhone,
        time: overrides.morning ?? morningTime,
      },
      evening: {
        enabled: overrides.eveningPhone ?? phone.prefs.eveningPhone,
        time: overrides.evening ?? eveningTime,
      },
    });
  };

  const toggleMorningPhone = (v: boolean) => {
    phone.update({ morningPhone: v });
    reschedule({ morningPhone: v });
    if (v) void getNotificationPermissionStatus().then(setPermission);
  };

  const toggleEveningPhone = (v: boolean) => {
    phone.update({ eveningPhone: v });
    reschedule({ eveningPhone: v });
    if (v) void getNotificationPermissionStatus().then(setPermission);
  };

  const commitMorningTime = () => {
    if (!prefs.data) return;
    if (
      !TIME_REGEX.test(morningTime) ||
      morningTime === prefs.data.morningReminderTime
    ) {
      setMorningTime(prefs.data.morningReminderTime);
      return;
    }
    update.mutate({ morningReminderTime: morningTime });
    reschedule({ morning: morningTime });
  };

  const commitEveningTime = () => {
    if (!prefs.data) return;
    if (
      !TIME_REGEX.test(eveningTime) ||
      eveningTime === prefs.data.eveningReminderTime
    ) {
      setEveningTime(prefs.data.eveningReminderTime);
      return;
    }
    update.mutate({ eveningReminderTime: eveningTime });
    reschedule({ evening: eveningTime });
  };

  const anyPhoneOn = phone.prefs.morningPhone || phone.prefs.eveningPhone;
  const showPermissionHint = anyPhoneOn && permission === "denied";

  async function handleExport() {
    try {
      const data = await exportAccount.mutateAsync();
      await Share.share({
        title: "Export Tokō",
        message: JSON.stringify(data, null, 2),
      });
    } catch {
      Alert.alert("Export impossible", "Réessayez dans un instant.");
    }
  }

  function handleDelete() {
    if (deleteText !== "DELETE") return;
    deleteAccount.mutate(undefined, {
      onSuccess: () => {
        signOut();
      },
      onError: () =>
        Alert.alert("Suppression impossible", "Réessayez dans un instant."),
    });
  }

  return (
    <Screen scroll>
      <ScreenHeader title={label("nav.account")} onBack={backIfPushed(navigation)} />

      <MenuRow
        icon={<PanelBottom size={22} color={c.brand} />}
        label={menuBarCopy.title}
        hint={menuBarCopy.rowHint}
        onPress={() => navigation.navigate("MenuBar")}
      />

      {prefs.isLoading ? (
        <Loader />
      ) : prefs.isError ? (
        <ErrorNote message="Impossible de charger vos réglages." />
      ) : prefs.data ? (
        <>
          <Text style={styles.intro}>
            Choisissez où recevoir chaque rappel : sur le téléphone (une
            notification sur cet appareil) ou par e-mail.
          </Text>

          {showPermissionHint ? (
            <Text style={styles.permissionHint}>
              Les notifications sont désactivées pour Tokō. Activez-les dans les
              réglages de votre téléphone pour recevoir les rappels.
            </Text>
          ) : null}

          <Card>
            <Text style={styles.sectionTitle}>Rappel du matin</Text>
            <Text style={styles.hint}>
              Un petit rappel pour démarrer la journée avec votre enfant.
            </Text>

            <ChannelRow
              styles={styles}
              c={c}
              icon={<Smartphone size={18} color={c.muted} />}
              label="Sur le téléphone"
              sublabel="Notification sur cet appareil"
              value={phone.prefs.morningPhone}
              onValueChange={toggleMorningPhone}
              disabled={!phone.loaded}
            />
            <ChannelRow
              styles={styles}
              c={c}
              icon={<Mail size={18} color={c.muted} />}
              label="Par e-mail"
              sublabel="Dans votre boîte mail"
              value={prefs.data.dailyReminderOptIn}
              onValueChange={(v) => update.mutate({ dailyReminderOptIn: v })}
              disabled={update.isPending}
            />

            {(phone.prefs.morningPhone || prefs.data.dailyReminderOptIn) && (
              <View style={styles.timeRow}>
                <Text style={styles.label}>Heure</Text>
                <TextInput
                  style={styles.timeInput}
                  value={morningTime}
                  accessibilityLabel="Heure du rappel du matin"
                  onChangeText={setMorningTime}
                  onBlur={commitMorningTime}
                  placeholder="HH:MM"
                  placeholderTextColor={c.muted}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                />
              </View>
            )}
          </Card>

          <Card>
            <Text style={styles.sectionTitle}>Rappel du soir</Text>
            <Text style={styles.hint}>
              Pour faire le point en fin de journée.
            </Text>

            <ChannelRow
              styles={styles}
              c={c}
              icon={<Smartphone size={18} color={c.muted} />}
              label="Sur le téléphone"
              sublabel="Notification sur cet appareil"
              value={phone.prefs.eveningPhone}
              onValueChange={toggleEveningPhone}
              disabled={!phone.loaded}
            />
            <ChannelRow
              styles={styles}
              c={c}
              icon={<Mail size={18} color={c.muted} />}
              label="Par e-mail"
              sublabel="Dans votre boîte mail"
              value={prefs.data.eveningReminderOptIn}
              onValueChange={(v) => update.mutate({ eveningReminderOptIn: v })}
              disabled={update.isPending}
            />

            {(phone.prefs.eveningPhone || prefs.data.eveningReminderOptIn) && (
              <View style={styles.timeRow}>
                <Text style={styles.label}>Heure</Text>
                <TextInput
                  style={styles.timeInput}
                  value={eveningTime}
                  accessibilityLabel="Heure du rappel du soir"
                  onChangeText={setEveningTime}
                  onBlur={commitEveningTime}
                  placeholder="HH:MM"
                  placeholderTextColor={c.muted}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                />
              </View>
            )}
          </Card>

          <Card>
            <Text style={styles.sectionTitle}>Résumé de la semaine</Text>
            <Text style={styles.hint}>
              Un récapitulatif par e-mail chaque semaine.
            </Text>
            <ChannelRow
              styles={styles}
              c={c}
              icon={<Mail size={18} color={c.muted} />}
              label="Par e-mail"
              sublabel="Dans votre boîte mail"
              value={prefs.data.weeklyDigestOptIn}
              onValueChange={(v) => update.mutate({ weeklyDigestOptIn: v })}
              disabled={update.isPending}
            />
          </Card>

          <Card>
            <Text style={styles.sectionTitle}>Co-parent</Text>
            <Text style={styles.hint}>
              Recevez une notification quand l'autre parent note quelque
              chose pour votre enfant.
            </Text>
            <ChannelRow
              styles={styles}
              c={c}
              icon={<Users size={18} color={c.muted} />}
              label="Activité du co-parent"
              sublabel="Notifications de l'autre parent"
              value={prefs.data.coParentActivityOptIn}
              onValueChange={(v) => update.mutate({ coParentActivityOptIn: v })}
              disabled={update.isPending}
            />
          </Card>

          {update.isError ? (
            <ErrorNote message="Impossible d'enregistrer. Réessayez." />
          ) : null}

          <Card>
            <Text style={styles.sectionTitle}>Données &amp; confidentialité</Text>
            <Text style={styles.hint}>
              Téléchargez une copie de toutes vos données ou supprimez
              définitivement votre compte.
            </Text>
            <Button
              label={exportAccount.isPending ? "Préparation…" : "Exporter mes données"}
              variant="secondary"
              icon={<Download size={18} color={c.text} />}
              onPress={handleExport}
              loading={exportAccount.isPending}
            />

            {!confirmingDelete ? (
              <Pressable
                onPress={() => setConfirmingDelete(true)}
                style={styles.deleteRow}
                accessibilityRole="button"
              >
                <Text style={styles.deleteText}>Supprimer mon compte</Text>
              </Pressable>
            ) : (
              <View style={styles.deleteBox}>
                <Text style={styles.deleteWarn}>
                  Action définitive : toutes vos données et celles de vos enfants
                  seront supprimées. Tapez DELETE pour confirmer.
                </Text>
                <TextInput
                  style={styles.deleteInput}
                  value={deleteText}
                  accessibilityLabel="Tapez DELETE pour confirmer"
                  onChangeText={setDeleteText}
                  placeholder="DELETE"
                  placeholderTextColor={c.muted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
                <Button
                  label={deleteAccount.isPending ? "Suppression…" : "Supprimer définitivement"}
                  onPress={handleDelete}
                  loading={deleteAccount.isPending}
                  disabled={deleteText !== "DELETE"}
                />
                <Pressable
                  onPress={() => {
                    setConfirmingDelete(false);
                    setDeleteText("");
                  }}
                  style={styles.cancelRow}
                  accessibilityRole="button"
                >
                  <Text style={styles.cancelText}>Annuler</Text>
                </Pressable>
              </View>
            )}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function ChannelRow({
  styles,
  c,
  icon,
  label,
  sublabel,
  value,
  onValueChange,
  disabled,
}: {
  styles: ReturnType<typeof makeStyles>;
  c: Palette;
  icon: ReactNode;
  label: string;
  sublabel: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.channelRow}>
      <View style={styles.channelIcon}>{icon}</View>
      <View style={styles.channelText}>
        <Text style={styles.channelLabel}>{label}</Text>
        <Text style={styles.channelSublabel}>{sublabel}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: c.border, true: c.brand }}
        thumbColor={c.card}
        disabled={disabled}
      />
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    intro: {
      fontSize: 14,
      fontFamily: fonts.body,
      color: c.muted,
      lineHeight: 20,
    },
    permissionHint: {
      fontSize: 13,
      fontFamily: fonts.body,
      color: c.alertFg,
      backgroundColor: c.alertSurface,
      borderColor: c.alertBorder,
      borderWidth: 1,
      borderRadius: radius.md,
      padding: 12,
      lineHeight: 18,
    },
    sectionTitle: {
      fontSize: 16,
      fontFamily: fonts.semibold,
      color: c.text,
    },
    hint: {
      fontSize: 13,
      fontFamily: fonts.body,
      color: c.muted,
    },
    channelRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingTop: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
      marginTop: 4,
    },
    channelIcon: {
      width: 34,
      height: 34,
      borderRadius: radius.md,
      backgroundColor: c.bg,
      alignItems: "center",
      justifyContent: "center",
    },
    channelText: {
      flex: 1,
    },
    channelLabel: {
      fontSize: 15,
      fontFamily: fonts.body,
      color: c.text,
    },
    channelSublabel: {
      fontSize: 12,
      fontFamily: fonts.body,
      color: c.muted,
      marginTop: 1,
    },
    timeRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: 10,
      marginTop: 6,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    label: {
      fontSize: 15,
      fontFamily: fonts.body,
      color: c.muted,
      flex: 1,
    },
    timeInput: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.sm,
      paddingHorizontal: 12,
      paddingVertical: 8,
      fontSize: 16,
      fontFamily: fonts.body,
      color: c.text,
      backgroundColor: c.card,
      minWidth: 80,
      textAlign: "center",
    },
    deleteRow: { alignItems: "center", paddingVertical: 12, marginTop: 2 },
    deleteText: { color: c.danger, fontFamily: fonts.semibold, fontSize: 15 },
    deleteBox: {
      gap: 10,
      marginTop: 8,
      padding: 12,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: c.dangerBorder,
      backgroundColor: c.dangerSurface,
    },
    deleteWarn: { fontSize: 13, color: c.dangerFg, fontFamily: fonts.body, lineHeight: 19 },
    deleteInput: {
      borderWidth: 1,
      borderColor: c.dangerBorder,
      borderRadius: radius.sm,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 16,
      color: c.text,
      backgroundColor: c.card,
      textAlign: "center",
      fontFamily: fonts.semibold,
    },
    cancelRow: { alignItems: "center", justifyContent: "center", minHeight: 44 },
    cancelText: { color: c.muted, fontFamily: fonts.medium },
  });
