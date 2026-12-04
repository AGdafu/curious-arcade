import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH;

const nextConfig: NextConfig = {
  // 反代子路径部署:prod 用 `NEXT_PUBLIC_BASE_PATH=/arcade npm run build` 构建,
  // nginx 把 foodie 的 /arcade 反代到本进程(:3002)。dev 不设此变量 → 仍在根路径跑。
  // basePath 在构建时内联进客户端包,改它必须重新 build(见 Next basePath 文档)。
  ...(basePath ? { basePath } : {}),
  // 好奇尖塔：独立 HTML/CSS/JS 游戏，跑在 localhost:4001
  async rewrites() {
    return [
      { source: "/spire", destination: "http://localhost:4001/" },
      { source: "/spire/:path*", destination: "http://localhost:4001/:path*" },
    ];
  },
};

export default nextConfig;
