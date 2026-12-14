import type { Metadata } from "next";
import { Hotspot3DDashboard } from "@/components/Hotspot3DDashboard";

export const metadata: Metadata = {
  title: "3D Hotspot Mapping | FloodSafe HCMC",
  description:
    "Interactive 3D MapLibre extrusion explorer of chronic Ho Chi Minh City flood corridors across rainfall, tide, and seasonal extremes.",
};

export default function HotspotsPage() {
  return <Hotspot3DDashboard />;
}
