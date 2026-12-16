// Shop pictures of the 1.2.0 cosmetic themes (screens of the game in each theme, like src/ui/shop/*.jpg).
import type { KzThemeId } from '../../game/kz/palettes.ts';
import vip from '../shop/vip.jpg';
import istanbul from '../shop/istanbul.jpg';
import paris from '../shop/paris.jpg';
import amsterdam from '../shop/amsterdam.jpg';
import cappadocia from '../shop/cappadocia.jpg';

export const KZ_SHOP_ART: Record<KzThemeId, string> = { vip, istanbul, paris, amsterdam, cappadocia };
