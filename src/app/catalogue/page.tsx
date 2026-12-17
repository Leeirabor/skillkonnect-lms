import { Catalogue } from "@/components/catalogue";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Courses" };

export default function Page() {
  return (
    <div className="wrap py-8">
      <Catalogue />
    </div>
  );
}
