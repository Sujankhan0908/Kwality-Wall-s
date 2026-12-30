import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Download,
  Search,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadCsv } from "@/lib/export";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Makes the column sortable. */
  sortValue?: ((row: T) => string | number) | undefined;
  /** Value written to CSV; falls back to sortValue. Columns with neither are left out. */
  exportValue?: ((row: T) => string | number) | undefined;
  align?: "left" | "right" | undefined;
  className?: string | undefined;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  /** Text a row is matched against; enables the search box. */
  searchText?: ((row: T) => string) | undefined;
  searchPlaceholder?: string | undefined;
  /** Controlled search, for pages that keep it in the URL. */
  query?: string | undefined;
  onQueryChange?: ((value: string) => void) | undefined;
  toolbar?: ReactNode;
  pageSize?: number | undefined;
  onRowClick?: ((row: T) => void) | undefined;
  exportName?: string | undefined;
  initialSort?: { key: string; dir: "asc" | "desc" } | undefined;
  emptyMessage?: string | undefined;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  searchText,
  searchPlaceholder = "Search",
  query,
  onQueryChange,
  toolbar,
  pageSize = 10,
  onRowClick,
  exportName,
  initialSort,
  emptyMessage = "No records match your filters.",
}: DataTableProps<T>) {
  const [localQuery, setLocalQuery] = useState("");
  const [sort, setSort] = useState(initialSort ?? null);
  const [page, setPage] = useState(0);

  const activeQuery = query ?? localQuery;
  const setQuery = (value: string) => {
    setPage(0);
    if (onQueryChange) onQueryChange(value);
    else setLocalQuery(value);
  };

  const rows = useMemo(() => {
    const needle = activeQuery.trim().toLowerCase();
    let result =
      needle && searchText
        ? data.filter((row) => searchText(row).toLowerCase().includes(needle))
        : data;
    const column = sort ? columns.find((c) => c.key === sort.key) : undefined;
    const getValue = column?.sortValue;
    if (sort && getValue) {
      const direction = sort.dir === "asc" ? 1 : -1;
      result = [...result].sort((a, b) => {
        const left = getValue(a);
        const right = getValue(b);
        if (typeof left === "number" && typeof right === "number")
          return (left - right) * direction;
        return String(left).localeCompare(String(right)) * direction;
      });
    }
    return result;
  }, [data, columns, activeQuery, searchText, sort]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const visible = rows.slice(current * pageSize, current * pageSize + pageSize);

  const toggleSort = (key: string) => {
    setPage(0);
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: "desc" };
      if (prev.dir === "desc") return { key, dir: "asc" };
      return null;
    });
  };

  const exportRows = () => {
    if (!exportName) return;
    const exportable = columns.filter((c) => c.exportValue ?? c.sortValue);
    downloadCsv(
      exportName,
      exportable.map((c) => c.header),
      rows.map((row) => exportable.map((c) => (c.exportValue ?? c.sortValue)?.(row) ?? "")),
    );
  };

  const hasToolbar = Boolean(searchText || toolbar || exportName);

  return (
    <div className="min-w-0">
      {hasToolbar ? (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {searchText ? (
            <div className="relative w-full sm:w-56 md:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={activeQuery}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-9 bg-card pl-9"
              />
            </div>
          ) : null}
          {toolbar}
          {exportName ? (
            <Button variant="outline" size="sm" className="ml-auto h-9" onClick={exportRows}>
              <Download aria-hidden="true" />
              Export CSV
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="w-full overflow-x-auto rounded-lg border [scrollbar-width:thin]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/60">
              {columns.map((column) => {
                const sorted = sort?.key === column.key ? sort.dir : null;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={
                      sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"
                    }
                    className={cn(
                      "h-9 whitespace-nowrap px-3 text-xs font-semibold text-muted-foreground",
                      column.align === "right" ? "text-right" : "text-left",
                    )}
                  >
                    {column.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column.key)}
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                          sorted && "text-foreground",
                        )}
                      >
                        {column.header}
                        {sorted === "asc" ? (
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                        ) : sorted === "desc" ? (
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronsUpDown className="size-3.5 opacity-50" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-sm text-muted-foreground"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              visible.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "border-b last:border-b-0 transition-colors hover:bg-muted/40",
                    onRowClick && "cursor-pointer",
                  )}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        "px-3 py-2 align-middle",
                        column.align === "right" && "text-right tabular-nums",
                        column.className,
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {rows.length > pageSize ? (
        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            {current * pageSize + 1}–{Math.min(rows.length, (current + 1) * pageSize)} of{" "}
            {rows.length}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span className="px-2 tabular-nums">
              Page {current + 1} of {pageCount}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={current >= pageCount - 1}
              onClick={() => setPage(current + 1)}
              aria-label="Next page"
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
