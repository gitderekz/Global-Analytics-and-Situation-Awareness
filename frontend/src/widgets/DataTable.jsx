import { useMemo, useState } from 'react';
import styles from './DataTable.module.css';

export default function DataTable({ columns = [], data = [], onRowClick, searchable = true }) {
  const [search, setSearch] = useState('');

  const liveRows = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return [];
    const query = search.trim().toLowerCase();
    if (!query) return data;
    return data.filter((row) => columns.some((column) => {
      const value = column.render ? column.render(row) : row[column.key];
      if (value && typeof value !== 'string' && typeof value !== 'number') return false;
      return String(value ?? '').toLowerCase().includes(query);
    }));
  }, [data, columns, search]);

  const rows = liveRows.length > 0 ? liveRows : (!search && Array.isArray(data) && data.length === 0
    ? new Array(4).fill(null).map((_, idx) => (
      columns.reduce((row, col) => ({
        ...row,
        [col.key]: idx === 0 && col.key === columns[0]?.key ? `Sample ${idx + 1}` : '—',
      }), { id: `placeholder-${idx}` })
    ))
    : []);

  const isPlaceholder = !Array.isArray(data) || data.length === 0;

  return (
    <div className={styles.tableWrap}>
      {searchable && (
        <div className={styles.searchWrap}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className={styles.searchInput}
          />
        </div>
      )}
      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={row.id != null ? `row-${row.id}-${i}` : `placeholder-row-${i}`}
                onClick={() => onRowClick?.(row)}
                className={`${onRowClick ? styles.clickable : ''} ${isPlaceholder ? styles.placeholderRow : ''}`}
              >
                {columns.map((col, columnIndex) => (
                  <td key={`row-${i}-col-${columnIndex}-${col.key}`}>{col.render ? col.render(row) : String(row[col.key] ?? '')}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {isPlaceholder && <div className={styles.placeholderNote}>No live records available yet — sample data shown.</div>}
      </div>
    </div>
  );
}
