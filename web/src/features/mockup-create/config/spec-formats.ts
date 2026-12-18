/** 화면정의서로 받는 형식: 서버가 Claude 의 Read 도구로 여는 것만 */
export const SPEC_EXTS = ["pdf", "png", "jpg", "jpeg", "webp", "md", "txt"]
export const SPEC_ACCEPT = SPEC_EXTS.map((e) => `.${e}`).join(",")
export const SPEC_MAX_BYTES = 20 * 1024 * 1024
