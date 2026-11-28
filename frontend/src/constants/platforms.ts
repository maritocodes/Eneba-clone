import steamIcon from "../assets/platforms/steam.png";
import playstationIcon from "../assets/platforms/psn.png";
import xboxIcon from "../assets/platforms/xbox.png";
import nintendoIcon from "../assets/platforms/nintendo.png";
import rockstarIcon from "../assets/platforms/rockstar.png";
import eaIcon from "../assets/platforms/ea.png";

export type Platform =
  | "Steam"
  | "PlayStation"
  | "Xbox"
  | "Nintendo"
  | "Rockstar"
  | "EA App";

interface PlatformMeta {
  label: string;
  icon: string;
}

export const PLATFORM_META: Record<Platform, PlatformMeta> = {
  Steam: { label: "Steam", icon: steamIcon },
  PlayStation: { label: "PlayStation", icon: playstationIcon },
  Xbox: { label: "Xbox", icon: xboxIcon },
  Nintendo: { label: "Nintendo", icon: nintendoIcon },
  Rockstar: { label: "Rockstar", icon: rockstarIcon },
  "EA App": { label: "EA App", icon: eaIcon },
};