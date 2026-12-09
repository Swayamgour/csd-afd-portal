import React from 'react';
import {
  SearchX
} from 'lucide-react';
import Pagination from './Pagination.jsx';
import Loader from './Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyTitle,
  emptyText,
  pagination, // { page, totalPages, pages, totalItems, total, onPageChange, pageSize, onPageSizeChange }
  onRowClick,
  className = ''
}) {
  const { t, isHindi } = useTranslation();
  const resolvedEmptyTitle = emptyTitle || (isHindi ? 'कोई अभिलेख नहीं मिला' : 'No records found');
  const resolvedEmptyText = emptyText || (isHindi ? 'मापदंड से मेल खाने वाला कोई विवरण उपलब्ध नहीं है।' : 'There are no items to display matching the criteria.');
  const currentPage = Number(pagination?.page) || 1;
  const pageSize = Number(pagination?.pageSize) || 15;
  const totalItems = Number(pagination?.totalItems ?? pagination?.total ?? data.length) || 0;
  const totalPages =
    Number(pagination?.totalPages || pagination?.pages) ||
    (totalItems > 0 ? Math.ceil(totalItems / pageSize) : 1);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className={`data-table-container ${className}`}>
      <div className="data-table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} className={col.className || ''} width={col.width || undefined}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="table-state-cell">
                  <Loader label={isHindi ? 'अभिलेख लोड हो रहे हैं' : 'Loading records'} />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="table-state-cell">
                  <div className="table-empty">
                    <SearchX size={32} className="text-muted" aria-hidden="true" />
                    <h4>{resolvedEmptyTitle}</h4>
                    <p className="muted small">{resolvedEmptyText}</p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, rIdx) => (
                <tr
                  key={row.id || row._id || rIdx}
                  onClick={() => onRowClick?.(row)}
                  className={onRowClick ? 'clickable-row' : ''}
                >
                  {columns.map((col, cIdx) => (
                    <td key={col.accessor || col.id || col.header || cIdx} className={col.className || ''}>
                      {col.render ? col.render(row, rIdx) : row[col.accessor]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="table-pagination-footer between">
          <div className="flex items-center gap-3">
            <span className="small muted">
              {isHindi ? (
                <>कुल <b>{totalItems}</b> में से <b>{startItem}</b>–<b>{endItem}</b> दर्शाया जा रहा है{totalPages > 1 && <> (पृष्ठ <b>{currentPage}</b> / <b>{totalPages}</b>)</>}</>
              ) : (
                <>Showing <b>{startItem}</b>–<b>{endItem}</b> of <b>{totalItems}</b> records{totalPages > 1 && <> (Page <b>{currentPage}</b> of <b>{totalPages}</b>)</>}</>
              )}
            </span>
            {pagination.onPageSizeChange && (
              <div className="per-page small muted">
                <span>{isHindi ? 'प्रति पृष्ठ:' : 'Per page:'}</span>
                <select
                  className="form-control"
                  value={pageSize}
                  onChange={(e) => pagination.onPageSizeChange(Number(e.target.value))}
                >
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            )}
          </div>
          {totalPages > 1 ? (
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onPageChange={pagination.onPageChange}
            />
          ) : (
            <span className="page-count-chip">
              Page 1 of 1
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default DataTable;
