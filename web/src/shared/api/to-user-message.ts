import { ApiError } from "./api-client"

export const USER_ERROR_MESSAGES = {
  badRequest: "입력값을 다시 확인해 주세요",
  notFound: "대상을 찾을 수 없어요",
  conflict: "이미 처리 중인 요청이에요",
  badGateway: "페이지를 불러오지 못했어요. 주소를 확인해 주세요",
  server: "서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요",
  network: "앱 서버에 연결할 수 없어요. 서버가 켜져 있는지 확인해 주세요",
  unknown: "요청을 처리하지 못했어요",
} as const

export function toUserMessage(
  error: unknown,
  fallback: string = USER_ERROR_MESSAGES.unknown
): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return USER_ERROR_MESSAGES.badRequest
      case 404:
        return USER_ERROR_MESSAGES.notFound
      case 409:
        return USER_ERROR_MESSAGES.conflict
      case 502:
        return USER_ERROR_MESSAGES.badGateway
    }
    if (error.status >= 500) return USER_ERROR_MESSAGES.server
    return fallback
  }
  if (error instanceof TypeError) return USER_ERROR_MESSAGES.network
  return fallback
}
