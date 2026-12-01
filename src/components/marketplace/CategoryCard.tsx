import React from 'react';
import { Link } from 'react-router-dom';
import {
  type LucideIcon,
  ShoppingBasket,
  CakeSlice,
  Shirt,
  Laptop,
  Lamp,
  HeartPulse,
  BookOpen,
  Palette,
  Dumbbell,
  PawPrint,
} from 'lucide-react';
import { Category } from '../../types/marketplace';

const ICON_MAP: Record<string, LucideIcon> = {
  ShoppingBasket,
  CakeSlice,
  Shirt,
  Laptop,
  Lamp,
  HeartPulse,
  BookOpen,
  Palette,
  Dumbbell,
  PawPrint,
};

export const CategoryCard: React.FC<{ category: Category }> = ({ category }) => {
  const Icon = ICON_MAP[category.iconName] ?? ShoppingBasket;

  return (
    <Link
      to={`/category/${category.slug}`}
      className="card"
      style={{
        padding: '1.15rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '0.75rem',
      }}
    >
      <div
        style={{
          width: 46,
          height: 46,
          borderRadius: 'var(--radius-md)',
          backgroundColor: category.accentBg,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <Icon size={22} color={category.accentColor} />
      </div>
      <div>
        <h3 style={{ fontSize: '0.96rem', fontWeight: 700 }}>{category.name}</h3>
        <p
          style={{
            fontSize: '0.8rem',
            color: 'var(--lm-slate-500)',
            marginTop: '0.25rem',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {category.description}
        </p>
      </div>
    </Link>
  );
};
