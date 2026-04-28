/**
 * 确保 cookie 中同时包含 skey 和 wr_skey。
 * 微信读书 API 要求 skey 字段，但不同浏览器/登录方式只生成了 wr_skey。
 * 如果只存在其中一个，自动用它的值补上另一个。
 */
export function normalizeCookie(cookie: string): string {
  const parts = cookie.split(";").map((p) => p.trim()).filter(Boolean);

  const skey = parts.find((p) => p.startsWith("skey="));
  const wrSkey = parts.find((p) => p.startsWith("wr_skey="));

  const hasSkey = !!skey;
  const hasWrSkey = !!wrSkey;

  if (hasSkey && hasWrSkey) return cookie;
  if (!hasSkey && !hasWrSkey) return cookie;

  if (hasSkey && !hasWrSkey) {
    const val = skey!.replace("skey=", "");
    parts.push(`wr_skey=${val}`);
  } else if (hasWrSkey && !hasSkey) {
    const val = wrSkey!.replace("wr_skey=", "");
    parts.push(`skey=${val}`);
  }

  return parts.join("; ");
}
