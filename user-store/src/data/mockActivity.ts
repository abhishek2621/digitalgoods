/**
 * ============================================================================
 * FILE: src/data/mockActivity.ts
 * PURPOSE: Static social-proof activity ticker entries displaying recent buyer
 *          purchases, license upgrades, and downloads.
 *
 * MODIFY THIS FILE WHEN:
 * - Updating sample buyer activity items, country codes, or action labels
 *
 * DO NOT MODIFY HERE FOR:
 * - Swapping to a live activity endpoint (see getActivityFeed in src/services/catalogService.ts)
 * - Changing ticker animation or visual layout (see src/components/layout/ActivityTicker.tsx)
 * ============================================================================
 */
import type { ActivityFeedItem } from "@/types/store";

// [CONFIG]: Sample activity feed items rendered in the storefront social-proof ticker
export const MOCK_ACTIVITY_FEED: ActivityFeedItem[] = [
  {
    id: "act-1",
    buyerName: "Aarav",
    countryCode: "IN",
    actionLabel: "unlocked Commercial",
    productTitle: "Aether Cyber VRM Avatar Studio",
    timeAgo: "4m ago",
  },
  {
    id: "act-2",
    buyerName: "Elena",
    countryCode: "US",
    actionLabel: "downloaded",
    productTitle: "Obsidian 3D Glass Icon Pack",
    timeAgo: "11m ago",
  },
  {
    id: "act-3",
    buyerName: "Marcus",
    countryCode: "GB",
    actionLabel: "purchased",
    productTitle: "AI Creator Avatar Studio",
    timeAgo: "19m ago",
  },
  {
    id: "act-4",
    buyerName: "Zaid",
    countryCode: "AE",
    actionLabel: "unlocked Commercial",
    productTitle: "Kroma Editorial Storefront UI Kit",
    timeAgo: "27m ago",
  },
  {
    id: "act-5",
    buyerName: "Riya",
    countryCode: "IN",
    actionLabel: "downloaded",
    productTitle: "Studio AI Influencer Persona Kit",
    timeAgo: "34m ago",
  },
  {
    id: "act-6",
    buyerName: "Lucas",
    countryCode: "CA",
    actionLabel: "purchased",
    productTitle: "Indie Maker Launch Vault",
    timeAgo: "42m ago",
  },
];
