import React from 'react';
import { RotateCcw } from 'lucide-react';
import { CATEGORIES } from '../../data/categories';
import { VENDORS } from '../../data/vendors';
import { VendorShop } from '../../types/marketplace';
import { ProductSortOption, StockFilterOption } from '../../utils/productFiltering';

interface ProductFiltersPanelProps {
  vendors?: VendorShop[];
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  selectedVendor: string;
  onVendorChange: (value: string) => void;
  minPrice: string;
  onMinPriceChange: (value: string) => void;
  maxPrice: string;
  onMaxPriceChange: (value: string) => void;
  minRating: number;
  onMinRatingChange: (value: number) => void;
  stockStatus: StockFilterOption;
  onStockStatusChange: (value: StockFilterOption) => void;
  sortBy: ProductSortOption;
  onSortByChange: (value: ProductSortOption) => void;
  onReset: () => void;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.55rem 0.75rem',
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--lm-slate-300)',
  backgroundColor: 'var(--lm-white)',
  fontSize: '0.88rem',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.75rem',
  fontWeight: 700,
  color: 'var(--lm-slate-600)',
  marginBottom: '0.3rem',
  textTransform: 'uppercase',
  letterSpacing: '0.03em',
};

export const ProductFiltersPanel: React.FC<ProductFiltersPanelProps> = ({
  vendors = VENDORS,
  selectedCategory,
  onCategoryChange,
  selectedVendor,
  onVendorChange,
  minPrice,
  onMinPriceChange,
  maxPrice,
  onMaxPriceChange,
  minRating,
  onMinRatingChange,
  stockStatus,
  onStockStatusChange,
  sortBy,
  onSortByChange,
  onReset,
}) => {
  return (
    <div
      style={{
        backgroundColor: 'var(--lm-white)',
        border: '1px solid var(--lm-slate-200)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.1rem',
        marginBottom: '1.75rem',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
          gap: '0.85rem',
          alignItems: 'end',
        }}
      >
        <div>
          <label htmlFor="filter-category" style={labelStyle}>Category</label>
          <select
            id="filter-category"
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            style={inputStyle}
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-vendor" style={labelStyle}>Vendor / Shop</label>
          <select
            id="filter-vendor"
            value={selectedVendor}
            onChange={(e) => onVendorChange(e.target.value)}
            style={inputStyle}
          >
            <option value="all">All {vendors.length} Shops</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-min-price" style={labelStyle}>Min Price (₹)</label>
          <input
            id="filter-min-price"
            type="number"
            min={0}
            placeholder="0"
            value={minPrice}
            onChange={(e) => onMinPriceChange(e.target.value)}
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="filter-max-price" style={labelStyle}>Max Price (₹)</label>
          <input
            id="filter-max-price"
            type="number"
            min={0}
            placeholder="5000"
            value={maxPrice}
            onChange={(e) => onMaxPriceChange(e.target.value)}
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="filter-rating" style={labelStyle}>Customer Rating</label>
          <select
            id="filter-rating"
            value={minRating}
            onChange={(e) => onMinRatingChange(Number(e.target.value))}
            style={inputStyle}
          >
            <option value={0}>Any Rating</option>
            <option value={4.8}>4.8 ★ &amp; above</option>
            <option value={4.5}>4.5 ★ &amp; above</option>
            <option value={4.0}>4.0 ★ &amp; above</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-stock" style={labelStyle}>Availability</label>
          <select
            id="filter-stock"
            value={stockStatus}
            onChange={(e) => onStockStatusChange(e.target.value as StockFilterOption)}
            style={inputStyle}
          >
            <option value="all">All Items</option>
            <option value="in_stock">In Stock Only</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-sort" style={labelStyle}>Sort By</label>
          <select
            id="filter-sort"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as ProductSortOption)}
            style={inputStyle}
          >
            <option value="popularity">Popularity</option>
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>

        <div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onReset}
            style={{ width: '100%', height: '38px' }}
          >
            <RotateCcw size={14} />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>
    </div>
  );
};
