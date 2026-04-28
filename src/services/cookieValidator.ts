import { requestUrl } from "obsidian";
import { WEREAD_API, WEREAD_DEFAULT_UA, API_ENDPOINTS } from "../constants";
import { normalizeCookie } from "../utils/cookieHelper";

export interface CookieValidationResult {
  valid: boolean;
  userName?: string;
  expireAt?: Date;
  expireHoursLeft?: number;
  error?: string;
  normalizedCookie?: string;
}

export async function validateCookie(rawCookie: string): Promise<CookieValidationResult> {
  const cookie = normalizeCookie(rawCookie);

  if (!cookie || cookie.trim().length === 0) {
    return { valid: false, error: "Cookie 为空" };
  }

  try {
    const response = await requestUrl({
      url: `${WEREAD_API}${API_ENDPOINTS.userNotebooks}`,
      method: "GET",
      headers: {
        Cookie: cookie,
        "User-Agent": WEREAD_DEFAULT_UA,
      },
    });

    const body = response.json as Record<string, unknown>;

    if (response.status === 200) {
      if (body?.errcode === -2012) {
        return { valid: false, error: "Cookie 已过期，请重新登录微信读书并复制新的 Cookie" };
      }

      if (body?.errcode && body.errcode !== 0) {
        return {
          valid: false,
          error: `Cookie 验证失败 (errcode: ${body.errcode})，请重新登录`,
        };
      }

      const userName =
        (body?.user as { name?: string } | undefined)?.name ??
        (body?.userName as string | undefined);
      const books = body?.books ?? body?.notebooks;

      if (!userName && (!books || !Array.isArray(books) || books.length === 0)) {
        return { valid: false, error: "Cookie 无效，返回数据异常" };
      }

      return {
        valid: true,
        userName: userName ?? "未知用户",
        normalizedCookie: cookie,
      };
    }

    if (response.status === 401 || response.status === 403) {
      return {
        valid: false,
        error: "Cookie 无效或已过期，请重新登录微信读书并复制新的 Cookie",
      };
    }

    return {
      valid: false,
      error: `验证请求失败 (HTTP ${response.status})`,
    };
  } catch (e) {
    return {
      valid: false,
      error: `网络请求失败: ${e instanceof Error ? e.message : String(e)}`,
    };
  }
}
