/** 从 catch 的未知错误中提取可读消息；不是 Error 实例时返回兜底文案 */
export function errMsg(e: unknown, fallback: string): string {
  return e instanceof Error ? e.message : fallback;
}
