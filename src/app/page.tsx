import { ForecastDashboard } from "@/components/ForecastDashboard";

export default function HomePage() {
  return (
    <div className="flex-1 flex flex-col">
      <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-5 pt-4 pb-3">
        <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
          AI Flood Forecast
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-3xl">
          12-hour hyperlocal flood depth predictions across 10 Ho Chi Minh City corridors, combining rainfall intensity, Saigon River tide levels, and storm drainage capacity.
        </p>
      </div>

      <ForecastDashboard />
    </div>
  );
}
