import { RiPaletteLine } from "@remixicon/react"

import { COMPONENT_LABELS, COMPONENT_TYPES } from "@common/component-types"

import { STATUS_LABELS, type ItemStatus } from "@/entities/item"
import { cx } from "@/shared/lib/cx"
import { SearchField } from "@/shared/ui/base/search-field/search-field"
import { Select, SelectItem } from "@/shared/ui/base/select/select"

import { useItemFilters } from "../model/use-item-filters"

const ALL = "all"
const STATUSES = Object.keys(STATUS_LABELS) as ItemStatus[]

type Props = { className?: string }

export function ItemFilterBar({ className }: Props) {
  const { filters, setFilters } = useItemFilters()
  return (
    <div className={cx("flex flex-wrap items-end gap-3", className)}>
      <SearchField
        aria-label="검색"
        placeholder="요약·태그·메모 검색"
        clearLabel="지우기"
        className="w-full sm:w-64"
        defaultValue={filters.q ?? ""}
        onChange={(v) => void setFilters({ q: v || null })}
      />
      <SearchField
        aria-label="색 검색"
        placeholder="#2F4A6D"
        icon={RiPaletteLine}
        clearLabel="지우기"
        className="w-full sm:w-40"
        defaultValue={filters.color ?? ""}
        onChange={(v) => void setFilters({ color: v || null })}
      />
      <Select
        aria-label="컴포넌트 종류"
        className="min-w-0 flex-1 sm:w-44 sm:flex-none"
        selectedKey={filters.component ?? ALL}
        onSelectionChange={(k) =>
          void setFilters({
            component: k === ALL ? null : (k as (typeof COMPONENT_TYPES)[number]),
          })
        }
      >
        <SelectItem id={ALL}>모든 종류</SelectItem>
        {COMPONENT_TYPES.map((t) => (
          <SelectItem key={t} id={t}>
            {COMPONENT_LABELS[t]}
          </SelectItem>
        ))}
      </Select>
      <Select
        aria-label="상태"
        className="min-w-0 flex-1 sm:w-32 sm:flex-none"
        selectedKey={filters.status ?? ALL}
        onSelectionChange={(k) =>
          void setFilters({ status: k === ALL ? null : (k as ItemStatus) })
        }
      >
        <SelectItem id={ALL}>모든 상태</SelectItem>
        {STATUSES.map((s) => (
          <SelectItem key={s} id={s}>
            {STATUS_LABELS[s]}
          </SelectItem>
        ))}
      </Select>
    </div>
  )
}
