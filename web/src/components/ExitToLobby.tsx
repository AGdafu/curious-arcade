import Link from "next/link";

/**
 * 统一的「返回大厅」按钮。
 * next/link 在生产环境（basePath=/arcade）会自动给 href 加前缀，
 * 所以这里写 "/" 即可：dev 根路径、prod = /arcade 都正确。
 */
export default function ExitToLobby({
  label = "返回大厅",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="返回大厅"
      className={
        "inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white shadow-sm backdrop-blur transition-colors hover:bg-white/20 hover:border-white/30 active:scale-95 " +
        className
      }
    >
      <span aria-hidden className="text-base leading-none">←</span>
      {label}
    </Link>
  );
}
