// 反代子路径部署用:NEXT_PUBLIC_BASE_PATH 在构建时注入(prod = "/arcade"),
// 给原生 <img src> / 静态资源手动前缀 —— next/link 会自动带 basePath,但裸 src 不会
// (见 node_modules/next/dist/docs 的 basePath 文档「Images」一节)。
// NEXT_PUBLIC_ 变量构建时内联进客户端包,可在 client 组件直接读。
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function asset(path: string): string {
  return `${BASE_PATH}${path}`;
}
