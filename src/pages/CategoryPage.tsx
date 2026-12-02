import React from 'react';
import { useParams } from 'react-router-dom';
import { CATEGORIES } from '../data/categories';
import { useCatalog } from '../hooks/useCatalog';
import { VendorCard } from '../components/marketplace/VendorCard';
import { ProductCard } from '../components/marketplace/ProductCard';
import { EmptyState } from '../components/common/EmptyState';

export const CategoryPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { vendors, products } = useCatalog();
  const category = CATEGORIES.find((c) => c.slug === slug);

  if (!category) {
    return (
      <div className="container section">
        <EmptyState
          title="Category Not Found"
          description="The requested category does not exist."
          actionLabel="Browse All Products"
          actionTo="/products"
        />
      </div>
    );
  }

  const categoryVendors = vendors.filter((v) => v.categorySlug === category.slug);
  const categoryProducts = products.filter((p) => p.categorySlug === category.slug);

  return (
    <div className="container section">
      <div
        style={{
          backgroundColor: category.accentBg,
          border: '1px solid var(--lm-slate-200)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          marginBottom: '2.25rem',
        }}
      >
        <span className="badge badge-blue">Category Department</span>
        <h1 className="section-title" style={{ marginTop: '0.5rem' }}>
          {category.name}
        </h1>
        <p style={{ color: 'var(--lm-slate-600)', marginTop: '0.4rem', maxWidth: '64ch' }}>
          {category.description}
        </p>
      </div>

      {categoryVendors.length > 0 && (
        <section style={{ marginBottom: '2.75rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>
            Local Shops in {category.name} ({categoryVendors.length})
          </h2>
          <div className="grid-vendors">
            {categoryVendors.map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>
          Products in {category.name} ({categoryProducts.length})
        </h2>
        {categoryProducts.length === 0 ? (
          <EmptyState
            title="No products in this category yet"
            description="Check back soon as new local vendors join."
            actionLabel="Browse All Products"
            actionTo="/products"
          />
        ) : (
          <div className="grid-cards">
            {categoryProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
