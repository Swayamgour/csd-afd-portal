import React from 'react';
import { Filter, RefreshCw, LayoutGrid, List } from 'lucide-react';
import SearchInput from './SearchInput.jsx';
import Loader from './Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export function CatalogToolbar({
  search,
  onSearchChange,
  searchPlaceholder,
  category,
  onCategoryChange,
  categories = [],
  allLabel,
  showCategoryCode = false,
  onRefresh,
  refreshing = false,
  view,
  onViewChange,
  getCategoryValue = (c) => c._id || c.code,
  filterIcon: FilterIcon = Filter
}) {
  const { isHindi } = useTranslation();
  const resolvedPlaceholder = searchPlaceholder || (isHindi ? 'मॉडल, ब्रांड या SKU से खोजें...' : 'Search by model, brand, or SKU...');
  const resolvedAllLabel = allLabel || (isHindi ? 'सभी श्रेणियां' : 'All Categories');
  return (
    <div className="catalog-toolbar">
      <SearchInput
        className="catalog-toolbar-search"
        value={search}
        onChange={onSearchChange}
        placeholder={resolvedPlaceholder}
      />

      <div className="catalog-toolbar-filters">
        <label className="catalog-select">
          <FilterIcon size={16} className="catalog-select-icon" aria-hidden="true" />
          <select
            className="form-control"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label={isHindi ? 'श्रेणी द्वारा फ़िल्टर करें' : 'Filter by category'}
          >
            <option value="">{resolvedAllLabel}</option>
            {categories.map((c) => (
              <option key={c._id || c.code} value={getCategoryValue(c)}>
                {c.name}
                {showCategoryCode && c.code ? ` (${c.code})` : ''}
              </option>
            ))}
          </select>
        </label>

        {onRefresh && (
          <button
            type="button"
            className="btn out icon-only"
            onClick={onRefresh}
            title={isHindi ? 'कैटलॉग रीफ्रेश करें' : 'Refresh catalogue'}
            aria-label={isHindi ? 'कैटलॉग रीफ्रेश करें' : 'Refresh catalogue'}
            disabled={refreshing}
          >
            {refreshing ? <Loader variant="inline" size="sm" /> : <RefreshCw size={16} />}
          </button>
        )}

        {onViewChange && (
          <div className="catalog-view-toggle" role="group" aria-label={isHindi ? 'कैटलॉग दृश्य' : 'Catalogue view'}>
            <button
              type="button"
              className={view === 'table' ? 'active' : ''}
              onClick={() => onViewChange('table')}
              aria-pressed={view === 'table'}
              title={isHindi ? 'तालिका दृश्य' : 'Table view'}
            >
              <List size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={view === 'grid' ? 'active' : ''}
              onClick={() => onViewChange('grid')}
              aria-pressed={view === 'grid'}
              title={isHindi ? 'कार्ड दृश्य' : 'Card view'}
            >
              <LayoutGrid size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default CatalogToolbar;
