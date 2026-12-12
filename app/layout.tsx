import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/lora/500.css";
import "@fontsource/lora/500-italic.css";
import "./globals.css";
import "./ritual.css";
import "./foyer.css";
import "./sky/sky.css";
import { MusicProvider } from "./music";
export const metadata = {
  title: "Hiệp Nguyện – Cùng nhau cầu nguyện",
  description:
    "Tạo phòng riêng, mời bạn bè và cùng thắp nến cầu nguyện mỗi ngày.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <MusicProvider>{children}</MusicProvider>
      </body>
    </html>
  );
}
