import {
  getSalesReport,
  getInventoryReport,
  getLayawaysReport,
  getCreditsReport,
} from "./actions";
import { ReportsClient } from "./reports-client";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const [sales, inventory, layaways, credits] = await Promise.all([
    getSalesReport("today"),
    getInventoryReport(),
    getLayawaysReport("today"),
    getCreditsReport("today"),
  ]);

  return (
    <ReportsClient
      initialSales={sales}
      initialInventory={inventory}
      initialLayaways={layaways}
      initialCredits={credits}
    />
  );
}
