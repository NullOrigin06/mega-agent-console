import * as Dialog from "@radix-ui/react-dialog";
import { useTheme } from "../../theme/useTheme";
import { ThemeSelector, MotionPreference } from "../ui";
import { useAmbientBus } from "../ambient/useAmbientBus";
import { useSoundEnabled } from "../ambient/useSoundCues";
import { soundKit } from "../ambient/soundKit";
import "../../styles/app/preferences.css";
export function PreferencesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { theme } = useTheme(); const { motionPref } = useAmbientBus(); const soundOn = useSoundEnabled();
  return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal>
    <div className="mega-app" data-theme={theme} data-motion={motionPref}>
      <Dialog.Overlay className="app-preferences-overlay"/>
      <Dialog.Content className="app-preferences" onCloseAutoFocus={e => { e.preventDefault(); document.querySelector<HTMLButtonElement>(".app-account-trigger")?.focus(); }}>
        <div className="app-preferences-caption">WORKSPACE / PREFERENCES</div>
        <Dialog.Title>Make yourself at home.</Dialog.Title>
        <Dialog.Description>Appearance, motion and sound for your engineering workspace.</Dialog.Description>
        <ThemeSelector/><MotionPreference/>
        <fieldset className="app-sound" role="radiogroup" aria-label="Sound"><legend>Sound</legend>
          <label><input type="radio" name="app-sound" checked={!soundOn} onChange={() => soundKit.setEnabled(false)}/>Off</label>
          <label><input type="radio" name="app-sound" checked={soundOn} onChange={() => soundKit.setEnabled(true)}/>On</label>
          <p>Sound pauses with motion.</p>
        </fieldset>
        <Dialog.Close className="app-shell-button">Done</Dialog.Close>
      </Dialog.Content>
    </div>
  </Dialog.Portal></Dialog.Root>;
}
