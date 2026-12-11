import type { Metadata } from "next";
import { ServiceCatalogueView } from "@/features/service-catalogue/service-catalogue";

export const metadata: Metadata = { title: "Service catalogue" };

export default function Page() {
  return <ServiceCatalogueView />;
}
