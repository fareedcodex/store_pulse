"use client";

import { useReportWebVitals } from "next/web-vitals";

const CLIENT_SAMPLE_RATE = 0.1;
const REPORTED_METRICS = new Set(["TTFB", "FCP", "LCP", "INP", "CLS"]);

type RouteGroup = "storefront" | "dashboard" | "marketing" | "other";

function getRouteGroup(): RouteGroup {
  const path = window.location.pathname;
  if (path.startsWith("/dashboard")) return "dashboard";
  if (path.startsWith("/store/") || document.querySelector("[data-booster-store-id]")) {
    return "storefront";
  }
  if (path === "/" || path.startsWith("/login") || path.startsWith("/sign-")) {
    return "marketing";
  }
  return "other";
}

function reportWebVital(metric: Parameters<typeof useReportWebVitals>[0] extends
  (metric: infer Metric) => void ? Metric : never) {
  if (!REPORTED_METRICS.has(metric.name) || Math.random() >= CLIENT_SAMPLE_RATE) return;

  const storeId =
    document.querySelector<HTMLElement>("[data-booster-store-id]")?.dataset.boosterStoreId ??
    "platform";
  const payload = JSON.stringify({
    name: metric.name,
    rating: metric.rating,
    route: getRouteGroup(),
    storeId,
    value: metric.value,
  });
  const body = new Blob([payload], { type: "application/json" });

  if (!navigator.sendBeacon("/api/booster/metrics", body)) {
    void fetch("/api/booster/metrics", {
      method: "POST",
      body,
      keepalive: true,
    });
  }
}

export function WebVitals() {
  useReportWebVitals(reportWebVital);
  return null;
}
