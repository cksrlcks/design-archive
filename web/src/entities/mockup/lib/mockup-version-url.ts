/** 시안 HTML 주소. pick: 영역 고르기 스크립트 포함, download: 파일로 받기 */
export function mockupVersionUrl(
  id: number,
  version: number,
  opts: { pick?: boolean; download?: boolean } = {}
) {
  const query = opts.pick ? "?pick=1" : opts.download ? "?download=1" : ""
  return `/api/mockups/${id}/versions/${version}${query}`
}
