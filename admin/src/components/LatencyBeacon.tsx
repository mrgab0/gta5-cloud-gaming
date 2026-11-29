"use client";

import { useEffect, useState } from "react";
import { Wifi, SignalHigh, SignalMedium, SignalLow } from "lucide-react";

export interface RegionLatency {
  id: string;
  name: string;
  ping: number | null;
  status: "fast" | "medium" | "slow" | "testing";
}

const REGION_BEACONS = [
  { id: "us-east-1", name: "Miami / US East", testUrl: "https://gta5-cloud-gaming-gabriel-cavaneris-projects.vercel.app/api/admin/stats" },
  { id: "us-central-1", name: "Dallas / US Central", testUrl: "https://gta5-cloud-gaming-gabriel-cavaneris-projects.vercel.app/api/admin/stats" },
  { id: "sa-east-1", name: "São Paulo / Brasil", testUrl: "https://gta5-cloud-gaming-gabriel-cavaneris-projects.vercel.app/api/admin/stats" },
];

export function useLatencyBeacon() {
  const [regions, setRegions] = useState<RegionLatency[]>(
    REGION_BEACONS.map((r) => ({ id: r.id, name: r.name, ping: null, status: "testing" }))
  );
  const [bestRegion, setBestRegion] = useState<string>("us-east-1");

  useEffect(() => {
    let isMounted = true;

    async function measurePings() {
      const results: RegionLatency[] = [];

      for (const beacon of REGION_BEACONS) {
        try {
          const start = performance.now();
          await fetch(beacon.testUrl, { method: "HEAD", cache: "no-store", mode: "no-cors" });
          const latency = Math.round(performance.now() - start);

          let status: RegionLatency["status"] = "fast";
          if (latency > 120) status = "slow";
          else if (latency > 70) status = "medium";

          results.push({ id: beacon.id, name: beacon.name, ping: latency, status });
        } catch {
          results.push({ id: beacon.id, name: beacon.name, ping: 999, status: "slow" });
        }
      }

      if (isMounted) {
        setRegions(results);
        const fastest = results.slice().sort((a, b) => (a.ping || 999) - (b.ping || 999))[0];
        if (fastest) setBestRegion(fastest.id);
      }
    }

    measurePings();
    const interval = setInterval(measurePings, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return { regions, bestRegion };
}

export function LatencyBadge({ ping, status }: { ping: number | null; status: string }) {
  if (ping === null) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-gray-400 font-mono">
        <Wifi className="w-3.5 h-3.5 animate-pulse text-yellow-500" />
        Midiendo...
      </span>
    );
  }

  const icon =
    status === "fast" ? (
      <SignalHigh className="w-3.5 h-3.5 text-green-400" />
    ) : status === "medium" ? (
      <SignalMedium className="w-3.5 h-3.5 text-yellow-400" />
    ) : (
      <SignalLow className="w-3.5 h-3.5 text-red-400" />
    );

  const color =
    status === "fast"
      ? "text-green-400 bg-green-500/10 border-green-500/30"
      : status === "medium"
      ? "text-yellow-400 bg-yellow-500/10 border-yellow-500/30"
      : "text-red-400 bg-red-500/10 border-red-500/30";

  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-mono font-medium border ${color}`}>
      {icon}
      {ping} ms
    </span>
  );
}
