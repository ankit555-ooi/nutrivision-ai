import { IndianGroceryScanner } from "@/components/indian-grocery-scanner";

export const metadata = {
  title: "Indian Grocery & Packet Scanner | NutriVision",
  description:
    "Scan barcodes or FSSAI nutrition labels, calculate price per serving, compare packaged snacks per equal weight, and confirm nutrition data.",
};

export default function GroceryScannerPage() {
  return <IndianGroceryScanner />;
}
