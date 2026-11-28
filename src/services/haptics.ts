import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { IS_NATIVE } from '../config.ts';
import { save } from './save.ts';

const ok = () => IS_NATIVE && save.haptics;
export const haptic = {
  light: () => ok() && void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {}),
  medium: () => ok() && void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {}),
  success: () => ok() && void Haptics.notification({ type: NotificationType.Success }).catch(() => {}),
  error: () => ok() && void Haptics.notification({ type: NotificationType.Error }).catch(() => {}),
};
