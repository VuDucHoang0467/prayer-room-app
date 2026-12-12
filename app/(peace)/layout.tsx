import PeaceFrame from "./frame";
import "../story/book.css";
import "./peace.css";

export const metadata = {
  title: { template: "%s · Hiệp Nguyện", default: "Góc bình an · Hiệp Nguyện" },
  description:
    "Tạm dừng trong một phút, trồng hoa biết ơn hoặc viết một tấm thiệp cho người thân.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <PeaceFrame>{children}</PeaceFrame>;
}
